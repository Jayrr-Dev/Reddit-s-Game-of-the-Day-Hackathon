// ===================================================================
// RANKED DAILY RUN
// One ranked Story run per day that places you on the leaderboard
// (Sam, 2026-12-08). Everyone drafts from the same thematic offers and
// plays the same seed, from level 1, with only what the run finds.
// This file is the one source of truth for the rules text, the draft
// and how the run is set up; the engine reads rankedDailyRules.ts.
// ===================================================================

import { hasGuardExpansionForDaily, isGuardExpansionCard } from './guardExpansionAvailability.ts';
import { ALL_CARD_IDS, getCard, isCardInPlay, type CardId } from './cards.ts';
import { CORE_DECKSET_IDS, ELEMENTAL_DECKSET_IDS, GENERALIZED_DECKSET_IDS, decksetOwnerOf, isFeaturedDeckset, type FeaturedDecksetId } from './decksetCatalog.ts';
import { isActiveCard } from './cardAvailability.ts';
import { hashSeed, pickDistinct, shuffle, type RngState } from './rng.ts';
import { createRun, equipStartingGear, optionsFor, type RunState } from './run.ts';
import { implementedEquipment } from './equipmentCatalog.ts';
import { rankedDailyBoonOffers, type RankedDailyBoonKind } from './rankedDailyBoons.ts';
import { CAMPAIGN_LENGTH } from './conquestAreas.ts';
import type { RingProgress } from './character.ts';
import type { CardRarity } from './types.ts';
import { isStarterName, starterNames, type StarterName } from './starters.ts';
import { isCarrySelection } from './carryCards.ts';
import { isUniqueCard } from './unique.ts';
import type { RunProfile } from '../types/api.ts';
import { hasRankedDailyGrowthBonus, runStartStop, RANKED_DAILY_DRAFT_ROUNDS, RANKED_DAILY_SEED_KEY, isRankedDailyDeckShape, type RankedDaily } from './rankedDailyRules.ts';

export * from './rankedDailyRules.ts';
export * from './rankedDailyBoons.ts';

// --- DRAFT CONFIGURATION ---
/** Deckset cards per offer (plus 2 Generalized cards). */
export const RANKED_DAILY_THEME_CARDS = 3;
/** Every fifth pick offers Rare or better, like the Endless draft. */
const RARE_ROUND_INTERVAL = 5;
/** Decksets that are not a theme: the shared packs feed the general card instead. */
const GENERAL_DECKSETS: readonly FeaturedDecksetId[] = [...GENERALIZED_DECKSET_IDS, 'imbueSet', 'otherSet'];
const THEME_DECKSETS: readonly FeaturedDecksetId[] = [...CORE_DECKSET_IDS, ...ELEMENTAL_DECKSET_IDS]
  .filter(id => !GENERAL_DECKSETS.includes(id));

// --- RULES TEXT ---
/** One-line summary shown above the rules list. */
export const RANKED_DAILY_LEAD = 'A new challenge every day.';

/** Player-facing rules, shown in the rules dialog on the draft screen. */
export const rankedDailyRulesFor = (day: string): readonly string[] => [
  'Only your **first run** ranks.',
  'Same seed for everyone.',
  hasRankedDailyGrowthBonus(day) ? 'Level 1\nTriple XP\nDouble SP' : 'Level 1. Double XP.',
  `Pick 1 to ${RANKED_DAILY_DECKSET_MAX} decksets, draft 10 cards.`,
  'Pick 5: Curse or Blessing, plus gear.',
  'One city, gates to Region Boss.',
];

// --- DECKSET TITLES ---
/** Daily Run archetype names for some decksets (Sam's list, 2026-12-08); the rest keep their deckset name. */
export const RANKED_DAILY_DECKSET_TITLES: Readonly<Partial<Record<FeaturedDecksetId, string>>> = {
  meleeSet: 'Blademaster', lightningSet: 'Stormcaller', fireSet: 'Pyromancer', healingSet: 'Priest',
  bluntSet: 'Warlord', magicSet: 'Archmage', cursedSet: 'Hexweaver',
};

// --- DAILY CLASS ---
/** The day's class, the same for every player (Sam removed the class tabs, 2026-12-08). */
export const rankedDailyClass = (dailyKey: string): StarterName =>
  starterNames[hashSeed(dailyKey + ':ranked-daily-class') % starterNames.length] ?? 'Warrior';

