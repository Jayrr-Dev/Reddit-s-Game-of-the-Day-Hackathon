// ===================================================================
// COST CURVE
// Scores every card against the cost curve (see costCurveConfig.ts for
// the method and every tunable number). Pure functions only: the CLI
// in scripts/card-balance.ts prints what these return.
// ===================================================================

import { DOUBLE_DAMAGE_FACTOR } from '../constants/doubleDamageMomentum.ts';
import { placedBombOf } from '../game/bombCards.ts';
import { FIELD_OBJECTS, fieldFrostOnHit, fieldObjectDamage, iceWardGuard } from '../game/fieldObjects.ts';
import { healEffectBase, healingAmount } from '../game/character.ts';
import { afflictionAmount, buffedAttackDamage, cardDamageWithGuard, guardAmount } from '../game/combatant.ts';
import { randomOutcomeCard, randomOutcomes } from '../game/randomEffects.ts';
import { channelBoostedCard } from '../game/combat.ts';
import {
  ALL_CARD_IDS,
  getCard,
  hitsPerPlay,
  isCardInPlay,
  type CardId,
} from '../game/cards.ts';
import {
  BATTLEFIELD_COLUMNS,
  DEFAULT_PIERCE_COUNT,
  cardElementOnHit,
  KNOCKBACK_DAMAGE_PER_ROW,
  REFLECT_DAMAGE_FACTOR,
  MOMENTUM_DAMAGE_FACTOR,
  STACKING_BUFF_TURNS,
  channelPercentForTurns,
  empowerPercent,
  TIERED_CUT_BY_TIER,
} from '../game/rules.ts';
import type {
  BaseCardEffect,
  CardDef,
  CardEffect,
  CardKeyword,
  CardRarity,
  CardType,
  Combatant,
} from '../game/types.ts';
import type { CostCurveConfig } from './costCurveConfig.ts';
import {
  bleedValue,
  burnValue,
  frostPreventionValue,
  enfeebleValue,
  hexOnPrimedValue,
  hexTriggerValue,
  hexValue,
  poisonValue,
  shockValue,
  weakenValue,
} from './statusValues.ts';

// --- TYPES ---
/** One priced piece of a card: what it is and its damage points. */
export type ValuePart = { label: string; points: number };

export type Verdict = 'too strong' | 'on curve' | 'too weak';

/** A card's score on the curve. */
export type CardScore = {
  id: CardId;
  name: string;
  type: CardType;
  rarity: CardRarity;
  cost: number;
  value: number;
  target: number;
  ratio: number;
  verdict: Verdict;
  parts: ValuePart[];
};

/**
 * How an effect is multiplied on the card it sits on: hits per play
 * (afflictions land per hit) and picks (Target N repeats damage).
 */
type EffectContext = {
  reach: boolean;
  afflictionHits: number;
  damageScale: number;
  /** Damage the card deals a play, before keywords (Knockback impact reads it). */
  cardDamage: number;
};

// --- SHARED PRICES ---
/** Average damage per play of in-play Melee cards at `minCost`+ Energy: the swing Momentum is saved for. */
const bigSwingDamage = (() => {
  const cache = new Map<number, number>();
  return (minCost: number): number => {
    const cached = cache.get(minCost);
    if (cached !== undefined) return cached;
    const swings = ALL_CARD_IDS.filter(isCardInPlay).map(id => getCard(id))
      .filter(card => card.type === 'melee' && card.rarity !== 'basic' && !card.trainingOnly && card.cost >= minCost)
      .map(card => card.effects.reduce((total, effect) => effect.kind === 'damage' ? total + effect.amount * effect.hits : total, 0))
      .filter(damage => damage > 0);
    const average = swings.length ? swings.reduce((total, damage) => total + damage, 0) / swings.length : 0;
    cache.set(minCost, average);
    return average;
  };
})();

/** Damage of the Melee hit that spends Momentum, with the owner's Strength when given. */
export const momentumFollowUpDamage = (config: CostCurveConfig, owner?: Combatant): number => {
  const base = bigSwingDamage(config.movement.momentumFollowUpMinCost);
  return owner ? buffedAttackDamage(base, owner, 'melee') : base;
};

/** A free move (keyword move, Rush): the button price, when it's useful. */
const freeMoveValue = (config: CostCurveConfig): number =>
  config.curve.energyValue *
  config.movement.avgButtonEnergy *
  config.movement.moveUsefulChance;

/** Heroes an ALL effect hits: the front line for Melee, else everyone. */
const areaSize = (config: CostCurveConfig, reach: boolean): number =>
  reach ? config.battle.heroesInReach : config.battle.heroesInFrontLine;

