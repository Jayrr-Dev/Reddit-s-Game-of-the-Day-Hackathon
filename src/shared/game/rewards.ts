// ===================================================================
// CARD REWARDS
// Rolls the cards offered after a fight or at the dark altar. Harder
// stops shift the odds toward rarer cards.
// ===================================================================

import { GUARD_EXPANSION_CARD_IDS, isGuardExpansionCard } from './guardExpansionAvailability.ts';
import { CAMPAIGN_CARD_REGIONS, STORY_PREVIEW_DECKSET_CARD_IDS, cardsOfRarity, getCard, type CardId } from './cards.ts';
import { signatures, type StarterName } from './starters.ts';
import { CLASS_DECKSETS, decksetOwnerOf, type FeaturedDecksetId } from './decksetCatalog.ts';
import type { StopKind } from './kingdom.ts';
import { pickOne, pickWeighted, type RngResult, type RngState } from './rng.ts';
import { OFFER_SIZE, STATUS_IS_AFFLICTION } from './rules.ts';
import { isUniqueCard, type UniqueCheck } from './unique.ts';
import { afflictionChanceBonusOf, cardChanceBonusOf, type SkillPick } from './skills.ts';
import type { CardRarity, StatusId } from './types.ts';
import { BATTLE_WAVES } from './battleTiers.ts';
import { BATTLE_TRIAL_CARD_ODDS, type BattleTrial } from '../constants/battleTrials.ts';
import { equipmentValue } from './equipmentCatalog.ts';
import type { Equipment } from './character.ts';

/** Extra options come only from the currently equipped amulet. */
export function cardOfferBonus(equipment: Equipment | undefined): number {
  return equipmentValue(equipment, 'cardOfferBonus');
}

// --- ODDS ---
type RarityWeights = { item: Exclude<CardRarity, 'basic'>; weight: number }[];

/** Rarity odds per kind of stop (grave never offers cards). */
const RARITY_ODDS: Record<Exclude<StopKind, 'grave' | 'greed-bargain'>, RarityWeights> = {
  horde: [
    { item: 'common', weight: 65 },
    { item: 'uncommon', weight: 30 },
    { item: 'rare', weight: 5 },
  ],
  elite: [
    { item: 'common', weight: 20 },
    { item: 'uncommon', weight: 55 },
    { item: 'rare', weight: 23 },
    { item: 'legendary', weight: 2 },
  ],
  champion: [
    { item: 'uncommon', weight: 50 },
    { item: 'rare', weight: 45 },
    { item: 'legendary', weight: 5 },
  ],
  altar: [
    { item: 'uncommon', weight: 40 },
    { item: 'rare', weight: 52 },
    { item: 'legendary', weight: 8 },
  ],
};
const REGIMENTAL_ODDS: RarityWeights = [
  { item: 'uncommon', weight: 30 }, { item: 'rare', weight: 60 }, { item: 'legendary', weight: 10 },
];
const GRAND_BATTLE_ODDS: RarityWeights = [
  { item: 'uncommon', weight: 12 }, { item: 'rare', weight: 68 }, { item: 'legendary', weight: 20 },
];

type StoryFightSource = 'horde' | 'elite' | 'champion';
/** A fight's reward odds: the three Story sources, or a Challenge, Gauntlet or Siege. */
type StoryRewardSource = StoryFightSource | BattleTrial;
type RewardRarity = Exclude<CardRarity, 'basic'>;

/** Per-slot Story preview targets, before empty tiers are removed. */
export const STORY_PREVIEW_CARD_ODDS: Readonly<Record<StoryFightSource, Readonly<Record<RewardRarity, number>>>> = {
  horde: { common: 60, uncommon: 30, rare: 7, epic: 2, legendary: 1 },
  elite: { common: 45, uncommon: 35, rare: 13, epic: 5, legendary: 2 },
  champion: { common: 0, uncommon: 0, rare: 55, epic: 30, legendary: 15 },
};
/** Per-slot rarity targets of any reward source, trials included. */
const storyCardOddsOf = (source: StoryRewardSource) =>
  source === 'horde' || source === 'elite' || source === 'champion' ? STORY_PREVIEW_CARD_ODDS[source] : BATTLE_TRIAL_CARD_ODDS[source];
