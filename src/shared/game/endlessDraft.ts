import { isGuardExpansionCard } from './guardExpansionAvailability.ts';
import { ALL_CARD_IDS, STORY_PREVIEW_DECKSET_CARD_IDS, getCard, isCardId, isCardInPlay, type CardId } from './cards.ts';
import { hashSeed, nextInt, pickDistinct, pickWeighted } from './rng.ts';
import { keepsUniqueLimit } from './unique.ts';
import { isStarterName, starterNames, type StarterName } from './starters.ts';
import type { CardType } from './types.ts';
import { CLASS_DECKSETS, GENERALIZED_DECKSET_IDS, decksetOwnerOf, type FeaturedDecksetId } from './decksetCatalog.ts';
import { isActiveCard } from './cardAvailability.ts';
import { EVENT_DECKSET_CARD_IDS } from './eventDeckset.ts';

// --- DRAFT CONFIGURATION ---
const LEGACY_DRAFT_SIZE = 11;
const CLASS_DRAFT_SIZE = 20;
/** Players pick a short or full draft; checkpoints below are counted on the full 20-card draft. */
export const DRAFT_SIZES = [10, 20] as const;
export type DraftSize = typeof DRAFT_SIZES[number];
/** Refresh tokens per draft: a full 20-card draft gets 10, shorter drafts keep 5. */
const FULL_DRAFT_REFRESHES = 10;
const SHORT_DRAFT_REFRESHES = 5;
export const DRAFT_PANDORA_STAGE = 8;
export const DRAFT_POWER_STAGES = [10, 20] as const;
export type DraftPowerStage = typeof DRAFT_POWER_STAGES[number];
export const ENDLESS_DRAFT_PACK_SIZE = 3;
const OFFER_COUNT = 3;
const RARE_PICK_INTERVAL = 5;
export const ENDLESS_CLASS_TYPES: Record<StarterName, readonly [CardType, CardType]> = {
  Warrior: ['melee', 'defend'],
  Mage: ['magic', 'utility'],
  Hexer: ['curse', 'buff'],
  Archer: ['range', 'movement'],
};
/** `general` marks the extra offer drawn from the general pool. */
export type DraftOffer = { name?: StarterName; cards: readonly CardId[]; general?: true };
export type EndlessDraft = { number: number; cards: CardId[]; starter?: StarterName;
  cardChoiceBonus?: 1;
  /** Pin the reward pool across a save or reload. Missing means pre-Wild. */
  wildImbues?: true;
  /** v31+: Sanctified Flesh and Dune Bulwark can roll as Borrowed Powers. */
  vitalPowers?: true;
  /** From Daily v30 the three-card class pack sits on top of the 10/20 drafted picks. */
  startersApart?: true;
  classOfferGuarantee?: true;
  /** Daily v32+: the class guarantee needs a card from the class's deck pool, not just a focus type. */
  classPoolOffers?: true;
  /** The reward pool of the signed draft, preserved on reload. */
  guardExpansion?: true;
  pandora?: 'revealing' | 'opened' | 'deferred';
  refreshesUsed?: number; roundRefresh?: number; powerPicks?: Partial<Record<DraftPowerStage, number>>;
  /** Borrowed Power rerolls per stage. Each one spends a token from the same pool as card refreshes. */
  powerRerolls?: Partial<Record<DraftPowerStage, number>>;
  /** Picks for deck powers: draft card positions to Destroy/Transform, or the Add card offer index. */
  powerTargets?: Partial<Record<DraftPowerStage, number[]>>;
  /** Chosen with the class. Missing means the full 20-card draft (all saves before the choice existed). */
  size?: DraftSize };

// --- DRAFT CHECKPOINTS ---
/** Anything that knows its draft length (a draft, or a save still being validated). */
type DraftLength = { size?: DraftSize | undefined; startersApart?: true | undefined };

/** Cards held before the first drafted pick: the class pack when it sits apart, else none (older drafts counted it). */
export function draftStarterCards(draft: DraftLength): number {
  return draft.startersApart ? ENDLESS_DRAFT_PACK_SIZE : 0;
}

/**
 * Scale a 20-card checkpoint to this draft's length (a 10-card draft opens Pandora at 4 and powers
 * at 5 and 10), then shift it past the class pack so it lands on that many drafted picks.
 */