/** Multiplier for a target: 1 for one hero, area minus overkill for ALL. */
const targetScale = (
  config: CostCurveConfig,
  target: string | undefined,
  reach: boolean
): number =>
  target === 'all' ? areaSize(config, reach) * config.battle.areaOverkill : 1;

/** Value of a buff stack that boosts every relevant hit left in the fight. */
const fightBuffValue = (
  config: CostCurveConfig,
  amount: number,
  hitsLeft: number
): number => amount * hitsLeft * config.battle.delayKeptPerTurn;

// --- HEX TRIGGERS ---
/**
 * New Hex on a target: on an unhexed one it only primes; on one already
 * hexed (hexPrimedChance) it bursts the new total right away.
 */
const priceHex = (config: CostCurveConfig, stacks: number): number => {
  const { hexPrimedChance, hexOnTarget } = config.battle;
  return (1 - hexPrimedChance) * hexValue(config, stacks) +
    hexPrimedChance * hexOnPrimedValue(config, hexOnTarget, stacks);
};

/** Price only the extra stacks each follow-up gains while Vex is active. */
export const vexValue = (config: CostCurveConfig, stacks: number): number => {
  const { battle } = config;
  // Compare against a representative application of each supported affliction.
  const followups: [number, (amount: number) => number][] = [
    [battle.hexOnTarget, amount => priceHex(config, amount)],
    [battle.bleedOnTarget, amount => bleedValue(config, amount)],
    [battle.shockOnTarget, amount => shockValue(config, amount)],
    [3, amount => poisonValue(config, amount)],
    [3, burnValue],
    [3, amount => frostPreventionValue(config, amount)],
  ];
  let total = 0;
  for (let turn = 0; turn < Math.min(stacks, battle.afflictionTurnsLeft); turn += 1) {
    const bonus = stacks - turn; // Vex loses one stack each turn.
    const marginal = followups.reduce((sum, [base, price]) => sum + price(base + bonus) - price(base), 0);
    total += marginal / followups.length * config.prices.vexApplicationsPerTurn * battle.delayKeptPerTurn ** turn;
  }
  return total;
};

/** Disrupt and forced movement set off a hexed target's Hex (no new stacks). */
const hexTriggerBonus = (config: CostCurveConfig): number =>
  config.battle.hexPrimedChance * hexTriggerValue(config, config.battle.hexOnTarget);

/** Heroes a forced move reaches: everyone in reach for ALL, else one. */
const movedHeroes = (config: CostCurveConfig, target: 'all' | undefined): number =>
  target === 'all' ? config.battle.heroesInReach : 1;

/**
 * Pull or Knockback: the rows moved, the Hex it sets off on each moved
 * hero, and for Knockback the impact (a share of the card's damage per row).
 */
const priceForcedMove = (
  config: CostCurveConfig,
  effect: Extract<BaseCardEffect, { kind: 'pull' | 'push' }>,
  context: EffectContext
): number => {
  const heroes = movedHeroes(config, effect.target);
  const isKnockback = effect.kind === 'push' && !effect.noImpactDamage;
  const impact = isKnockback ? context.cardDamage * KNOCKBACK_DAMAGE_PER_ROW * effect.rows : 0;
  return (effect.rows * config.prices.movePerRow + hexTriggerBonus(config)) * heroes + impact;
};

// --- EFFECT PRICES ---
/** Prices a buff effect (fight-long, this turn or this action). */
const priceBuff = (
  config: CostCurveConfig,
  effect: Extract<BaseCardEffect, { kind: 'buff' }>
): number => {
  const { buff, amount, duration } = effect;
  if (duration === 'turn') return amount * config.prices.hitsThisTurn;
  if (duration === 'action') return amount * config.prices.hitsThisAction;
  switch (buff) {
    case 'might':
    case 'surge':
    case 'hone':
      return fightBuffValue(config, amount, config.buffHitsLeft[buff]);
    case 'fortify':
      // Estimate one boosted Guard gain worth about one turn of incoming damage.
      return config.battle.incomingPerTurn * (amount >= 3 ? 1 : amount === 2 ? .75 : amount === 1 ? .5 : 0);
    case 'reinforce':
      return amount * config.prices.reinforcedGuardCards;
    case 'bane':
      return amount * config.prices.baneAfflictionsLeft;
    case 'empower':
      return empowerPercent(amount) / 100 * config.battle.afflictionDamagePerTurn * STACKING_BUFF_TURNS;
    case 'instinct':
      return (
        (TIERED_CUT_BY_TIER[Math.min(amount, TIERED_CUT_BY_TIER.length - 1)] ?? 0) *
        config.battle.incomingPerTurn
      );
    case 'sharpshooter':
      return config.prices.sharpshooter;
    case 'berserker':
      return config.prices.berserker;
    case 'reflex':
      return config.prices.reflex;
    case 'invincible':
      return amount * config.prices.invincible;
    case 'parry':
      return amount * config.prices.parry;
    case 'reflect':
      // First-pass estimate: one average incoming attack per charge.
      return amount * (config.battle.incomingPerTurn / config.battle.heroesInReach) * REFLECT_DAMAGE_FACTOR;
    case 'retaliate': {
      const perEnemy = effect.retaliateWith === 'burn' ? burnValue(amount)
        : effect.retaliateWith === 'bleed' ? bleedValue(config, amount) : amount;
      return perEnemy * config.battle.heroesInReach * (effect.untilNextTurn ? 1 : 2);
    }
    case 'thorns':
      // Estimate attacks that connect over two enemy turns.
      return amount * config.battle.heroesInReach * 2;
  }
};