/** Move some Common/Uncommon weight into each higher rarity as Story progresses. */
export function regionalStoryRewardOdds(source: StoryRewardSource, regionIndex: number) {
  const base = storyCardOddsOf(source);
  const steps = Math.max(0, Math.min(8, regionIndex));
  const lowerTotal = base.common + base.uncommon;
  if (!steps || !lowerTotal) return base;
  const rare = 1.5 * steps, epic = .75 * steps, legendary = .5 * steps;
  const scale = 1 - (rare + epic + legendary) / lowerTotal;
  return { common: base.common * scale, uncommon: base.uncommon * scale,
    rare: base.rare + rare, epic: base.epic + epic, legendary: base.legendary + legendary };
}

const REWARD_RARITIES: readonly RewardRarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary'];

// --- RARE OFFSET ---
/**
 * Slay the Spire style pity for Rare-or-better Spoils, in percentage points.
 * Each run starts on the table odds; every Common rolled raises the
 * Rare-or-better chance by `perCommon`, and rolling Rare or better resets it.
 * Slay the Spire's own numbers (-5, +1) left our average odds unchanged,
 * so the step is doubled and the start is the table itself.
 */
export const RARE_OFFSET = { start: 0, perCommon: 2, cap: 40 } as const;

type RarityOdds = Readonly<Record<RewardRarity, number>>;
const RARE_PLUS: readonly RewardRarity[] = ['rare', 'epic', 'legendary'];
const isRarePlus = (rarity: RewardRarity) => RARE_PLUS.includes(rarity);

/**
 * Moves `offset` points into Rare, Epic and Legendary (keeping their ratio),
 * taking them from Common first and then Uncommon. A negative offset
 * hands the points back to Common. The total stays the same.
 */
export function applyRareOffset(odds: RarityOdds, offset: number): RarityOdds {
  const rarePlus = RARE_PLUS.reduce((sum, rarity) => sum + odds[rarity], 0);
  if (!offset || !rarePlus) return odds;
  const shift = Math.max(-rarePlus, Math.min(offset, odds.common + odds.uncommon));
  const fromCommon = shift > 0 ? Math.min(shift, odds.common) : shift;
  const scale = (rarePlus + shift) / rarePlus;
  return { common: odds.common - fromCommon, uncommon: odds.uncommon - (shift - fromCommon),
    rare: odds.rare * scale, epic: odds.epic * scale, legendary: odds.legendary * scale };
}

/** The offset after one rolled card: Commons build it up, Rare or better resets it. */
const nextRareOffset = (offset: number, rarity: RewardRarity): number =>
  isRarePlus(rarity) ? RARE_OFFSET.start
    : rarity === 'common' ? Math.min(RARE_OFFSET.cap, offset + RARE_OFFSET.perCommon) : offset;

// --- SKILL TREE ODDS ---
/** True when a card lays an affliction on someone (Poison, Bleed, Hex ...). */
const appliesAffliction = (cardId: CardId): boolean =>
  getCard(cardId).effects.some(
    (effect) => (effect.kind in STATUS_IS_AFFLICTION && STATUS_IS_AFFLICTION[effect.kind as StatusId])
  );

/**
 * How much likelier the skill tree makes a card (0.3 = +30%): by its
 * type (Armory, Quiver), or GRIMOIRE for any card that afflicts.
 */
const offerBonusOf = (cardId: CardId, picks: readonly SkillPick[], legacyRange = false): number => {
  const type = getCard(cardId).type;
  const afflictionBonus = appliesAffliction(cardId) ? afflictionChanceBonusOf(picks) : 0;
  return Math.max(legacyRange && type === 'magic' ? 0 : cardChanceBonusOf(picks, type), afflictionBonus);
};