function scaledCheckpoint(draft: DraftLength, fullDraftCards: number): number {
  return Math.round(fullDraftCards * (draft.size ?? CLASS_DRAFT_SIZE) / CLASS_DRAFT_SIZE) + draftStarterCards(draft);
}

/** Card count at which this draft offers Pandora's Box. */
export function draftPandoraAt(draft: DraftLength): number {
  return scaledCheckpoint(draft, DRAFT_PANDORA_STAGE);
}

/** Card count at which this draft offers the given starting power (stage names stay 10 and 20). */
export function draftPowerAt(draft: DraftLength, stage: DraftPowerStage): number {
  return scaledCheckpoint(draft, stage);
}

/** Refresh tokens this draft starts with. */
export function endlessDraftRefreshes(draft: DraftLength & { starter?: StarterName | undefined; cards: readonly unknown[] }): number {
  const fullClassDraft = (draft.starter !== undefined || draft.cards.length === 0) && (draft.size ?? CLASS_DRAFT_SIZE) === CLASS_DRAFT_SIZE;
  return fullClassDraft ? FULL_DRAFT_REFRESHES : SHORT_DRAFT_REFRESHES;
}

/** Refresh tokens still unspent; card refreshes and Borrowed Power rerolls share them. */
export function draftRefreshesLeft(draft: EndlessDraft): number {
  return Math.max(0, endlessDraftRefreshes(draft) - (draft.refreshesUsed ?? 0));
}

/** Spend one shared refresh token to roll the pending Borrowed Power offers again. */
export function rerollDraftPower(draft: EndlessDraft): EndlessDraft {
  const stage = pendingDraftPower(draft);
  if (stage === undefined || pendingDraftPandora(draft) || draftRefreshesLeft(draft) === 0) return draft;
  return { ...draft, refreshesUsed: (draft.refreshesUsed ?? 0) + 1,
    powerRerolls: { ...draft.powerRerolls, [stage]: (draft.powerRerolls?.[stage] ?? 0) + 1 } };
}

/** Only the listed draft lengths are valid. */
export function isDraftSize(value: unknown): value is DraftSize {
  return DRAFT_SIZES.some(size => size === value);
}

/** A class draft pauses after its eighth card until Pandora is resolved or deferred. */
export function pendingDraftPandora(draft: EndlessDraft): boolean {
  return !!draft.starter && draft.cards.length >= draftPandoraAt(draft) &&
    (draft.pandora === undefined || draft.pandora === 'revealing');
}

/** Earlier unfinished 20-card drafts also get the two free starting picks. */
export function pendingDraftPower(draft: EndlessDraft): DraftPowerStage | undefined {
  if (!draft.starter) return undefined;
  return DRAFT_POWER_STAGES.find(stage => draft.cards.length >= draftPowerAt(draft, stage) && draft.powerPicks?.[stage] === undefined);
}

/** Check the limited draft counters and persisted starting choices. */
function validCounter(value: unknown, max: number): boolean {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= max;
}

/** Saved per-stage pick lists: up to 3 card positions each. */
function validPowerTargetLists(value: unknown): boolean {
  return !!value && typeof value === 'object' && !Array.isArray(value) &&
    Object.entries(value).every(([stage, list]) => (stage === '10' || stage === '20') && Array.isArray(list) &&
      list.length <= 3 && list.every(entry => validCounter(entry, CLASS_DRAFT_SIZE + ENDLESS_DRAFT_PACK_SIZE)));
}

/** Draft card positions a deck power can pick at this stage: copies destroyed at an earlier stage are gone. */
export function draftPowerLiveCopies(draft: EndlessDraft, stage: DraftPowerStage, earlierDestroyed: readonly number[]): number[] {
  return Array.from({ length: draftPowerAt(draft, stage) }, (_, i) => i).filter(i => !earlierDestroyed.includes(i));
}

/** Saved per-stage counters: power picks hold an offer index, rerolls a token count. */
function validStageCounters(value: unknown, max: number): boolean {
  return !!value && typeof value === 'object' && !Array.isArray(value) &&
    Object.entries(value).every(([stage, count]) => (stage === '10' || stage === '20') && validCounter(count, max));
}