/** Prices an effect that lands on heroes (damage and afflictions). */
const priceHostile = (
  config: CostCurveConfig,
  effect: BaseCardEffect,
  context: EffectContext
): number | null => {
  const { battle } = config;
  const target = 'target' in effect ? effect.target : undefined;
  const area = targetScale(config, target, context.reach);
  switch (effect.kind) {
    case 'damage': {
      const aim = effect.target === 'random' ? battle.randomAim : 1;
      const guardBonus = cardDamageWithGuard(0, battle.incomingPerTurn * 0.5, effect.guardBonus, effect.bash);
      const stacks = effect.fromAfflictions ? battle.bleedOnTarget + battle.hexOnTarget + battle.shockOnTarget : 0;
      return (effect.amount + guardBonus + stacks) * effect.hits * context.damageScale * aim * area;
    }
    case 'hex':
      return priceHex(config, effect.amount * context.afflictionHits) * area * (effect.hits ?? 1) * (effect.target === 'random' ? battle.randomAim : 1);
    case 'burn':
      if (effect.recastBurn) {
        const perEnemy = battle.burnPerEnemyForFinisher;
        const consumedTicks = (burnValue(perEnemy) - perEnemy) * battle.heroesInReach;
        return burnValue(perEnemy * battle.heroesInReach) * area - consumedTicks;
      }
      return effect.self ? -burnValue(effect.amount) : burnValue(effect.amount * context.afflictionHits) * area;
    case 'poison':
      // Per-hit stacks add up first: Poison grows with the square of the stack.
      return poisonValue(config, effect.amount * context.afflictionHits) * area;
    case 'bleed':
      return bleedValue(config, effect.amount * context.afflictionHits) * area;
    case 'shock':
      return shockValue(config, effect.amount * context.afflictionHits) * area * (effect.hits ?? 1) * (effect.target === 'random' ? battle.randomAim : 1);
    case 'frost':
      if (effect.fieldWide) return frostPreventionValue(config, effect.amount) * Math.max(0, area - 1);
      return frostPreventionValue(config, effect.amount * context.afflictionHits) * area;
    case 'weaken':
      return weakenValue(config, effect.amount) * area;
    case 'enfeeble':
      return (enfeebleValue(config, effect.times ?? 1, STACKING_BUFF_TURNS) + hexTriggerBonus(config)) * area;
    case 'vex':
      return (vexValue(config, effect.amount) + hexTriggerBonus(config)) * area;
    case 'malaise':
      return effect.amount * config.prices.malaisePerTurn * area;
    case 'pin':
      return effect.amount * config.prices.pinPerTurn * area;
    case 'dispel':
      return effect.amount * config.prices.dispelPerBuff * area;
    case 'disrupt':
      return (effect.amount * config.prices.disruptPerStack + hexTriggerBonus(config)) * area * (effect.hits ?? 1);
    case 'shuffle':
      return (config.prices.movePerRow + hexTriggerBonus(config)) * (effect.target === 'all' ? area : 2);
    case 'consumeHex':
      return battle.hexOnTarget * config.prices.heal;
    case 'randomCurses': {
      // DOOM: each roll picks one of 7 curses, so each curse gets about amount / 7
      // rolls. Hex keeps its stacking curve; the rest price per single stack.
      const share = effect.amount / 7;
      const perRoll = vexValue(config, 1) + weakenValue(config, 1) + enfeebleValue(config, 1, STACKING_BUFF_TURNS)
        + config.prices.malaisePerTurn + config.prices.pinPerTurn + config.prices.disruptPerStack;
      return (priceHex(config, share) + share * perRoll + hexTriggerBonus(config)) * area;
    }
    case 'reap':
      return effect.multiplier * (effect.consumeBleed ? battle.bleedOnTarget : battle.hexOnTarget);
    case 'amplify': {
      const targets = targetScale(config, effect.target, true);
      if (effect.status === 'burn') {
        const stacks = battle.burnPerEnemyForFinisher;
        const boosted = stacks * effect.factor;
        return ((burnValue(boosted) - boosted) - (burnValue(stacks) - stacks)) * targets;
      }
      return shockValue(config, battle.shockOnTarget * (effect.factor - 1)) * targets;
    }
    case 'displacement':
      return effect.disrupt === undefined ? effect.amount * config.prices.movePerRow + hexTriggerBonus(config)
        : effect.amount * area * (config.prices.movePerRow + effect.disrupt * config.prices.disruptPerStack + hexTriggerBonus(config));
    case 'pull':
    case 'push':
      return priceForcedMove(config, effect, context);
    default:
      return null;
  }
};

