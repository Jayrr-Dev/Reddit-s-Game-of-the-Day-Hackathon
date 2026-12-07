// ===================================================================
// PLAYER POWER
// A ballpark power score for the villain at a given level and play
// style, on the same scale as unit power (unitPower.ts):
//
//   power = damage per turn × toughness / 24
//   toughness = HP / (share of a boss's turn that still lands)
//
// Guard and Distance on the deck's cards stop part of each boss turn
// (the `player` group of costCurveConfig.ts), which stretches HP the
// way Armor and rows stretch a unit's.
//
// Unit power is threat × toughness / 24, so the two compare directly:
// by Lanchester's law, whoever has the higher damage × HP wins a duel,
// so a player whose power is above a boss's is favoured 1-on-1.
//
// Assumptions (all optimistic, "optimal cards"):
// - Trait points (2 a level) go where they raise power most: a search
//   over Vigor, Endurance and the style's damage traits, using the real
//   trait boards (characterBonuses). Each trait's board is filled one
//   whole arm at a time, in the arm order that suits the style best
//   (an archer fills Arrow before Bolt), as a player would.
// - Every trait stat counts, read the way combat reads it (combatant.ts):
//   Sharp/Blunt, Arrow/Bolt, Magic/Elemental, Curse/Status stacks and
//   damage, Curse Potency (curse penalties stop damage), Guard (Vigor %,
//   Endurance flat), healing, starting Energy, Reserve and max Energy.
// - Skill points (1 a level) buy the style's circles in order
//   (playerStyles.ts).
// - Deck (DeckMode): by default the style's training decksets, each card
//   once, with damage averaged over random hands (buffs, heals and
//   imbues deal nothing). 'best' instead plays the best mix of the
//   style's attacks every turn (up to 2 copies, 1 of a Legendary): a
//   ceiling.
// - Guard, healing, curse penalties and Distance count on an AVERAGE
//   draw (each copy is in hand cardsPerTurn / deck size of the time).
// - Unspent Energy carries over up to Reserve, capped at max Energy,
//   across a run of random hands.
// - Range damage is cut by the target's row (Frontline and Backline),
//   averaged over an assumed row mix (config player.rangeTargetRows).
// - Accuracy only wins back Range and Magic shots at Aloft heroes
//   (config player.aloftShare); every other shot already lands.
// - A Vigor node that grants Max HP costs 2 trait points (new runs).
// - Iron Ring and Traveler's Amulet are worn.
// ===================================================================

import {
  buildStats,
  characterBonuses,
  CURRENT_TRAIT_BOARD,
  healEffectBase,
  TRAIT_CAP,
  traitNodeArms,
  buildNodeGains,
  type TraitId,
  type TraitNodes,
  type Traits,
} from '../game/character.ts';
import { ALL_CARD_IDS, getCard, isCardInPlay } from '../game/cards.ts';
import { sandboxDeckCards } from '../game/sandboxDecks.ts';
import { channelBoostedCard, rangeRowDamageFactor } from '../game/combat.ts';
import { afflictionFlatOf, afflictionPercentOf, directHitBonusOf } from '../game/combatant.ts';
import { ALOFT_EVASION } from '../game/rules.ts';
import type { CardDef, CardEffect, StatusId } from '../game/types.ts';
import { cardValueParts, channelPercentOfCard } from './costCurve.ts';
import type { CostCurveConfig } from './costCurveConfig.ts';
import type { PlayStyle, SkillStep } from './playerStyles.ts';
import { villainDamagePerTurn } from './unitPower.ts';

// --- TYPES ---
type Stats = ReturnType<typeof characterBonuses>;

/** The multipliers bought on the skill tree. */
type SkillBonus = {
  damage: number;
  affliction: number;
  stacks: number;
  /** Herald of the Arcane: extra sealed turns on Channel spells. */
  channelTurns: number;
  /** Overwhelming Power: added per-turn Channel growth. */
  channelGrowth: number;
  bought: string[];
};