// --- TYPES ---
/** One draft round: 3 cards from the chosen decksets, plus 2 Generalized cards. */
export type RankedDailyOffer = { decksets: readonly FeaturedDecksetId[]; theme: readonly CardId[]; general: readonly CardId[]; guardExpansion?: true };
/** The slots refreshed, in order (one shared pool), and the slots the player kept. */
export type RankedDailyDecksetChoice = { refreshOrder: readonly number[]; chosen: readonly number[] };

// --- DECKSET OFFER ---
/** Deckset slots on the first screen (Sam, 2026-12-08). */
export const RANKED_DAILY_DECKSET_SLOTS = 3;
/** How many of the offered decksets can feed the same draft. */
export const RANKED_DAILY_DECKSET_MAX = 2;
/** Refreshes for the whole deckset screen, shared by all slots (Sam, 2026-12-08: "share the refresh count"). */
export const RANKED_DAILY_DECKSET_REFRESHES = 2;

/**
 * The day's deckset order. WHY one shuffled list: the first 3 fill the slots
 * and every refresh, on any slot, takes the next unseen entry, so slots never
 * share a deckset and a refresh never brings back one already shown.
 */
const decksetQueue = (dailyKey: string): readonly FeaturedDecksetId[] =>
  shuffle(hashSeed(dailyKey + ':ranked-daily-decksets'), THEME_DECKSETS)[0];

/** True when a refresh order is valid: real slots, within the shared pool. */
const isRefreshOrder = (order: readonly number[]): boolean => order.length <= RANKED_DAILY_DECKSET_REFRESHES
  && order.every(slot => Number.isSafeInteger(slot) && slot >= 0 && slot < RANKED_DAILY_DECKSET_SLOTS);

/** The deckset in each slot after the refreshes, replayed in order; undefined for a bad order. */
export function rankedDailyDecksetSlots(dailyKey: string, refreshOrder: readonly number[]): FeaturedDecksetId[] | undefined {
  if (!isRefreshOrder(refreshOrder)) return undefined;
  const queue = decksetQueue(dailyKey);
  return refreshOrder.reduce<FeaturedDecksetId[]>((slots, refreshed, index) =>
    slots.map((id, slot) => slot === refreshed ? queue[RANKED_DAILY_DECKSET_SLOTS + index]! : id), queue.slice(0, RANKED_DAILY_DECKSET_SLOTS));
}

/** The decksets a choice keeps, in slot order; undefined when the choice is not valid. */
export function rankedDailyChosenDecksets(dailyKey: string, choice: RankedDailyDecksetChoice): FeaturedDecksetId[] | undefined {
  const { refreshOrder, chosen } = choice;
  const slots = rankedDailyDecksetSlots(dailyKey, refreshOrder);
  if (!slots || chosen.length < 1 || chosen.length > RANKED_DAILY_DECKSET_MAX || new Set(chosen).size !== chosen.length) return undefined;
  const decksets = [...chosen].sort((a, b) => a - b).map(slot => slots[slot]);
  return decksets.every(id => id !== undefined) ? decksets.flatMap(id => id ? [id] : []) : undefined;
}

// --- POOLS ---
/** Player cards that can be drafted (no unit or training cards). */
function isDraftable(id: CardId): boolean {
  const card = getCard(id);
  // WHY preview-era cards stay in: they are most of each deckset; leaving them out shrank
  // the draft to ~5 cards per deckset and the same cards came round after round (Sam, 2026-12-08).
  return isCardInPlay(id) && isActiveCard(id) && !card.trainingOnly && card.pool !== 'unit';
}

/** Rare rounds want Rare or better; other rounds Common to Uncommon. */
function fitsRound(id: CardId, rare: boolean): boolean {
  const { rarity } = getCard(id);
  return rare ? rarity === 'rare' || rarity === 'epic' || rarity === 'legendary' : rarity === 'common' || rarity === 'uncommon';
}

const DRAFTABLE: readonly CardId[] = ALL_CARD_IDS.filter(isDraftable);
/** Basic cards and the shared packs (Guard, Movement, Healing, Imbue, Utility) feed the general card. */
const GENERAL_POOL: readonly CardId[] = DRAFTABLE.filter(id => getCard(id).rarity === 'basic' || GENERAL_DECKSETS.includes(decksetOwnerOf(id)!));
/** Cards in the given decksets, in catalog order so the seed picks the same cards everywhere. */
const decksetCards = (ids: readonly FeaturedDecksetId[]) => DRAFTABLE.filter(id => ids.includes(decksetOwnerOf(id)!));