/** Prices an effect on the villain (defence, draw, energy, movement). */
const PLACE_EXPLOSION_REALIZATION = .6;
const PLACE_RANGE_PRESSURE_SHARE = .5;
const ESTIMATED_GOLEM_ATTACKS = 2;
const ESTIMATED_GOLEM_TARGETS = 2;

const priceSelf = (config: CostCurveConfig, effect: BaseCardEffect, owner?: Combatant): number => {
  const { prices, movement, curve } = config;
  switch (effect.kind) {
    case 'repair':
      return effect.amount * config.battle.incomingPerTurn * PLACE_RANGE_PRESSURE_SHARE * prices.guard;
    case 'place': {
      const object = FIELD_OBJECTS[effect.object];
      if ('onEntry' in object) {
        const burn = 'burn' in object.onEntry ? burnValue(object.onEntry.burn) : 0;
        const pin = 'pin' in object.onEntry ? object.onEntry.pin * prices.pinPerTurn : 0;
        return effect.count * (object.onEntry.damage + burn + pin) * object.triggerHits * PLACE_EXPLOSION_REALIZATION;
      }
      // A Frost-only summon (Ice Golem) is priced by its Frost; damaging summons' Frost on hit is not priced yet.
      if ('turnAttack' in object) return effect.count * (fieldObjectDamage(effect.object, owner) || frostPreventionValue(config, fieldFrostOnHit(effect.object, owner))) * ESTIMATED_GOLEM_ATTACKS * ESTIMATED_GOLEM_TARGETS * PLACE_EXPLOSION_REALIZATION;
      if ('wrathAura' in object) return effect.count * object.wrathAura * config.buffHitsLeft.wrath;
      if ('supplyOnEmpty' in object) return effect.count * (object.supplyOnEmpty.energy * config.movement.meleeCardDamage * .3 + object.supplyOnEmpty.draw * prices.draw) * PLACE_EXPLOSION_REALIZATION;
      if ('triggeredGuard' in object) return effect.count * iceWardGuard(owner) * object.triggerHits * prices.guard;
      if (!object.onDeath) {
        const coverage = Math.min(1, effect.count / BATTLEFIELD_COLUMNS);
        return coverage * object.triggerHits * config.battle.incomingPerTurn * PLACE_RANGE_PRESSURE_SHARE * prices.guard;
      }
      // The blast is delayed, needs landed hits, and does not provide general cover.
      const reach = object.onDeath.target === 'adjacent' ? Math.min(2, targetScale(config, 'all', false)) : targetScale(config, 'all', false);
      const frost = 'frost' in object ? frostPreventionValue(config, object.frost) : 0;
      const bomb = placedBombOf(effect.object);
      const status = !bomb ? 0 : bomb.status === 'burn' ? burnValue(bomb.stacks)
        : bomb.status === 'frost' ? frostPreventionValue(config, bomb.stacks)
        : bomb.status === 'shock' ? shockValue(config, bomb.stacks) : weakenValue(config, bomb.stacks);
      return effect.count * (fieldObjectDamage(effect.object, owner) + frost + status) * reach * PLACE_EXPLOSION_REALIZATION;
    }
    case 'guard':
      return effect.amount * prices.guard;
    case 'heal':
      return (effect.percentMaxHp ? healingAmount(healEffectBase(effect, owner?.maxHp), owner) : effect.amount) * prices.heal;
    case 'brace':
      return effect.amount * prices.bracePerStack;
    case 'cleanse':
      return prices.cleanse;
    case 'draw':
      return effect.amount * prices.draw;
    case 'fatigue':
      return -effect.amount * prices.draw;
    case 'strained':
      return -effect.amount * (effect.turns ?? 1) * curve.energyValue;
    case 'energy':
      // A refill that needs an empty pool pays out on roughly half the turns it is played.
      return effect.amount * curve.energyValue * (effect.whenEmpty ? 0.5 : 1);
    case 'manaWell':
      return effect.amount * curve.energyValue * config.battle.physicalHitsLeft * 0.5;
    // Each turn skipped saves one turn of Channel countdown, about half an Energy (Wait skip costs 1 per turn, but growth is lost).
    case 'accelerate':
      return effect.amount * curve.energyValue * 0.5;
    case 'armor':
      return effect.amount * config.battle.physicalHitsLeft * config.battle.delayKeptPerTurn;
    case 'cloak':
      return effect.amount * prices.cloakPerTurn;
    case 'wrath':
      return fightBuffValue(config, effect.amount, config.buffHitsLeft.wrath);
    case 'protect':
      return (TIERED_CUT_BY_TIER[effect.tier ?? 1] ?? 0) * config.battle.incomingPerTurn * (effect.turns ?? STACKING_BUFF_TURNS);
    case 'buff':
      return priceBuff(config, effect) + (effect.buff === 'thorns' && effect.inflictsBleed
        ? bleedValue(config, effect.amount) * config.battle.heroesInReach : 0);
    case 'rush':
      return (
        freeMoveValue(config) +
        (effect.amount - 1) * curve.energyValue * movement.avgButtonEnergy * movement.secondMoveUsefulChance
      );
    case 'charge':
      return curve.energyValue * movement.streakEnergySaved + Math.max(0, (effect.rows ?? 1) - 1) * movement.extraRowsValue;
    case 'backStep':
      // Same move as the button for the same energy: it only saves the streak.
      return curve.energyValue * movement.streakEnergySaved;
    case 'momentum':
      // DOUBLE DAMAGE doubles the Momentum hit (x1.5 -> x3) and any other card damage dealt before it.
      return effect.doubleDamage
        ? MOMENTUM_DAMAGE_FACTOR * (DOUBLE_DAMAGE_FACTOR - 1) * momentumFollowUpDamage(config, owner) * movement.meleeFollowsChance +
          (DOUBLE_DAMAGE_FACTOR - 1) * movement.doubleDamageOtherCards * movement.meleeCardDamage
        : (MOMENTUM_DAMAGE_FACTOR - 1) * momentumFollowUpDamage(config, owner) * movement.meleeFollowsChance;
    case 'move':
      return movement.extraRowsValue;
    default:
      return 0;
  }
};