const offerWeight = (item: CardId, starter: StarterName | undefined, picks: readonly SkillPick[], campaignRegion: number | undefined, legacyRange = false): number => {
  const type = getCard(item).type;
  const regional = campaignRegion !== undefined && CAMPAIGN_CARD_REGIONS[item] !== undefined &&
    campaignRegion - CAMPAIGN_CARD_REGIONS[item]! <= 1;
  return (starter && type === getCard(signatures[starter]).type ? 3 : 1) *
    (regional ? 2.5 : 1) * (1 + offerBonusOf(item, picks, legacyRange));
};

/** Pick at the same next RNG position regardless of whether bonuses apply. */
const pickCard = (rng: RngState, pool: readonly CardId[], weightOf: (item: CardId) => number): RngResult<CardId> => {
  if (pool.every((item) => weightOf(item) === 1)) return pickOne(rng, pool);
  return pickWeighted(rng, pool.map((item) => ({ item, weight: weightOf(item) })));
};

// --- ROLLS ---

/** Find the currently eligible cards within one legacy reward tier. */
function legacyTierCards(rarity: RewardRarity, specialImbues: boolean, campaignRegion: number | undefined, guardExpansion: boolean): CardId[] {
  return cardsOfRarity(rarity).filter(id =>
    (!specialImbues || getCard(id).type !== 'imbue') &&
    (CAMPAIGN_CARD_REGIONS[id] ?? -1) <= (campaignRegion ?? -1) && (isGuardExpansionCard(id) ? guardExpansion : !STORY_PREVIEW_DECKSET_CARD_IDS.includes(id)));
}

/** Apply the same reinforcement and pressure weights to every option. */
function legacyRarityWeights(source: Exclude<StopKind, 'grave' | 'greed-bargain'>, waves: number, pushes: number): RarityWeights {
  const odds = waves >= BATTLE_WAVES.grand ? GRAND_BATTLE_ODDS
    : waves >= BATTLE_WAVES.regimental ? REGIMENTAL_ODDS : RARITY_ODDS[source];
  return pushes > 0 ? odds.map(entry => ({
    ...entry, weight: entry.weight * (1 + pushes * (entry.item === 'legendary' ? 0.75 : entry.item === 'rare' ? 0.35 : 0)),
  })) : odds;
}

/**
 * Rolls one card not already offered (falls back to any card of the
 * rarity). Cards in `barred` (Unique cards the deck already holds) are
 * never offered, unless they are the whole pool.
 */
const rollOneOffer = (
  state: RngState,
  source: Exclude<StopKind, 'grave' | 'greed-bargain'>,
  taken: readonly CardId[],
  starter?: StarterName,
  skillPicks: readonly SkillPick[] = [],
  barred: readonly CardId[] = [],
  specialImbues = false,
  waves = 0,
  pushes = 0,
  campaignRegion?: number,
  legacyRange = false,
  guardExpansion = false,
): RngResult<CardId> => {
  const weights = legacyRarityWeights(source, waves, pushes);
  const [rarity, afterRarity] = pickWeighted(state, weights);
  const fullPool = legacyTierCards(rarity, specialImbues, campaignRegion, guardExpansion);
  const allowed = fullPool.filter((id) => !barred.includes(id));
  const pool = allowed.length ? allowed : fullPool;
  const fresh = pool.filter((id) => !taken.includes(id));
  const candidates = fresh.length ? fresh : pool;
  return pickCard(afterRarity, candidates, id => offerWeight(id, starter, skillPicks, campaignRegion, legacyRange));
};

/**
 * Rolls OFFER_SIZE distinct card offers for a stop. A Unique card
 * already in `deck` is never offered (see unique.ts).
 */