/** Total deck size: drafted picks plus a kept-apart class pack. Partly drafted 11-card decks stay playable. */
export function endlessDraftSize(draft: EndlessDraft): number {
  return draft.starter || draft.cards.length === 0 ? (draft.size ?? CLASS_DRAFT_SIZE) + draftStarterCards(draft) : LEGACY_DRAFT_SIZE;
}

/** Drafted picks made so far and the pick target, for display: the class pack is not counted when it sits apart. */
export function draftPickProgress(draft: EndlessDraft): { picks: number; target: number } {
  const starters = draft.starter ? draftStarterCards(draft) : 0;
  return { picks: Math.max(0, draft.cards.length - starters), target: endlessDraftSize(draft) - starters };
}

// --- OFFER POOLS ---
/** Draft only currently playable player/neutral cards; Imbues keep their shop/drop rules. */
function isDraftable(id: CardId, guardExpansion: boolean): boolean {
  const card = getCard(id);
  return isCardInPlay(id) && !card.trainingOnly && (isGuardExpansionCard(id) ? guardExpansion : !STORY_PREVIEW_DECKSET_CARD_IDS.includes(id)) && card.pool !== 'unit' && card.type !== 'imbue';
}

// --- GENERAL POOL (FOURTH OFFER) ---
/** Decksets any class can use: Guard, Movement, Healing, Imbue and Utility. Starter (Basic) cards join them. */
const GENERAL_DRAFT_DECKSETS: readonly FeaturedDecksetId[] = [...GENERALIZED_DECKSET_IDS, 'imbueSet', 'otherSet'];
/** Percent chances that the general slot draws from a rare pool instead. */
const EVENT_OFFER_PERCENT = 8;
const QUEST_OFFER_PERCENT = 5;

/** Playable cards that are not unit-only, training-only or story previews. */
function isGeneralCandidate(id: CardId, guardExpansion: boolean): boolean {
  const card = getCard(id);
  return isActiveCard(id) && !card.trainingOnly && (isGuardExpansionCard(id) ? guardExpansion : !STORY_PREVIEW_DECKSET_CARD_IDS.includes(id)) && card.pool !== 'unit';
}

/** Starter, Guard, Movement, Healing, Imbue and Utility cards (Imbues included here on purpose). */
export const GENERAL_DRAFT_POOL: readonly CardId[] = ALL_CARD_IDS.filter(id => isCardInPlay(id) && isGeneralCandidate(id, true) &&
  (getCard(id).rarity === 'basic' || GENERAL_DRAFT_DECKSETS.includes(decksetOwnerOf(id)!)));
const EVENT_DRAFT_POOL: readonly CardId[] = EVENT_DECKSET_CARD_IDS.filter(id => isGeneralCandidate(id, false));
const QUEST_DRAFT_POOL: readonly CardId[] = ALL_CARD_IDS.filter(id => getCard(id).questOnly === true && isGeneralCandidate(id, false));

/** Rare-pick rounds want Rare or better; other rounds want Basic to Uncommon. */
function fitsRoundRarity(id: CardId, rarePick: boolean): boolean {
  const { rarity } = getCard(id);
  return rarePick ? rarity === 'rare' || rarity === 'epic' || rarity === 'legendary' : rarity === 'basic' || rarity === 'common' || rarity === 'uncommon';
}

/**
 * One seeded extra offer from the general pool. A roll first picks the source
 * (Event 8%, Quest reward 5%, otherwise general), then a card of the round's rarity
 * when the source has one. Refreshes reroll it with their own seed.
 */
function generalOffer(seed: number, rarePick: boolean, exclude: readonly CardId[], guardExpansion: boolean): CardId | undefined {
  const [roll, next] = nextInt(hashSeed(seed + ':general-source'), 100);
  const source = roll < EVENT_OFFER_PERCENT ? EVENT_DRAFT_POOL
    : roll < EVENT_OFFER_PERCENT + QUEST_OFFER_PERCENT ? QUEST_DRAFT_POOL : GENERAL_DRAFT_POOL;
  const open = (pool: readonly CardId[]) => pool.filter(id => !exclude.includes(id) && (guardExpansion || !isGuardExpansionCard(id)));
  const sourceCards = open(source).length ? open(source) : open(GENERAL_DRAFT_POOL);
  const ofRarity = sourceCards.filter(id => fitsRoundRarity(id, rarePick));
  return pickDistinct(next, ofRarity.length ? ofRarity : sourceCards, 1)[0][0];
}