// --- FILLER ---
/** Card rarities low to high; filler may come from one step above (Sam, 2026-12-08). */
const RARITY_LADDER: readonly CardRarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary'];
const rarityAbove = (rarity: CardRarity): CardRarity | undefined => RARITY_LADDER[RARITY_LADDER.indexOf(rarity) + 1];
const hasRarity = (rarity: CardRarity | undefined) => (id: CardId) => getCard(id).rarity === rarity;

/**
 * Fills `count` slots from pools tried in order, each pool shuffled by the seed.
 * WHY tiers: the deckset comes first, then the filler Sam allowed (one rarity
 * above, then the shared packs like Movement), and a repeat only as a last resort.
 */
function pickFromTiers(state: RngState, tiers: readonly (readonly CardId[])[], count: number): [CardId[], RngState] {
  return tiers.reduce<[CardId[], RngState]>(([picked, rng], tier) => {
    const [more, next] = pickDistinct(rng, tier.filter(id => !picked.includes(id)), count - picked.length);
    return [[...picked, ...more], next];
  }, [[], state]);
}

// --- DRAFT ---


/** Generalized cards per round, after the deckset cards (Sam, 2026-12-08: pick from 5, "2 are from the generalized deckset"). */
const GENERALIZED_CARDS_PER_ROUND = 2;
/** Cards of the Generalized Decksets (Guard, Movement, Healing), as Training lists them. */
const GENERALIZED_POOL: readonly CardId[] = DRAFTABLE.filter(id => (GENERALIZED_DECKSET_IDS as readonly FeaturedDecksetId[]).includes(decksetOwnerOf(id)!));

/**
 * One round's 5 cards: 3 from the kept decksets ("base the draft on the
 * deckset"), then 2 from the Generalized Decksets. Every fitting card has the
 * same odds each round, seen or not, so repeats happen only by chance. A short
 * deckset pool fills one rarity above, then from the shared packs. Unique cards
 * never come back. Stored as theme = the 3 first cards, general = the last 2,
 * so the slot numbers of saved picks stay the same.
 */
function roundOffer(decksets: readonly FeaturedDecksetId[], seedKey: string, round: number, shownBefore: readonly CardId[]): RankedDailyOffer {
  const guardExpansion = hasGuardExpansionForDaily(seedKey);
  const open = (id: CardId) => (guardExpansion || !isGuardExpansionCard(id)) && !(isUniqueCard(id) && shownBefore.includes(id));
  const seed = hashSeed(seedKey + ':ranked-daily:v4:' + decksets.join('+') + ':' + round);
  const rare = (round + 1) % RARE_ROUND_INTERVAL === 0;
  const fits = (id: CardId) => fitsRound(id, rare);
  // Common/Uncommon rounds step up to Rare; Rare rounds already reach Legendary.
  const stepUp = (id: CardId) => !rare && getCard(id).rarity === 'rare';
  const themed = decksetCards(decksets).filter(open);
  const shared = GENERAL_POOL.filter(open);
  const generalized = GENERALIZED_POOL.filter(open);
  const [theme, next] = pickFromTiers(hashSeed(seed + ':deckset'), [
    themed.filter(fits), themed.filter(stepUp), shared.filter(fits), [...themed, ...shared],
  ], RANKED_DAILY_THEME_CARDS);
  const unused = (pool: readonly CardId[]) => pool.filter(id => !theme.includes(id));
  const [general] = pickFromTiers(next, [unused(generalized.filter(fits)), unused(generalized), unused(shared)], GENERALIZED_CARDS_PER_ROUND);
  return { decksets, theme, general, ...(guardExpansion && { guardExpansion: true }) };
}

const draftCache = new Map<string, readonly RankedDailyOffer[]>();

/**
 * The whole draft for the chosen decksets. It depends only on the day and
 * the decksets, never on the class or picks, so players who keep the same
 * decksets see the same offers. Unique cards are never offered twice.
 */