export const rollOffers = (
  seed: RngState,
  source: Exclude<StopKind, 'grave' | 'greed-bargain'>,
  exclude: readonly CardId[] = [],
  starter?: StarterName,
  skillPicks: readonly SkillPick[] = [],
  deck: readonly CardId[] = [],
  isUnique: UniqueCheck = isUniqueCard,
  specialImbues = false,
  waves = 0,
  pushes = 0,
  campaignRegion?: number,
  bonus = 0,
  legacyRange = false,
  guardExpansion = false,
): CardId[] => {
  const offers: CardId[] = [];
  const barred = deck.filter(isUnique);
  let current = seed;
  for (let slot = 0; slot < OFFER_SIZE; slot += 1) {
    const [cardId, next] = rollOneOffer(current, source, [...exclude, ...offers], starter, skillPicks, barred, specialImbues, waves, pushes, campaignRegion, legacyRange, guardExpansion);
    offers.push(cardId);
    current = next;
  }
  if (!bonus) return offers;
  // Preserve the usual first three choices when possible; the expansion never duplicates a card.
  const distinct = [...new Set(offers.filter(id => !barred.includes(id) && !exclude.includes(id)))];
  const tierPools = legacyRarityWeights(source, waves, pushes).map(({ item, weight }) =>
    ({ item, weight, cards: legacyTierCards(item, specialImbues, campaignRegion, guardExpansion).filter(id => !barred.includes(id) && !exclude.includes(id)) }));
  while (distinct.length < OFFER_SIZE + bonus) {
    const tiers = tierPools.map(({ cards, ...tier }) => ({ ...tier, candidates: cards.filter(id => !distinct.includes(id)) }))
      .filter(tier => tier.candidates.length);
    if (!tiers.length) break;
    const [tier, afterRarity] = pickWeighted(current, tiers.map(tier => ({ item: tier, weight: tier.weight })));
    const [id, next] = pickCard(afterRarity, tier.candidates, card => offerWeight(card, starter, skillPicks, campaignRegion, legacyRange));
    distinct.push(id);
    current = next;
  }
  return distinct;
};

type StoryPreviewOptions = {
  exclude?: readonly CardId[];
  starter?: StarterName | undefined;
  skillPicks?: readonly SkillPick[] | undefined;
  deck?: readonly CardId[];
  isUnique?: UniqueCheck;
  specialImbues?: boolean;
  offerCount?: number;
  legendaryPoints?: number;
  classMatch?: StarterName | undefined;
  omitImbues?: boolean;
  guaranteeDamage?: boolean;
  regionalRarity?: boolean;
  guardExpansion?: boolean;
  /** Running Rare-or-better offset; omitted for champions and older runs. */
  rareOffset?: number | undefined;
};

export const isStorySpoilsImbue = (id: CardId): boolean => getCard(id).type === 'imbue' || decksetOwnerOf(id) === 'imbueSet';

export function matchesStoryRewardClass(id: CardId, starter: StarterName): boolean {
  const owner = decksetOwnerOf(id);
  return owner !== undefined && (CLASS_DECKSETS[starter] as readonly FeaturedDecksetId[]).includes(owner);
}

/** Leave the other rolled rewards untouched. Prefer the reserved slot's exact rarity. */
function reserveStoryClassCard(
  offers: CardId[], current: RngState, campaignRegion: number, blocked: ReadonlySet<CardId>,
  starter: StarterName | undefined, skillPicks: readonly SkillPick[], specialImbues: boolean, omitImbues: boolean,
  fixedRarity?: BossCardRarity,
): CardId[] {
  if (!starter || offers.some(id => matchesStoryRewardClass(id, starter))) return offers;
  const picked = new Set(offers);
  const pool = (fixedRarity ? cardsOfRarity(fixedRarity) : REWARD_RARITIES.flatMap(rarity => cardsOfRarity(rarity))).filter(id =>
    !blocked.has(id) && !picked.has(id) && (CAMPAIGN_CARD_REGIONS[id] ?? -1) <= campaignRegion &&
    (!omitImbues || !isStorySpoilsImbue(id)) &&
    (!specialImbues || getCard(id).type !== 'imbue' || STORY_PREVIEW_DECKSET_CARD_IDS.includes(id)) &&
    matchesStoryRewardClass(id, starter));
  if (!pool.length) return offers;
  const rank = (id: CardId) => REWARD_RARITIES.findIndex(rarity => getCard(id).rarity === rarity);
  const slot = offers.findLastIndex(offer => pool.some(card => rank(card) === rank(offer)));
  const target = slot >= 0 ? slot : Math.max(0, offers.length - 1);
  const wanted = offers[target] === undefined ? rank(pool[0]!) : rank(offers[target]);
  const misses = (id: CardId) => Math.abs(rank(id) - wanted);
  const distance = Math.min(...pool.map(misses));
  offers[target] = pickCard(current, pool.filter(id => misses(id) === distance),
    id => offerWeight(id, undefined, skillPicks, campaignRegion))[0];
  return offers;
}