// --- OPENING PACKS ---
/** Opening slots: a cheap class card, a Rare-or-better class card, then a cheap shared card. */
type OpeningTier = 'support' | 'premium';
type OpeningSlot = { source: 'class' | 'general'; tier: OpeningTier };
const OPENING_SLOTS: readonly OpeningSlot[] = [
  { source: 'class', tier: 'support' },
  { source: 'class', tier: 'premium' },
  { source: 'general', tier: 'support' },
];
const GENERAL_PACKS: readonly FeaturedDecksetId[] = GENERALIZED_DECKSET_IDS;

/** Tier rules for the opening cards. */
function fitsOpeningTier(id: CardId, tier: OpeningTier): boolean {
  const { cost, rarity } = getCard(id);
  return tier === 'support'
    ? cost <= 2 && (rarity === 'common' || rarity === 'uncommon')
    : rarity === 'rare' || rarity === 'legendary';
}

/** A class's own packs for its opening cards; shared packs (Guard, Movement, Healing) fill the general slot instead. */
export function openingClassPacks(name: StarterName): readonly FeaturedDecksetId[] {
  return CLASS_DECKSETS[name].filter(id => !GENERAL_PACKS.includes(id));
}

/**
 * Each class starts with three seeded cards: two from its own deck packs (one pack per card
 * where it has two or more) and one from a Generalized deckset. When a pack has no card of the
 * slot's tier, the slot widens to the source's other packs, then to any of its cards (Archer
 * packs have no Rare yet), and only then to any draftable card of that tier.
 */
function openingPacks(seed: number, guardExpansion: boolean): DraftOffer[] {
  const eligible = ALL_CARD_IDS.filter(id => isDraftable(id, guardExpansion));
  const used = new Set<CardId>();
  const draw = (pool: readonly CardId[], salt: string): CardId | undefined => {
    const [id] = pickDistinct(hashSeed(seed + ':opener:' + salt), pool.filter(id => !used.has(id)), 1)[0];
    if (id) used.add(id);
    return id;
  };
  const inPacks = (packs: readonly FeaturedDecksetId[], tier?: OpeningTier) =>
    eligible.filter(id => packs.includes(decksetOwnerOf(id)!) && (!tier || fitsOpeningTier(id, tier)));
  return starterNames.map(name => {
    const order = (packs: readonly FeaturedDecksetId[], salt: string) =>
      pickDistinct(hashSeed(seed + ':opener:' + name + ':' + salt), packs, packs.length)[0];
    const sources = { class: order(openingClassPacks(name), 'packs'), general: order(GENERAL_PACKS, 'general') };
    const cards = OPENING_SLOTS.flatMap(({ source, tier }, slot) => {
      const packs = sources[source];
      const pack = packs[slot % packs.length]!;
      const salt = name + ':' + slot;
      const card = draw(inPacks([pack], tier), salt) ??
        draw(inPacks(packs, tier), salt + ':source') ??
        draw(inPacks(packs), salt + ':source-any') ??
        draw(eligible.filter(id => fitsOpeningTier(id, tier)), salt + ':mixed');
      return card ? [card] : [];
    });
    return { name, cards };
  });
}