/** Average the same eligible outcomes the engine rolls for each hit. */
function randomEffectValue(config: CostCurveConfig, card: CardDef, random: Extract<CardEffect, { kind: 'random' }>, owner?: Combatant): number {
  const outcomes = randomOutcomes(random.amount);
  const sum = outcomes.reduce((total, outcome) => {
    const { effect, profile } = outcome;
    const typed = randomOutcomeCard(card, outcome);
    const value = effect.kind === 'damage' && owner
      ? { ...effect, amount: buffedAttackDamage(effect.amount, owner, typed.type, false, 1, typed.edge, typed.element) }
      : effect.kind === 'guard' && owner ? { ...effect, amount: guardAmount(effect.amount, owner, 1) }
      : effect.kind === 'heal' && owner ? { ...effect, amount: healingAmount(effect.amount, owner) }
      : effect;
    const points = priceBaseEffect(config, value, { reach: typed.reach, afflictionHits: 1, damageScale: 1, cardDamage: 0 }, owner);
    const elemental = profile?.element && value.kind === 'damage'
      ? elementValuePart(config, { ...typed, targets: 1, effects: [value], lastingTurns: 1 }, owner).reduce((s, part) => s + part.points, 0)
      : 0;
    return total + points + elemental;
  }, 0);
  const base = owner && random.baseDamage
    ? buffedAttackDamage(random.baseDamage, owner, card.type, false, hitsPerPlay(card), card.edge, card.element)
    : random.baseDamage ?? 0;
  return random.hits * (base + sum / outcomes.length);
}

/** Prices one base effect: hostile first, then villain-side. */
const priceBaseEffect = (
  config: CostCurveConfig,
  effect: BaseCardEffect,
  context: EffectContext,
  owner?: Combatant,
): number => priceHostile(config, effect, context) ?? priceSelf(config, effect, owner);