export type BossCardRarity = Extract<CardRarity, 'epic' | 'legendary'>;

/** Pick distinct cards of the boss's tier, favoring cards unlocked in this region. */
export function rollBossCardOffers(
  seed: RngState,
  rarity: BossCardRarity,
  campaignRegion: number,
  { exclude = [], starter, skillPicks = [], deck = [], isUnique = isUniqueCard, specialImbues = false, offerCount = OFFER_SIZE, classMatch, omitImbues = false, strictBossRarity = false, guardExpansion = false }: StoryPreviewOptions & { strictBossRarity?: boolean } = {},
): CardId[] {
  const blocked = new Set([...exclude, ...deck.filter(isUnique), ...(guardExpansion ? [] : GUARD_EXPANSION_CARD_IDS)]);
  let candidates = cardsOfRarity(rarity).filter(id => !blocked.has(id) &&
    (!omitImbues || !isStorySpoilsImbue(id)) &&
    (!specialImbues || getCard(id).type !== 'imbue' || STORY_PREVIEW_DECKSET_CARD_IDS.includes(id)));
  if (classMatch) candidates = candidates.filter(id => (CAMPAIGN_CARD_REGIONS[id] ?? -1) <= campaignRegion);
  const offers: CardId[] = [];
  let current = seed;
  while (offers.length < offerCount && candidates.length) {
    const regional = candidates.filter(id => (CAMPAIGN_CARD_REGIONS[id] ?? -1) <= campaignRegion);
    const [id, next] = pickCard(current, regional.length ? regional : candidates,
      card => offerWeight(card, classMatch ? undefined : starter, skillPicks, campaignRegion));
    offers.push(id);
    candidates = candidates.filter(card => card !== id);
    current = next;
  }
  // Older runs reserved an off-tier class card if no on-tier match remained.
  return reserveStoryClassCard(offers, current, campaignRegion, blocked, classMatch, skillPicks, specialImbues, omitImbues,
    strictBossRarity ? rarity : undefined);
}

/**
 * Version 4 Story-preview victory and reroll picker. Roll rarity before
 * considering per-card bonuses, and renormalize over only populated tiers.
 * Excluded and owned Unique cards never re-enter; a depleted pool returns
 * fewer offers rather than duplicates. Legacy stop RNG stays independent.
 */
export function rollStoryPreviewOffers(seed: RngState, source: StoryRewardSource, campaignRegion: number, options: StoryPreviewOptions = {}): CardId[] {
  return rollStoryPreviewSpoils(seed, source, campaignRegion, options).offers;
}

/**
 * Same roll as rollStoryPreviewOffers, plus the Rare offset after it.
 * Champions ignore the offset because their table is already Rare or better.
 */