/** Read saved picks as identities, not old positions in the offer list. */
export function isSavedEndlessDraft(value: unknown): value is EndlessDraft {
  const savedSize = value && typeof value === 'object' && 'size' in value ? value.size : undefined;
  const size = isDraftSize(savedSize) ? savedSize : undefined;
  if (savedSize !== undefined && size === undefined) return false;
  const startersApart = value && typeof value === 'object' && 'startersApart' in value ? value.startersApart : undefined;
  if (startersApart !== undefined && startersApart !== true) return false;
  const length = { size, startersApart: startersApart === true ? true as const : undefined };
  return !!value && typeof value === 'object' && 'number' in value &&
    typeof value.number === 'number' && Number.isSafeInteger(value.number) && value.number > 0 &&
    'cards' in value && Array.isArray(value.cards) &&
    (!('starter' in value) || isStarterName(value.starter)) &&
    (!('pandora' in value) || ('starter' in value && value.cards.length >= draftPandoraAt(length) &&
      (value.pandora === 'revealing' || value.pandora === 'opened' || value.pandora === 'deferred'))) &&
    (!('refreshesUsed' in value) || validCounter(value.refreshesUsed, endlessDraftRefreshes({ size, starter: 'starter' in value && isStarterName(value.starter) ? value.starter : undefined, cards: value.cards }))) &&
    (!('roundRefresh' in value) || validCounter(value.roundRefresh, FULL_DRAFT_REFRESHES)) &&
    (!('cardChoiceBonus' in value) || value.cardChoiceBonus === 1) &&
    (!('wildImbues' in value) || value.wildImbues === true) &&
    (!('vitalPowers' in value) || value.vitalPowers === true) &&
    (!('classOfferGuarantee' in value) || value.classOfferGuarantee === true) &&
    (!('classPoolOffers' in value) || value.classPoolOffers === true) &&
    (!('guardExpansion' in value) || value.guardExpansion === true) &&
    (!('powerPicks' in value) || validStageCounters(value.powerPicks, 2)) &&
    (!('powerRerolls' in value) || validStageCounters(value.powerRerolls, FULL_DRAFT_REFRESHES)) &&
    (!('powerTargets' in value) || validPowerTargetLists(value.powerTargets)) &&
    (value.cards.length === 0 || (value.cards.length >= ENDLESS_DRAFT_PACK_SIZE &&
      value.cards.length <= ('starter' in value ? (size ?? CLASS_DRAFT_SIZE) + draftStarterCards(length) : LEGACY_DRAFT_SIZE))) &&
    value.cards.every(isCardId) && keepsUniqueLimit(value.cards);
}

/** Picks are seeded per day, attempt, and round, so a reload cannot reroll them. */
export function endlessDraftOffers(day: string, draft: EndlessDraft): DraftOffer[] {
  const count = draft.cards.length;
  const size = endlessDraftSize(draft);
  if (count >= size) return [];
  const seed = hashSeed(day + ':endless-draft:v1:' + draft.number + ':' + count);
  const guardExpansion = draft.guardExpansion === true;
  if (!count) return openingPacks(seed, guardExpansion);
  const offerCount = OFFER_COUNT + (draft.cardChoiceBonus ?? 0);

  // Count cards, including the three-card class pack. Refreshes stay in the same pool.
  const rarePick = (count + 1) % RARE_PICK_INTERVAL === 0 || (!draft.starter && count === size - 1);
  const eligible = ALL_CARD_IDS.filter(id => isDraftable(id, guardExpansion) && !draft.cards.includes(id));
  const pool = eligible.filter(id => {
    const card = getCard(id);
    if (rarePick) return card.rarity === 'rare' || card.rarity === 'legendary';
    if (count === 3 && draft.starter) return card.cost <= 2 && (card.rarity === 'common' || card.rarity === 'uncommon');
    if (count === 3 || count === 7 || (draft.starter && count === 13)) return card.type === 'defend' && card.cost <= 2;
    return card.rarity === 'common' || card.rarity === 'uncommon';
  });
  const available = rarePick || pool.length >= OFFER_COUNT ? pool : eligible;
  const starter = draft.classOfferGuarantee ? draft.starter : undefined;
  const isClassCard = classCardTest(starter, draft.classPoolOffers === true);
  // Keep special-round picks but allow one standard
  // rarity class card if none in the defensive or rare pool matches.
  const classPool = available.filter(isClassCard);
  const standardClass = () => eligible.filter(id => {
    const { rarity } = getCard(id);
    return isClassCard(id) && (rarity === 'common' || rarity === 'uncommon');
  });
  // Deck pool drafts fall back on any round; if no standard card is left, any class pool card will do.
  const classFallback = classPool.length || !starter ? classPool
    : draft.classPoolOffers ? (standardClass().length ? standardClass() : eligible.filter(isClassCard))
    : (rarePick || [7, 13].includes(count)) ? standardClass() : classPool;
  let offers = guaranteeClassOffer(seed, weightedDraftCards(seed, available, offerCount, draft.starter), classFallback, isClassCard, starter);
  for (let refresh = 1; refresh <= (draft.roundRefresh ?? 0); refresh++) {
    const fresh = available.filter(id => !offers.includes(id));
    const freshClass = classFallback.filter(id => !offers.includes(id));
    if (!fresh.length && !freshClass.length) break;
    const refreshSeed = hashSeed(seed + ':refresh:' + refresh);
    const changed = weightedDraftCards(refreshSeed, fresh, offerCount, draft.starter);
    const unchanged = weightedDraftCards(hashSeed(seed + ':fill:' + refresh), offers, offerCount, draft.starter);
    offers = guaranteeClassOffer(refreshSeed, [...changed, ...unchanged].slice(0, offerCount),
      freshClass.length ? freshClass : classFallback, isClassCard, starter);
  }
  // The general slot always comes last, so older saved picks keep their offer indexes.
  const extra = draft.starter ? generalOffer(hashSeed(seed + ':general:' + (draft.roundRefresh ?? 0)), rarePick, [...draft.cards, ...offers], guardExpansion) : undefined;
  return [...offers.map((id): DraftOffer => ({ cards: [id] })), ...(extra ? [{ cards: [extra], general: true as const }] : [])];
}