/**
 * Which deck to score: 'deckset' draws random hands from the style's
 * training decksets (what a player really holds); 'best' plays the
 * best hand of the style's attacks every turn (a ceiling).
 */
export type DeckMode = 'deckset' | 'best';

/** One style at one level. */
export type PlayerPower = {
  level: number;
  style: string;
  traits: Partial<Traits>;
  skills: string[];
  energy: number;
  hp: number;
  damagePerTurn: number;
  /** Incoming damage a turn's Guard and Distance stop. */
  blockedPerTurn: number;
  /** Effective HP: HP stretched by the damage blocked. */
  toughness: number;
  power: number;
};

// --- CONSTANTS ---
const TRAIT_POINTS_PER_LEVEL = 2;
const SKILL_POINTS_PER_LEVEL = 1;
const WORN = {
  rings: ['iron-ring', null, null, null, null],
  amulet: 'travelers-amulet',
};
const AFFLICTION_LABELS = new Set(['hex', 'poison', 'burn', 'bleed', 'shock', 'frost', 'ice frost']);
const DAMAGE_KEYWORD_LABELS = new Set(['piercing', 'longRange']);
const STACKING_KINDS = new Set(['hex', 'poison', 'burn', 'bleed', 'shock', 'frost']);
/** Turns the 'best' deck mode plays in a row, so Reserve can carry Energy. */
const BEST_MODE_TURNS = 8;
/** Points each arm order is tried at when picking a trait's buying order. */
const ORDER_PROBE_POINTS = [16, 32, 48];

// --- SKILLS ---
/** Buys the style's skill steps in order with `points`. */
export const skillBonusAt = (skills: readonly SkillStep[], points: number): SkillBonus => {
  const bonus: SkillBonus = { damage: 1, affliction: 1, stacks: 1, channelTurns: 0, channelGrowth: 0, bought: [] };
  let left = points;
  for (const step of skills) {
    if (step.points > left) break;
    left -= step.points;
    bonus.damage *= step.damage ?? 1;
    bonus.affliction *= step.affliction ?? 1;
    bonus.stacks *= step.stacks ?? 1;
    bonus.channelTurns += step.channelTurns ?? 0;
    bonus.channelGrowth += step.channelGrowth ?? 0;
    bonus.bought.push(step.name);
  }
  return bonus;
};

// --- CARDS ---
/** True for a card a style's deck plays every turn (no one-shots, buffs or imbues). */
const isRepeatableAttack = (card: CardDef, style: PlayStyle): boolean =>
  style.cardTypes.includes(card.type) &&
  !card.keywords.includes('remove') &&
  !card.keywords.includes('exhaust') &&
  !card.keywords.includes('fightUse') &&
  card.effects.every((effect) => effect.kind !== 'imbue' && effect.kind !== 'buff') &&
  card.effects.some((effect) => effect.kind === 'damage' || STACKING_KINDS.has(effect.kind));

/** The style's cards, as defs. */
const styleCards = (style: PlayStyle): CardDef[] =>
  ALL_CARD_IDS.filter(isCardInPlay)
    .map(getCard)
    .filter((card) => isRepeatableAttack(card, style));

/** Status an affliction value part prices ('ice frost' is Frost from an Ice spell). */
const partStatus = (label: string): StatusId => (label === 'ice frost' ? 'frost' : label) as StatusId;