export function rollStoryPreviewSpoils(
  seed: RngState,
  source: StoryRewardSource,
  campaignRegion: number,
  { exclude = [], starter, skillPicks = [], deck = [], isUnique = isUniqueCard, specialImbues = false, offerCount, legendaryPoints = 0, classMatch, omitImbues = false, guaranteeDamage = false, regionalRarity = false, rareOffset, guardExpansion = false }: StoryPreviewOptions = {}
): { offers: CardId[]; rareOffset: number | undefined } {
  const tracksOffset = rareOffset !== undefined && source !== 'champion';
  let offset = tracksOffset ? rareOffset : 0;
  const odds = regionalRarity ? regionalStoryRewardOdds(source, campaignRegion) : storyCardOddsOf(source);
  const blocked = new Set([...exclude, ...deck.filter(isUnique), ...(guardExpansion ? [] : GUARD_EXPANSION_CARD_IDS)]);
  const tiers = REWARD_RARITIES.filter(rarity => odds[rarity] > 0).map(rarity => ({
    rarity,
    available: cardsOfRarity(rarity).filter(id =>
      !blocked.has(id) && (CAMPAIGN_CARD_REGIONS[id] ?? -1) <= campaignRegion &&
      (!omitImbues || !isStorySpoilsImbue(id)) &&
      (!specialImbues || getCard(id).type !== 'imbue' || STORY_PREVIEW_DECKSET_CARD_IDS.includes(id))),
  }));
  const damagePool = guaranteeDamage ? tiers.flatMap(tier => tier.available.filter(isStoryDamageCard)) : [];
  const offers: CardId[] = [];
  let current = seed;
  for (let slot = 0; slot < (offerCount ?? OFFER_SIZE); slot += 1) {
    const slotOdds = tracksOffset ? applyRareOffset(odds, offset) : odds;
    const choices = tiers.filter(({ available }) => available.length).map(item => ({ item, weight: slotOdds[item.rarity] }));
    if (!choices.length) break;
    const legendary = choices.find(entry => entry.item.rarity === 'legendary');
    if (legendary && choices.length > 1 && legendaryPoints > 0) {
      const ordinaryWeight = choices.reduce((sum, entry) => sum + entry.weight, 0) - legendary.weight;
      const shift = Math.min(ordinaryWeight, (ordinaryWeight + legendary.weight) * legendaryPoints / 100);
      legendary.weight += shift;
      for (const entry of choices) if (entry !== legendary) entry.weight *= 1 - shift / ordinaryWeight;
    }
    const [tier, next] = pickWeighted(current, choices);
    const [id, afterCard] = pickCard(next, tier.available, card => offerWeight(card, classMatch ? undefined : starter, skillPicks, campaignRegion));
    offers.push(id);
    tier.available = tier.available.filter(card => card !== id);
    if (tracksOffset) offset = nextRareOffset(offset, tier.rarity);
    current = afterCard;
  }
  reserveStoryClassCard(offers, current, campaignRegion, blocked, classMatch, skillPicks, specialImbues, omitImbues);
  if (damagePool.length && offers.length && !offers.some(isStoryDamageCard)) {
    const classCount = classMatch ? offers.filter(card => matchesStoryRewardClass(card, classMatch)).length : 0;
    const preservesClass = (id: CardId, replaced: CardId) => !classMatch || classCount !== 1 ||
      !matchesStoryRewardClass(replaced, classMatch) || matchesStoryRewardClass(id, classMatch);
    const fresh = damagePool.filter(id => !offers.includes(id));
    // Prefer the exact rolled rarity without removing the sole class option.
    const eligible = offers.map(card => fresh.filter(id => preservesClass(id, card)));
    const sameRarity = offers.map((card, slot) => eligible[slot]!.filter(id => getCard(id).rarity === getCard(card).rarity));
    const exact = sameRarity.findLastIndex(pool => pool.length > 0);
    const slot = exact >= 0 ? exact : eligible.findLastIndex(pool => pool.length > 0);
    if (slot >= 0) {
      const pool = exact >= 0 ? sameRarity[slot]! : eligible[slot]!;
      const wanted = REWARD_RARITIES.indexOf(getCard(offers[slot]!).rarity as RewardRarity);
      const distance = (id: CardId) => Math.abs(REWARD_RARITIES.indexOf(getCard(id).rarity as RewardRarity) - wanted);
      const closest = Math.min(...pool.map(distance));
      offers[slot] = pickCard(current, pool.filter(id => distance(id) === closest),
        id => offerWeight(id, classMatch ? undefined : starter, skillPicks, campaignRegion))[0];
    }
  }
  return { offers, rareOffset: tracksOffset ? offset : rareOffset };
}

/** Damage options must actually hit, not merely apply a damaging affliction. */
export const isStoryDamageCard = (id: CardId): boolean =>
  getCard(id).effects.some(effect => effect.kind === 'damage' && effect.amount > 0);