export function rankedDailyDraft(dailyKey: string, decksets: readonly FeaturedDecksetId[]): readonly RankedDailyOffer[] {
  const key = dailyKey + '|' + decksets.join('+');
  const cached = draftCache.get(key);
  if (cached) return cached;
  const offers: RankedDailyOffer[] = [];
  for (let round = 0; round < RANKED_DAILY_DRAFT_ROUNDS; round++) {
    // Every card shown so far: Unique ones never return, the rest only when the pool runs dry.
    const shownBefore = offers.flatMap(offer => rankedDailyChoices(offer));
    offers.push(roundOffer(decksets, dailyKey, round, shownBefore));
  }
  draftCache.set(key, offers);
  return offers;
}

/** The offer for one round of the draft. */
export const rankedDailyOffers = (dailyKey: string, decksets: readonly FeaturedDecksetId[], round: number): RankedDailyOffer =>
  rankedDailyDraft(dailyKey, decksets)[round]!;

/** Shared-pack cards that may fill a capped slot; Unique cards stay out so a fill never breaks the one-copy rule. */
const SHARED_FILL: readonly CardId[] = GENERAL_POOL.filter(id => !isUniqueCard(id));

/**
 * The round's 5 cards. A card already at the copy cap is swapped for a seeded
 * filler: a deckset card one rarity above it, else a shared-pack card (Movement,
 * Guard, Utility...) of its rarity, else any shared-pack card (Sam, 2026-12-08).
 * WHY seed by the offer and slot: the server rebuilds the same choices from the same picks.
 */
export function rankedDailyChoices(offer: RankedDailyOffer, drafted: readonly CardId[] = []): CardId[] {
  const base = [...offer.theme, ...offer.general];
  return base.reduce<CardId[]>((shown, id, slot) => {
    if (!isAtCopyCap(id, drafted)) return [...shown, id];
    const usable = (card: CardId) => (offer.guardExpansion || !isGuardExpansionCard(card)) && !isAtCopyCap(card, drafted) && !base.includes(card) && !shown.includes(card) && !isUniqueCard(card);
    const { rarity } = getCard(id);
    const tiers = [
      decksetCards(offer.decksets).filter(hasRarity(rarityAbove(rarity))),
      SHARED_FILL.filter(hasRarity(rarity)),
      SHARED_FILL,
    ].map(tier => tier.filter(usable));
    const [[fill]] = pickFromTiers(hashSeed('ranked-daily-fill:' + base.join(',') + ':' + slot), tiers, 1);
    return [...shown, fill ?? id];
  }, []);
}

/** The picked card of each round (no basic set since 2026-12-08), or undefined when a pick is not on offer. */
/** The cards picked so far, round by round (each round's choices depend on the picks before it); undefined on a bad pick. */
export function rankedDailyDrafted(dailyKey: string, decksets: readonly FeaturedDecksetId[], picks: readonly number[]): CardId[] | undefined {
  const drafted: CardId[] = [];
  for (const [round, pick] of picks.entries()) {
    const id = rankedDailyChoices(rankedDailyOffers(dailyKey, decksets, round), drafted)[pick];
    if (id === undefined || isAtCopyCap(id, drafted)) return undefined;
    drafted.push(id);
  }
  return drafted;
}

// --- COPY CAP ---
/** At most this many copies of one card in a Daily deck (Sam, 2026-12-08). */
export const RANKED_DAILY_MAX_COPIES = 2;
/** True when the deck already holds the most copies of this card it may have; such offers are hidden. */
export const isAtCopyCap = (id: CardId, drafted: readonly CardId[]): boolean =>
  drafted.filter(card => card === id).length >= RANKED_DAILY_MAX_COPIES;

export function rankedDailyDeck(dailyKey: string, decksets: readonly FeaturedDecksetId[], _starter: StarterName, picks: readonly number[], _conquestVersion: number): CardId[] | undefined {
  if (picks.length !== RANKED_DAILY_DRAFT_ROUNDS) return undefined;
  const drafted = rankedDailyDrafted(dailyKey, decksets, picks);
  if (!drafted) return undefined;
  // No basic cards (Sam, 2026-12-08): the deck is only the 10 drafted picks.
  return drafted.flatMap(id => id ? [id] : []);
}

// --- EQUIPMENT OFFER ---
/** Amulets shown (keep 1) and rings shown (keep 2) after the boon (Sam, 2026-12-08). */
export const RANKED_DAILY_AMULET_CHOICES = 3;
export const RANKED_DAILY_RING_CHOICES = 5;
export const RANKED_DAILY_RINGS_KEPT = 2;
/** WHY Common to Rare: a level 1 run with Epic or Legendary gear would outclass Region 1. */
const STARTING_GEAR_RARITIES: readonly string[] = ['Common', 'Uncommon', 'Rare'];