/** A card with trait damage, extra affliction stacks and Curse Potency folded in. */
const buffedCard = (card: CardDef, stats: Stats, skills: SkillBonus): CardDef => {
  const { percent, flat } = directHitBonusOf(stats, card.type, card.element, card.edge, card.projectile);
  const effects = card.effects.map((effect): CardEffect => {
    if (effect.kind === 'damage') {
      const perHit = (effect.amount * (100 + percent)) / 100 + Math.floor(flat / Math.max(1, effect.hits));
      return { ...effect, amount: perHit };
    }
    if (effect.kind === 'hex')
      return {
        ...effect,
        amount: effect.amount + afflictionFlatOf(stats, 'hex'),
      };
    if (STACKING_KINDS.has(effect.kind) && 'amount' in effect) {
      const stacks = effect.amount + afflictionFlatOf(stats, effect.kind as StatusId);
      return { ...effect, amount: Math.round(stacks * skills.stacks) };
    }
    return effect;
  });
  // HERALD OF THE ARCANE: a Channel spell seals one turn longer, as in playCard.
  const isChannel = card.keywords.includes('channel');
  return { ...card, effects, ...(isChannel && skills.channelTurns > 0 && { waitTurns: (card.waitTurns ?? 0) + skills.channelTurns }) };
};

/**
 * Average share of a card's hits that land: Range and Magic shots at an
 * Aloft hero land 1 - ALOFT_EVASION of the time, plus Accuracy (capped at
 * 1). Every other shot lands, so Accuracy is worth nothing there.
 */
const landedShare = (config: CostCurveConfig, card: CardDef, stats: Stats): number => {
  if (card.type !== 'range' && card.type !== 'magic') return 1;
  const { aloftShare } = config.player;
  const aloftHit = Math.min(1, 1 - ALOFT_EVASION + stats.accuracyPercent / 100);
  return 1 - aloftShare + aloftShare * aloftHit;
};

/** Average Range damage cut by the target's row (Frontline and Backline deal less), over the assumed row mix. */
const rangeRowFactor = (config: CostCurveConfig, card: CardDef): number => {
  if (card.type !== 'range') return 1;
  const rows = config.player.rangeTargetRows;
  return (
    rows.front * rangeRowDamageFactor('front') + rows.back * rangeRowDamageFactor('back') + rows.horizon * rangeRowDamageFactor('horizon')
  );
};

/** What one play of a card deals and stops, with these stats and skills. */
type CardYield = { damage: number; penaltyStopped: number };

/** Damage one play deals (hits, afflictions, Piercing) and damage its curse penalties stop. */
const cardYield = (config: CostCurveConfig, card: CardDef, stats: Stats, skills: SkillBonus): CardYield => {
  const crit = landedShare(config, card, stats) * rangeRowFactor(config, card);
  return cardValueParts(config, buffedCard(card, stats, skills), undefined, skills.channelGrowth).reduce(
    (sum, part) => {
      if (part.label === 'damage')
        return {
          ...sum,
          damage: sum.damage + part.points * crit * skills.damage,
        };
      if (AFFLICTION_LABELS.has(part.label)) {
        const percent = afflictionPercentOf(stats, partStatus(part.label));
        return {
          ...sum,
          damage: sum.damage + part.points * (1 + percent / 100) * skills.affliction,
        };
      }
      // Piercing and Longrange add damage; moves and draw are not damage.
      return DAMAGE_KEYWORD_LABELS.has(part.label) ? { ...sum, damage: sum.damage + part.points * skills.damage } : sum;
    },
    { damage: 0, penaltyStopped: 0 }
  );
};

// --- DEFENCE ---
/** A Channel spell as it fires, with Herald's extra turn and Overwhelming Power's growth. */
const releasedCard = (card: CardDef, skills: SkillBonus): CardDef => {
  const turns = card.keywords.includes('channel') ? (card.waitTurns ?? 0) + skills.channelTurns : 0;
  return channelBoostedCard(card, channelPercentOfCard({ ...card, waitTurns: turns }, skills.channelGrowth));
};

/** Guard one play of a card gives (grown by its Channel, as it fires), with Vigor's percent and Endurance's flat bonus (see guardAmount). */
const cardGuard = (card: CardDef, stats: Stats, skills: SkillBonus): number =>
  releasedCard(card, skills).effects.reduce((sum, effect) => {
    if (effect.kind !== 'guard') return sum;
    return sum + Math.floor((effect.amount * (100 + stats.shieldPercent)) / 100) + stats.shieldFlat;
  }, 0);