/**
 * What counts as a class card for the guarantee: from Daily v32 a card from the class's
 * deck pool (CLASS_DECKSETS); older drafts keep the focus-type check so their offers replay.
 */
function classCardTest(starter: StarterName | undefined, deckPool: boolean): (id: CardId) => boolean {
  if (!starter) return () => false;
  const packs: readonly FeaturedDecksetId[] = CLASS_DECKSETS[starter];
  return deckPool ? id => packs.includes(decksetOwnerOf(id)!) : id => ENDLESS_CLASS_TYPES[starter].includes(getCard(id).type);
}

/** Patch only when the ordinary mixed roll has no class card in its class slots. */
function guaranteeClassOffer(seed: number, offers: CardId[], pool: CardId[], isClassCard: (id: CardId) => boolean, starter?: StarterName): CardId[] {
  if (!starter || !offers.length || !pool.length || offers.slice(0, OFFER_COUNT).some(isClassCard)) return offers;
  const [match] = weightedDraftCards(hashSeed(seed + ':class-guarantee'), pool, 1, starter);
  if (!match) return offers;
  const slot = Math.min(OFFER_COUNT, offers.length) - 1;
  const bonusSlot = offers.indexOf(match);
  const displaced = offers[slot]!;
  const next = [...offers];
  next[slot] = match;
  if (bonusSlot > slot) next[bonusSlot] = displaced;
  return next;
}

/** Each offer is distinct; lower-priority card types remain possible. */
function weightedDraftCards(seed: number, available: CardId[], offerCount: number, starter?: StarterName): CardId[] {
  if (!starter) return pickDistinct(seed, available, offerCount)[0];
  const [main, secondary] = ENDLESS_CLASS_TYPES[starter];
  let weighted = available.map(id => {
    const type = getCard(id).type;
    return { item: id, weight: type === main ? 3 : type === secondary ? 1.5 : 1 };
  });
  let current = seed;
  return Array.from({ length: Math.min(weighted.length, offerCount) }, () => {
    const [id, next] = pickWeighted(current, weighted);
    current = next;
    weighted = weighted.filter(entry => entry.item !== id);
    return id;
  });
}

/** A refresh never changes prior picks or spends a token on an identical offer. */
export function refreshEndlessDraft(day: string, draft: EndlessDraft): EndlessDraft {
  const used = draft.refreshesUsed ?? 0;
  if (used >= endlessDraftRefreshes(draft) || draft.cards.length === 0 ||
      draft.cards.length >= endlessDraftSize(draft) || pendingDraftPandora(draft) || pendingDraftPower(draft)) return draft;
  const next = { ...draft, refreshesUsed: used + 1, roundRefresh: (draft.roundRefresh ?? 0) + 1,
    ...(draft.starter && { classOfferGuarantee: true as const }) };
  const before = endlessDraftOffers(day, draft).flatMap(offer => offer.cards);
  const after = endlessDraftOffers(day, next).flatMap(offer => offer.cards);
  return after.some(id => !before.includes(id)) ? next : draft;
}