/** Lootable gear of one slot and a starting rarity, in catalog order. */
const gearPool = (slot: 'amulet' | 'ring'): readonly string[] =>
  implementedEquipment.filter(item => item.slot === slot && STARTING_GEAR_RARITIES.includes(item.rarity)).map(item => item.id);

/** The day's 3 amulets and 5 rings: the same for every player on a post. */
export function rankedDailyGearOffer(dailyKey: string): { amulets: readonly string[]; rings: readonly string[] } {
  const [amulets] = pickDistinct(hashSeed(dailyKey + ':ranked-daily-amulets'), gearPool('amulet'), RANKED_DAILY_AMULET_CHOICES);
  const [rings] = pickDistinct(hashSeed(dailyKey + ':ranked-daily-rings'), gearPool('ring'), RANKED_DAILY_RING_CHOICES);
  return { amulets, rings };
}

/** The picked amulet then rings, or undefined when a pick is not on offer. */
export function rankedDailyGear(dailyKey: string, amulet: number, rings: readonly number[]): string[] | undefined {
  const offer = rankedDailyGearOffer(dailyKey);
  const pickedAmulet = offer.amulets[amulet];
  const pickedRings = rings.map(index => offer.rings[index]);
  if (!pickedAmulet || rings.length !== RANKED_DAILY_RINGS_KEPT || new Set(rings).size !== rings.length) return undefined;
  return pickedRings.every(id => id !== undefined) ? [pickedAmulet, ...pickedRings.flatMap(id => id ? [id] : [])] : undefined;
}

// --- BOON ---
/** What the player took after the 5th pick: a side and the index of its offer. */
export type RankedDailyBoonPick = { kind: RankedDailyBoonKind; pick: number };

/** The taken boon's id, or undefined when the pick is not on offer. */
export const rankedDailyBoonId = (dailyKey: string, boon: RankedDailyBoonPick): string | undefined =>
  rankedDailyBoonOffers(dailyKey, boon.kind)[boon.pick]?.id;

// --- RUN SETUP ---
/** Profile fields a ranked run reads (the rest of the profile is ignored on purpose). */
export type RankedDailyProfile = Pick<RunProfile, 'id' | 'wins' | 'conquestVersion' | 'carriedCards' | 'storyStarter'> & { rankedDaily: RankedDaily };

/**
 * A fresh run for a ranked Daily profile: level 1 (no wins or bonus XP), no
 * shop rings, Tomes or capacity upgrades, carried cards kept, the shared
 * reward seed, and the drafted deck pinned so only it can be chosen.
 */
export function rankedDailyRun(dailyKey: string, profile: RankedDailyProfile, ringProgress?: RingProgress, attempt = 0, localMaps = false): RunState {
  const run = createRun(dailyKey, ringProgress, attempt, 0, [], undefined, 1, profile.carriedCards, false, profile.conquestVersion,
    0, false, 0, [], localMaps, true, RANKED_DAILY_SEED_KEY, 0);
  const { region, city, boon, gear } = profile.rankedDaily;
  const daily: RankedDaily = { deck: [...profile.rankedDaily.deck], ...(region !== undefined && { region }), ...(city && { city }),
    ...(boon && { boon }), ...(gear && { gear: [...gear] }) };
  const character = { ...run.character };
  if (hasRankedDailyGrowthBonus(dailyKey)) character.doubleSkillPoints = true;
  else delete character.fivePointCapstones; // Keep the previous challenge's prices through its replay.
  const ranked = equipStartingGear({ ...run, character, rankedDaily: daily }, gear ?? []);
  if (region === undefined) return ranked;
  // ONE REGION / CITY: begin at the region's first stop, or straight at its capital.
  const stop = runStartStop(ranked);
  return { ...ranked, stop, phase: { kind: 'route', options: optionsFor({ ...ranked, stop }, stop) } };
}

/** The day's one region (0-based), the same for every player on a post. */
export const rankedDailyRegion = (dailyKey: string): number =>
  hashSeed('ranked-daily-region:' + dailyKey) % CAMPAIGN_LENGTH;