// --- KEYWORDS ---
/** Prices a keyword on a card that deals `damage` points a play. */
export const keywordValue = (
  config: CostCurveConfig,
  keyword: CardKeyword,
  damage: number,
): number => {
  const { keywords } = config;
  const freeMove = freeMoveValue(config);
  switch (keyword) {
    case 'charge':
      return freeMove + (MOMENTUM_DAMAGE_FACTOR - 1) * damage * keywords.chargeMomentumChance;
    case 'distance':
      return freeMove;
    case 'rampage':
      return keywords.rampageKillChance * freeMove + keywords.rampageShare * damage;
    case 'penetrate':
      return Math.min(keywords.piercingFlat, damage * keywords.piercingShare);
    case 'line':
      return damage * 0.8; // A chosen row can hit additional enemies.
    case 'randomAim':
      return -0.15 * damage; // Giving up manual aim is a tradeoff.
    case 'allEnemyAim':
      return 1.15 * damage; // A typical fight has a little over one extra eligible enemy.
    case 'extraHit':
      // Estimate one repeated hit, not another full attack.
      return damage * 0.65;
    case 'piercing':
      return keywords.piercingShare * damage + keywords.piercingFlat;
    case 'longRange':
      return keywords.longRangeShare * damage + keywords.longRangeFlat;
    case 'opening':
      return keywords.hold; // Draw consistency, not extra damage or another draw.
    case 'hold':
      return keywords.hold;
    case 'enchant':
      return 0; // Its battle-long grant is already valued by the buff effect.
    case 'lasting':
      return 0; // Included in the repeated effect value.
    case 'wait':
    case 'channel':
      return 0; // Prepaid Wait discounts the eventual payoff rather than adding Energy.
    case 'remove':
      return keywords.remove;
    case 'exhaust':
    case 'fightUse':
      return keywords.remove;
    case 'unique':
      return keywords.unique;
  }
};

// --- IMBUES ---
/** Prices an imbue: its gift, on a typical card, for the plays left. */
const priceImbue = (
  config: CostCurveConfig,
  effect: Extract<CardEffect, { kind: 'imbue' }>
): ValuePart => {
  const { playsLeft, hitsPerPlay } = config.imbue;
  const { gift } = effect;
  if (gift.kind === 'damageTrade') return {
    label: 'imbue energy discount',
    points: (gift.costReduction * config.movement.meleeCardDamage * 0.3 - config.movement.meleeCardDamage * hitsPerPlay * (100 - gift.damagePercent) / 100) * playsLeft,
  };
  if (gift.kind === 'keyword') {
    const points = keywordValue(config, gift.keyword, config.movement.meleeCardDamage);
    // The first extra enemy is the benchmark; further aligned enemies are less common.
    const pierceDepth = gift.keyword === 'piercing'
      ? Math.max(0, (gift.pierceCount ?? DEFAULT_PIERCE_COUNT) - 1) : 0;
    const deeperChain = pierceDepth * config.movement.meleeCardDamage * config.keywords.piercingShare * 0.5;
    // CHANNEL IMBUE: the spell grows x1.25 per channeled turn, so price the grown share of a typical hit.
    const channelGrowth = gift.keyword === 'channel'
      ? config.imbue.channelSpellPoints * channelPercentForTurns(gift.channelTurns ?? 1) / 100 + config.imbue.activeChannelPoints : 0;
    return { label: `imbue ${gift.keyword}`, points: (points + deeperChain + channelGrowth) * playsLeft };
  }
  const context: EffectContext = {
    reach: true,
    afflictionHits: hitsPerPlay,
    damageScale: hitsPerPlay,
    cardDamage: config.movement.meleeCardDamage,
  };
  const points = priceBaseEffect(config, gift.effect, context);
  return { label: `imbue ${gift.effect.kind}`, points: points * playsLeft };
};

// --- CARDS ---
/** Labels a priced effect ("damage", "buff might", "hex"). */
const effectLabel = (effect: BaseCardEffect): string =>
  effect.kind === 'buff' ? (effect.buff === 'retaliate' && effect.retaliateWith ? 'retaliate: ' + effect.retaliateWith : effect.buff) : effect.kind;

/** Raw damage a card deals a play (every hit, every pick), for Knockback impact. */
const cardDamageOf = (card: CardDef): number =>
  card.targets *
  card.effects.reduce((sum, effect) => sum + (effect.kind === 'damage' ? effect.amount * effect.hits : 0), 0);

// --- CHANNEL ---
/**
 * The bonus percent a Channel spell fires with after its full countdown
 * (x1.25 per channeled turn, compounding: Channel 5 = +205%). Plain Wait
 * cards get none. The Wait discount (prepaidWaitKeptPerTurn) still prices the
 * delay; this prices the payoff, which is what makes long Channels so strong.
 */
export const channelPercentOfCard = (card: CardDef, extraGrowth = 0): number =>
  card.keywords.includes('channel') ? channelPercentForTurns(card.waitTurns ?? 0, extraGrowth) : 0;