/** HP one play of a card heals (grown by its Channel), with Endurance's healing percent (see healingAmount). */
const cardHeal = (card: CardDef, stats: Stats, skills: SkillBonus): number =>
  releasedCard(card, skills).effects.reduce((sum, effect) => {
    if (effect.kind !== 'heal') return sum;
    return sum + Math.floor((healEffectBase(effect, stats.maxHp) * (100 + stats.healingPercent)) / 100);
  }, 0);

/** True for a card that steps back out of reach (Distance). */
const hasDistance = (card: CardDef): boolean => card.keywords.includes('distance');

// --- HAND ---
/** One card the deck holds: what it costs, deals and stops (Guard, healing, curse penalties), and its copies. */
export type DeckCard = {
  cost: number;
  damage: number;
  stopped: number;
  distance: boolean;
  copies: number;
};

/** The Energy rules of a turn: refill, Reserve kept from last turn, and the cap. */
export type EnergyRules = { start: number; retain: number; max: number };

/** One turn's best play: damage dealt and Energy spent. */
type Play = { damage: number; spent: number };

/**
 * Most damage one turn's hand can deal: a knapsack over energy and
 * cards drawn, each card up to its copies (2, or 1 for a Legendary).
 */
const bestPlay = (deck: DeckCard[], energy: number, cards: number): Play => {
  // best[e][n]: most damage spending at most e energy on at most n cards.
  const best = Array.from({ length: energy + 1 }, () => new Array<number>(cards + 1).fill(0));
  for (const card of deck) {
    for (let copy = 0; copy < card.copies; copy += 1) {
      // Walk downwards so each copy is added at most once (0/1 knapsack in place).
      for (let e = energy; e >= card.cost; e -= 1) {
        for (let n = cards; n >= 1; n -= 1) {
          const withCard = (best[e - card.cost]?.[n - 1] ?? 0) + card.damage;
          if (withCard > (best[e]?.[n] ?? 0)) best[e]![n] = withCard;
        }
      }
    }
  }
  const damage = best[energy]?.[cards] ?? 0;
  // The cheapest budget that reaches the same damage is what was spent.
  const spent = best.findIndex((row) => (row[cards] ?? 0) >= damage);
  return { damage, spent: Math.max(0, spent) };
};

/**
 * Damage stopped on an AVERAGE turn, not the best one: each copy is in
 * hand cardsPerTurn / deck size of the time. Guard, healing and curse
 * penalties add up. Distance
 * does not: once you are out of reach a second step dodges nothing
 * more, so it counts once, at the chance any Distance card is drawn.
 */
const averageBlock = (config: CostCurveConfig, deck: DeckCard[], cards: number): number => {
  const { incomingPerTurn, distanceDodgeShare, maxBlockedShare } = config.player;
  const deckSize = deck.reduce((sum, card) => sum + card.copies, 0);
  const inHand = deckSize === 0 ? 0 : Math.min(1, cards / deckSize);
  const stopped = deck.reduce((sum, card) => sum + card.stopped * card.copies * inHand, 0);
  const distanceCopies = deck.reduce((sum, card) => sum + (card.distance ? card.copies : 0), 0);
  const distanceDrawn = 1 - (1 - inHand) ** distanceCopies;
  const dodge = distanceDrawn * distanceDodgeShare * incomingPerTurn;
  return Math.min(stopped + dodge, incomingPerTurn * maxBlockedShare);
};