/** True for a saved region index inside the campaign. */
const isCampaignRegion = (value: unknown): value is number =>
  Number.isSafeInteger(value) && typeof value === 'number' && value >= 0 && value < CAMPAIGN_LENGTH;

/** Reads a saved ranked Daily marker (from a baseline or a browser save). */
export function readRankedDaily(value: unknown): RankedDaily | undefined {
  if (!value || typeof value !== 'object' || !('deck' in value) || !isRankedDailyDeckShape(value.deck)) return undefined;
  const region = 'region' in value ? value.region : undefined;
  const city = 'city' in value && value.city === true;
  const boon = 'boon' in value && typeof value.boon === 'string' ? value.boon : undefined;
  const gear = 'gear' in value && isStringList(value.gear) ? value.gear : undefined;
  const decksets = 'decksets' in value && isStringList(value.decksets) ? value.decksets.filter(isFeaturedDeckset) : undefined;
  return { deck: value.deck, ...(isCampaignRegion(region) && { region }), ...(city && { city: true as const }),
    ...(boon && { boon }), ...(gear && { gear }), ...(decksets?.length && { decksets }) };
}

// --- START REQUEST ---
/** What the client sends: class, decksets, picks, boon, gear and packed card receipts. */
export type RankedDailyStart = {
  starter: StarterName; decksets: RankedDailyDecksetChoice; picks: number[]; boon: RankedDailyBoonPick;
  amulet: number; rings: number[]; bringCards: string[];
};

/** True for an array of safe integers. */
const isIntList = (value: unknown): value is number[] => Array.isArray(value) && value.every(item => Number.isSafeInteger(item));
/** True for an array of strings. */
const isStringList = (value: unknown): value is string[] => Array.isArray(value) && value.every(item => typeof item === 'string');

/** Reads the deckset choice part of a start request. */
function readDecksetChoice(value: unknown): RankedDailyDecksetChoice | undefined {
  if (!value || typeof value !== 'object' || !('refreshOrder' in value) || !('chosen' in value)) return undefined;
  return isIntList(value.refreshOrder) && isIntList(value.chosen) ? { refreshOrder: value.refreshOrder, chosen: value.chosen } : undefined;
}

/** Reads the boon part of a start request. */
function readBoonPick(value: unknown): RankedDailyBoonPick | undefined {
  if (!value || typeof value !== 'object' || !('kind' in value) || !('pick' in value)) return undefined;
  const { kind, pick } = value;
  return (kind === 'curse' || kind === 'blessing') && typeof pick === 'number' && Number.isSafeInteger(pick) ? { kind, pick } : undefined;
}

/** Reads the start request body; undefined when any field is malformed. */
export function readRankedDailyStart(body: unknown): RankedDailyStart | undefined {
  if (!body || typeof body !== 'object') return undefined;
  const starter = 'starter' in body ? body.starter : undefined;
  const picks = 'picks' in body ? body.picks : undefined;
  const rings = 'rings' in body ? body.rings : undefined;
  const amulet = 'amulet' in body ? body.amulet : undefined;
  const bringCards = 'bringCards' in body ? body.bringCards ?? [] : [];
  const decksets = readDecksetChoice('decksets' in body ? body.decksets : undefined);
  const boon = readBoonPick('boon' in body ? body.boon : undefined);
  if (!isStarterName(starter) || !isCarrySelection(bringCards) || !decksets || !boon) return undefined;
  if (!isIntList(picks) || picks.length !== RANKED_DAILY_DRAFT_ROUNDS || !isIntList(rings) || typeof amulet !== 'number' || !Number.isSafeInteger(amulet)) return undefined;
  return { starter, decksets, picks, boon, amulet, rings, bringCards };
}

/** Everything a start request sets up, checked against the day's offers; undefined when any pick is off offer. */
export function rankedDailySetup(dailyKey: string, input: RankedDailyStart, conquestVersion: number): { deck: CardId[]; boon: string; gear: string[]; decksets: FeaturedDecksetId[] } | undefined {
  const decksets = rankedDailyChosenDecksets(dailyKey, input.decksets);
  const deck = decksets && rankedDailyDeck(dailyKey, decksets, input.starter, input.picks, conquestVersion);
  const boon = rankedDailyBoonId(dailyKey, input.boon);
  const gear = rankedDailyGear(dailyKey, input.amulet, input.rings);
  return deck && boon && gear ? { deck, boon, gear, decksets: decksets! } : undefined;
}