/** Prices every effect, element and keyword on a card. */
export const cardValueParts = (config: CostCurveConfig, printed: CardDef, owner?: Combatant, channelGrowth = 0): ValuePart[] => {
  // A channeled spell is priced as it fires: Damage grows by the Channel
  // percent (combat multiplies the final hit), and Healing, Guard and
  // elemental stacks grow with it (channelBoostedCard, as in combat).
  // `channelGrowth` is Overwhelming Power's added per-turn growth.
  const channelPercent = channelPercentOfCard(printed, channelGrowth);
  const channelDamage = 1 + channelPercent / 100;
  const card = channelBoostedCard(printed, channelPercent);
  const shuffledStrike = card.effects.find(effect => effect.kind === 'damage' && effect.allRandomly);
  const context: EffectContext = {
    reach: card.reach || shuffledStrike !== undefined,
    afflictionHits: Math.max(1, hitsPerPlay(card)),
    damageScale: card.targets,
    cardDamage: cardDamageOf(card),
  };
  const pulses = Array.from({ length: card.lastingTurns ?? 1 }, (_, turn) => config.battle.prepaidWaitKeptPerTurn ** turn).reduce((sum, pulse) => sum + pulse, 0);
  let singleTargetVex = 0;
  const hasAttack = card.effects.some(effect => effect.kind === 'damage');
  const effectParts = card.effects.map(effect => priceEffect(effect)).map((part, index) =>
    card.effects[index]?.kind === 'damage' ? { ...part, points: part.points * channelDamage } : part);
  function priceEffect(effect: CardEffect): ValuePart {
    if (effect.kind === 'imbue') return priceImbue(config, effect);
    if (effect.kind === 'random') return { label: 'expected Random', points: randomEffectValue(config, card, effect, owner) * pulses };
    const sameTargetAffliction = !hasAttack && 'target' in effect && effect.target === 'one' && (
      effect.kind === 'hex' || effect.kind === 'poison' || effect.kind === 'burn' ||
      effect.kind === 'frost' || effect.kind === 'bleed' || effect.kind === 'shock'
    );
    if (shuffledStrike?.kind === 'damage' && (effect === shuffledStrike ||
      ((effect.kind === 'hex' || effect.kind === 'poison' || effect.kind === 'burn' || effect.kind === 'frost' ||
        effect.kind === 'bleed' || effect.kind === 'shock' || effect.kind === 'vex' || effect.kind === 'weaken') && effect.target === 'all'))) {
      // Total direct damage is fixed; expected affliction value accounts for repeat hits.
      let points: number;
      if (effect.kind === 'damage') points = priceBaseEffect(config, { ...effect, target: 'one' }, context, owner);
      else {
        const count = Math.max(1, Math.round(areaSize(config, true)));
        let distribution = [1];
        for (let i = 0; i < shuffledStrike.hits; i += 1) {
          distribution = Array.from({ length: distribution.length + 1 }, (_, n) =>
            (distribution[n] ?? 0) * (1 - 1 / count) + (distribution[n - 1] ?? 0) / count);
        }
        points = count * distribution.reduce((sum, chance, n) => n === 0 || chance === 0 ? sum :
          sum + chance * priceBaseEffect(config, { ...effect, target: 'one' }, { ...context, afflictionHits: n }, owner), 0);
      }
      return { label: effectLabel(effect), points: points * pulses };
    }
    const priced = sameTargetAffliction && singleTargetVex > 0
      ? { ...effect, amount: effect.amount + singleTargetVex } : effect;
    if (!hasAttack && effect.kind === 'vex' && effect.target === 'one') singleTargetVex += effect.amount;
    return { label: effectLabel(effect), points: priceBaseEffect(config, priced, context, owner) * pulses };
  }
  const damage = effectParts
    .filter((part) => part.label === 'damage')
    .reduce((sum, part) => sum + part.points, 0);
  const linePayload = effectParts.reduce((sum, part, index) => {
    const effect = card.effects[index];
    return effect && 'target' in effect && effect.target === 'one' &&
      ['damage', 'burn', 'hex', 'vex', 'weaken', 'poison', 'frost', 'bleed', 'shock'].includes(effect.kind)
      ? sum + part.points : sum;
  }, 0);
  const elementPart = elementValuePart(config, card, owner);
  const keywordParts = card.keywords.filter(keyword => keyword !== 'wait' && keyword !== 'channel' && keyword !== 'lasting' && keyword !== 'enchant' &&
    !(keyword === 'piercing' && card.backlineOnly && card.keywords.includes('penetrate'))).map((keyword) => ({
    label: keyword === 'exhaust' ? 'remove' : keyword,
    points: keyword === 'piercing' && card.effects.some(effect => effect.kind === 'burn' && effect.recastBurn)
      ? burnValue(config.battle.burnPerEnemyForFinisher * config.battle.heroesInReach) * config.keywords.piercingShare * (1 + 0.5 * Math.max(0, (card.pierceCount ?? DEFAULT_PIERCE_COUNT) - 1)) * pulses
      : keywordValue(config, card.backlineOnly && keyword === 'piercing' ? 'penetrate' : keyword, keyword === 'line' ? linePayload : damage),
  }));
  const killPart = card.costReductionPerKill
    ? [{ label: 'cheaper per kill', points: config.keywords.cheaperPerKill }]
    : [];
  const momentum = card.momentumBonus;
  const momentumPart = momentum ? [{ label: 'Momentum ' + momentum.kind,
    points: priceBaseEffect(config, momentum, context, owner) * config.movement.meleeFollowsChance }] : [];
  // Paid replays give access to a card, but a zero-Energy replay can realize its
  // effects again immediately, without spending Energy or drawing another card.
  const repeat = card.repeatAfterPlay;
  const freeReplay = repeat && card.cost === 0 && !card.hpCost && !card.hpCostPercent && !card.waitTurns && !card.lastingTurns &&
    !card.uses && !card.keywords.includes('remove') && !card.keywords.includes('exhaust');
  const repeatPart = !repeat ? [] : freeReplay
    ? effectParts.map((part, index) => {
      const effect = card.effects[index];
      // Two applications before a follow-up attack use one larger Bleed stack.
      const combinedBleed = effect?.kind === 'bleed' && !card.effects.some(effect => effect.kind === 'damage');
      return {
        label: `${repeat.name}: ${part.label}`,
        points: combinedBleed
          ? priceBaseEffect(config, { ...effect, amount: effect.amount * (repeat.count + 1) }, context, owner) - part.points
          : part.points * repeat.count,
      };
    })
    : [{ label: repeat.name, points: repeat.count * config.prices.draw / 2 }];
  const afflictionAura = card.lastingAfflictionDamagePercent ? [{
    label: 'affliction damage',
    points: card.lastingAfflictionDamagePercent / 100 * config.battle.afflictionDamagePerTurn * pulses,
  }] : [];
  return [...effectParts, ...elementPart, ...keywordParts, ...killPart, ...momentumPart, ...repeatPart, ...afflictionAura];
};