// --- AVERAGE HAND ---
/** A small seeded random generator (mulberry32), so every run gives the same numbers. */
const seededRandom = (seed: number): (() => number) => {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/** `count` cards drawn at random from `deck` without putting any back. */
const drawHand = (deck: readonly DeckCard[], count: number, random: () => number): DeckCard[] => {
  const pile = [...deck];
  const hand: DeckCard[] = [];
  while (hand.length < count && pile.length > 0) {
    hand.push(pile.splice(Math.floor(random() * pile.length), 1)[0]!);
  }
  return hand;
};

/**
 * Average damage per turn over a run of turns: each turn has
 * `nextHand(turn)` to play, Energy is the refill plus what Reserve kept
 * (capped at max Energy), and unspent Energy up to Reserve carries over.
 */
const runTurns = (nextHand: (turn: number) => DeckCard[], energy: EnergyRules, cards: number, turns: number): number => {
  let carried = 0;
  let total = 0;
  for (let turn = 0; turn < turns; turn += 1) {
    const available = Math.min(energy.max, energy.start + carried);
    const play = bestPlay(nextHand(turn), available, cards);
    total += play.damage;
    carried = Math.min(energy.retain, available - play.spent);
  }
  return turns === 0 ? 0 : total / turns;
};

/** Average damage per turn from random hands of a deck (`samples` turns in a row). */
export const averageTurnDamage = (deck: readonly DeckCard[], energy: EnergyRules, cards: number, samples: number): number => {
  const random = seededRandom(1);
  const pile = deck.flatMap((card) => Array.from({ length: card.copies }, () => ({ ...card, copies: 1 })));
  return runTurns(() => drawHand(pile, cards, random), energy, cards, samples);
};

// --- DECKS ---
/** The style's deck as card defs: its decksets (each card once) or its best attacks (2 copies). */
const deckCards = (style: PlayStyle, mode: DeckMode): { card: CardDef; copies: number }[] => {
  if (mode === 'best') {
    return styleCards(style).map((card) => ({
      card,
      copies: card.rarity === 'legendary' ? 1 : 2,
    }));
  }
  return style.decksets.flatMap((id) => sandboxDeckCards(id)).map((id) => ({ card: getCard(id), copies: 1 }));
};

/** The deck with each card's damage, damage stopped and Distance for these stats and skills. */
const pricedDeck = (config: CostCurveConfig, style: PlayStyle, mode: DeckMode, stats: Stats, skills: SkillBonus): DeckCard[] =>
  deckCards(style, mode).map(({ card, copies }) => priceCard(config, card, copies, stats, skills));

/** One card's cost, damage, damage stopped and Distance for these stats and skills. */
const priceCard = (config: CostCurveConfig, card: CardDef, copies: number, stats: Stats, skills: SkillBonus): DeckCard => {
  const { damage, penaltyStopped } = cardYield(config, card, stats, skills);
  return {
    cost: card.cost,
    damage,
    stopped: cardGuard(card, stats, skills) + cardHeal(card, stats, skills) + penaltyStopped,
    distance: hasDistance(card),
    copies,
  };
};

/** A turn's Energy rules from the stats. */
const energyRules = (stats: Stats): EnergyRules => ({
  start: stats.startingEnergy,
  retain: stats.retainEnergy,
  max: Math.max(stats.startingEnergy, stats.maxEnergy),
});

/** Damage per turn: the average random hand of a deckset, or the best hand every turn. */
const turnDamage = (config: CostCurveConfig, deck: DeckCard[], mode: DeckMode, stats: Stats): number => {
  const energy = energyRules(stats);
  if (mode === 'best') return runTurns(() => deck, energy, stats.cardsPerTurn, BEST_MODE_TURNS);
  return averageTurnDamage(deck, energy, stats.cardsPerTurn, config.player.handSamples);
};

// --- POWER ---
/** Power from a priced deck's damage per turn and the HP it protects (same scale as unit power). */
const powerOf = (config: CostCurveConfig, deck: DeckCard[], damage: number, cardsPerTurn: number, maxHp: number) => {
  const blocked = averageBlock(config, deck, cardsPerTurn);
  // HP lasts 1 / (share of a boss turn that still lands).
  const toughness = maxHp / (1 - blocked / config.player.incomingPerTurn);
  return { blocked, toughness, power: (damage * toughness) / villainDamagePerTurn(config) };
};

/**
 * Estimated power of the player's CURRENT build: their real deck (each
 * card once) priced at their real stats (traits, gear, borrowed stats).
 * Skill tree circles are not modelled here (the style estimate guesses
 * them), so this reads a little low for heavily skilled builds.
 */
export const currentBuildPower = (config: CostCurveConfig, deck: readonly CardDef[], stats: Stats, maxHp = stats.maxHp): number => {
  const skills = skillBonusAt([], 0);
  const priced = deck.map((card) => priceCard(config, card, 1, stats, skills));
  const damage = averageTurnDamage(priced, energyRules(stats), stats.cardsPerTurn, config.player.handSamples);
  return Math.round(powerOf(config, priced, damage, stats.cardsPerTurn, maxHp).power);
};

// --- TRAIT PATHS ---
/** Every ordering of a list (arms are 2 or 3 long, so at most 6). */
const permutations = <T>(items: readonly T[]): T[][] =>
  items.length <= 1
    ? [[...items]]
    : items.flatMap((item, i) => permutations([...items.slice(0, i), ...items.slice(i + 1)]).map((rest) => [item, ...rest]));

/** Every way to fill a trait's board: the junction, then whole arms one after another. */
const armOrders = (trait: TraitId): number[][] => {
  const arms = Object.values(traitNodeArms(trait)).filter((arm) => arm.length > 0);
  const onArms = new Set(arms.flat());
  const junction = Array.from({ length: TRAIT_CAP }, (_, i) => i + 1).filter((id) => !onArms.has(id));
  return permutations(arms).map((order) => [...junction, ...order.flat()]);
};

/** Board nodes for each trait's points, along that trait's chosen order. */
const nodesFor = (traits: Partial<Traits>, orders: Partial<Record<TraitId, number[]>>): TraitNodes =>
  Object.fromEntries(Object.entries(traits).map(([trait, points]) => [trait, (orders[trait as TraitId] ?? []).slice(0, points ?? 0)]));

/** One scored trait allocation. */
type Scored = Omit<PlayerPower, 'level' | 'style' | 'skills'>;

/**
 * Power of one fixed trait allocation (nodes along `orders`). Vigor and
 * Endurance change damage only through Energy, so damage is cached by the
 * damage traits and the Energy rules.
 */
const scoreTraits = (
  config: CostCurveConfig,
  style: PlayStyle,
  mode: DeckMode,
  skills: SkillBonus,
  traits: Partial<Traits>,
  orders: Partial<Record<TraitId, number[]>>,
  damageCache = new Map<string, number>()
): Scored => {
  const stats = buildStats({ traits, equipment: WORN, traitNodes: nodesFor(traits, orders), ...CURRENT_TRAIT_BOARD });
  const deck = pricedDeck(config, style, mode, stats, skills);
  const key = JSON.stringify([style.damageTraits.map((trait) => traits[trait] ?? 0), energyRules(stats)]);
  const damage = damageCache.get(key) ?? turnDamage(config, deck, mode, stats);
  damageCache.set(key, damage);
  const { blocked, toughness, power } = powerOf(config, deck, damage, stats.cardsPerTurn, stats.maxHp);
  return {
    traits,
    energy: stats.startingEnergy,
    hp: stats.maxHp,
    damagePerTurn: damage,
    blockedPerTurn: blocked,
    toughness,
    power,
  };
};

/**
 * The arm order a style fills each of its traits in: the order whose
 * power, with that trait alone at 16, 32 and 48 points, adds up highest.
 */
const bestOrders = (config: CostCurveConfig, style: PlayStyle, mode: DeckMode, skills: SkillBonus): Partial<Record<TraitId, number[]>> => {
  const traits: TraitId[] = ['vigor', 'endurance', ...style.damageTraits];
  return Object.fromEntries(
    traits.map((trait) => {
      const scoreOf = (order: number[]) =>
        ORDER_PROBE_POINTS.reduce(
          (sum, points) => sum + scoreTraits(config, style, mode, skills, { [trait]: points }, { [trait]: order }).power,
          0
        );
      const ranked = armOrders(trait).map((order) => ({
        order,
        score: scoreOf(order),
      }));
      return [trait, ranked.reduce((best, next) => (next.score > best.score ? next : best)).order];
    })
  );
};

/** Power of a fixed trait allocation for a style, filling each trait along its best arm order. */
export const powerWithTraits = (
  config: CostCurveConfig,
  style: PlayStyle,
  traits: Partial<Traits>,
  level = 1,
  mode: DeckMode = 'deckset'
): PlayerPower => {
  const skills = skillBonusAt(style.skills, SKILL_POINTS_PER_LEVEL * level);
  const scored = scoreTraits(config, style, mode, skills, traits, bestOrders(config, style, mode, skills));
  return { ...scored, level, style: style.label, skills: skills.bought };
};

// --- TRAIT SEARCH ---
/** Every way to split `points` between the style's damage traits (step 2 for two). */
const damageSplits = (style: PlayStyle, points: number): Partial<Traits>[] => {
  const [first, second] = style.damageTraits;
  if (!first) return [{}];
  if (!second) return [{ [first]: Math.min(TRAIT_CAP, points) }];
  const splits: Partial<Traits>[] = [];
  for (let a = 0; a <= Math.min(TRAIT_CAP, points); a += 2) {
    splits.push({ [first]: a, [second]: Math.min(TRAIT_CAP, points - a) });
  }
  return splits;
};

/**
 * Trait points the first `nodes` Vigor nodes cost along `order`: in new
 * runs a node that grants Max HP costs 2 (traitNodeCost, twoPointVigor).
 */
const vigorCost = (order: readonly number[], nodes: number): number =>
  order.slice(0, nodes).reduce((sum, id) => sum + ((buildNodeGains(CURRENT_TRAIT_BOARD, 'vigor', id).maxHp ?? 0) > 0 ? 2 : 1), 0);

/** Every trait allocation the search tries at this many points (step 2; Vigor counted in nodes). */
const allocations = (style: PlayStyle, points: number, vigorOrder: readonly number[]): Partial<Traits>[] => {
  const found: Partial<Traits>[] = [];
  for (let vigor = 0; vigor <= TRAIT_CAP && vigorCost(vigorOrder, vigor) <= points; vigor += 2) {
    const left = points - vigorCost(vigorOrder, vigor);
    for (let endurance = 0; endurance <= Math.min(TRAIT_CAP, left); endurance += 2) {
      for (const split of damageSplits(style, left - endurance)) found.push({ ...split, vigor, endurance });
    }
  }
  return found;
};

/** Scores one style at one level, searching for the strongest trait split. */
export const playerPower = (config: CostCurveConfig, style: PlayStyle, level: number, mode: DeckMode = 'deckset'): PlayerPower => {
  const skills = skillBonusAt(style.skills, SKILL_POINTS_PER_LEVEL * level);
  const orders = bestOrders(config, style, mode, skills);
  const damageCache = new Map<string, number>();
  const best = allocations(style, TRAIT_POINTS_PER_LEVEL * level, orders.vigor ?? [])
    .map((traits) => scoreTraits(config, style, mode, skills, traits, orders, damageCache))
    .reduce<Scored | null>((top, next) => (!top || next.power > top.power ? next : top), null);
  if (!best) throw new Error('No trait split found');
  return {
    ...best,
    level,
    style: style.label,
    skills: skills.bought,
    damagePerTurn: Math.round(best.damagePerTurn),
    toughness: Math.round(best.toughness),
    power: Math.round(best.power),
  };
};