/** An element's on-hit status (Ice: Frost 1 per hit), priced as Frost. */
const elementValuePart = (config: CostCurveConfig, card: CardDef, owner?: Combatant): ValuePart[] => {
  const onHit = cardElementOnHit(card);
  const hits = hitsPerPlay(card);
  if (!onHit || onHit.status !== 'frost' || hits === 0) return [];
  const stacks = owner ? afflictionAmount(onHit.amount, owner, 'frost') : onHit.amount;
  return [{ label: 'ice frost', points: frostPreventionValue(config, stacks * hits) }];
};

/** What a card of this cost and rarity should be worth. */
export const targetValue = (config: CostCurveConfig, cost: number, rarity: CardRarity): number => {
  const { cardSlot, energyValue, zeroCostFloor } = config.curve;
  const base = cost === 0 ? zeroCostFloor : cardSlot + energyValue * cost;
  return base * config.rarityPremium[rarity];
};

/** Too strong, on curve or too weak, from the value / target ratio. */
export const verdictFor = (config: CostCurveConfig, ratio: number): Verdict => {
  if (ratio > config.verdict.tooStrongAbove) return 'too strong';
  if (ratio < config.verdict.tooWeakBelow) return 'too weak';
  return 'on curve';
};

/** Rounds to one decimal for display and stable tests. */
const round1 = (value: number): number => Math.round(value * 10) / 10;

/** Reduce future benefits, not the full upfront Energy and card costs. */
export function waitPayoffFactor(config: CostCurveConfig, card: CardDef): number {
  return config.battle.prepaidWaitKeptPerTurn ** (card.waitTurns ?? 0);
}

/** Scores one card against the curve. */
export const scoreCard = (config: CostCurveConfig, id: CardId): CardScore => {
  const card = getCard(id);
  const payoff = waitPayoffFactor(config, card);
  const parts = cardValueParts(config, card).map(part => ({
    ...part, points: round1(part.points > 0 ? part.points * payoff : part.points),
  }));
  const value = round1(parts.reduce((sum, part) => sum + part.points, 0));
  const target = round1(targetValue(config, card.cost, card.rarity));
  const ratio = Math.round((value / target) * 100) / 100;
  return {
    id,
    name: card.name,
    type: card.type,
    rarity: card.rarity,
    cost: card.cost,
    value,
    target,
    ratio,
    verdict: verdictFor(config, ratio),
    parts,
  };
};

/** Scores every card in play, strongest ratio first. */
export const scoreAllCards = (config: CostCurveConfig): CardScore[] =>
  ALL_CARD_IDS.filter(isCardInPlay)
    .map((id) => scoreCard(config, id))
    .sort((a, b) => b.ratio - a.ratio);
