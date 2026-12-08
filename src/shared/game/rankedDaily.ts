// ===================================================================
// RANKED DAILY RUN
// One ranked Story run per day that places you on the leaderboard
// (Sam, 2026-12-08). Everyone drafts from the same thematic offers and
// plays the same seed, from level 1, with only what the run finds.
// This file is the one source of truth for the rules text, the draft
// and how the run is set up; the engine reads rankedDailyRules.ts.
// ===================================================================

import { ALL_CARD_IDS, STORY_PREVIEW_DECKSET_CARD_IDS, getCard, isCardInPlay, type CardId } from './cards.ts';
import { CORE_DECKSET_IDS, ELEMENTAL_DECKSET_IDS, GENERALIZED_DECKSET_IDS, decksetOwnerOf, type FeaturedDecksetId } from './decksetCatalog.ts';
import { isActiveCard } from './cardAvailability.ts';
import { hashSeed, nextInt, pickDistinct } from './rng.ts';
import { createRun, optionsFor, type RunState } from './run.ts';
import { CAMPAIGN_LENGTH } from './conquestAreas.ts';
import type { RingProgress } from './character.ts';
import { isStarterName, starterDeck, type StarterName } from './starters.ts';
import { isCarrySelection } from './carryCards.ts';
import { isUniqueCard } from './unique.ts';
import type { RunProfile } from '../types/api.ts';
import { runStartStop, RANKED_DAILY_DRAFT_ROUNDS, RANKED_DAILY_SEED_KEY, isRankedDailyDeckShape, type RankedDaily } from './rankedDailyRules.ts';

export * from './rankedDailyRules.ts';

// --- DRAFT CONFIGURATION ---
/** Themed cards per offer (plus one general card). */
export const RANKED_DAILY_THEME_CARDS = 3;
/** Every fifth pick offers Rare or better, like the Endless draft. */
const RARE_ROUND_INTERVAL = 5;
/** Decksets that are not a theme: the shared packs feed the general card instead. */
const GENERAL_DECKSETS: readonly FeaturedDecksetId[] = [...GENERALIZED_DECKSET_IDS, 'imbueSet', 'otherSet'];
const THEME_DECKSETS: readonly FeaturedDecksetId[] = [...CORE_DECKSET_IDS, ...ELEMENTAL_DECKSET_IDS]
  .filter(id => !GENERAL_DECKSETS.includes(id));

// --- RULES TEXT ---
/** One-line summary shown above the rules list. */
export const RANKED_DAILY_LEAD = 'A fresh challenge every day, the same for every player.';

/** Player-facing rules, shown in the rules dialog on the draft screen. */
export const RANKED_DAILY_RULES: readonly string[] = [
  'Only your first run of the day ranks on the leaderboard. Replays are practice.',
  'Everyone gets the same drafts and the same seed.',
  'Start at level 1 with only the equipment you find in the run.',
  'You can still bring back cards.',
  'Draft 10 cards on top of your 10-card basic set. XP is doubled.',
];

// --- TYPES ---
/** One draft round: 3 cards from 1 or 2 rolled decksets, plus 1 general card. */
export type RankedDailyOffer = { decksets: readonly FeaturedDecksetId[]; theme: readonly CardId[]; general: CardId };

// --- POOLS ---
/** Player cards that can be drafted (no unit, training or preview cards). */
function isDraftable(id: CardId): boolean {
  const card = getCard(id);
  return isCardInPlay(id) && isActiveCard(id) && !card.trainingOnly && !STORY_PREVIEW_DECKSET_CARD_IDS.includes(id) && card.pool !== 'unit';
}

/** Rare rounds want Rare or better; other rounds Common to Uncommon. */
function fitsRound(id: CardId, rare: boolean): boolean {
  const { rarity } = getCard(id);
  return rare ? rarity === 'rare' || rarity === 'epic' || rarity === 'legendary' : rarity === 'common' || rarity === 'uncommon';
}

const DRAFTABLE: readonly CardId[] = ALL_CARD_IDS.filter(isDraftable);
/** Basic cards and the shared packs (Guard, Movement, Healing, Imbue, Utility) feed the general card. */
const GENERAL_POOL: readonly CardId[] = DRAFTABLE.filter(id => getCard(id).rarity === 'basic' || GENERAL_DECKSETS.includes(decksetOwnerOf(id)!));
/** Cards in one deckset, in catalog order so the seed picks the same cards everywhere. */
const decksetCards = (ids: readonly FeaturedDecksetId[]) => DRAFTABLE.filter(id => ids.includes(decksetOwnerOf(id)!));

/** Prefer cards of the round's rarity; fall back to the whole pool when too few. */
function roundPool(pool: readonly CardId[], rare: boolean, need: number): readonly CardId[] {
  const fitting = pool.filter(id => fitsRound(id, rare));
  return fitting.length >= need ? fitting : pool;
}

// --- DRAFT ---
/** Rolls one or two theme decksets with enough cards for a full offer. */
function rollDecksets(seed: number): FeaturedDecksetId[] {
  const [two, next] = nextInt(seed, 2);
  const [picked] = pickDistinct(next, THEME_DECKSETS, two + 1);
  return decksetCards(picked).length >= RANKED_DAILY_THEME_CARDS ? picked : THEME_DECKSETS.slice(0, 2);
}

/** One round's offer, given the Unique cards earlier rounds already showed. */
function roundOffer(dailyKey: string, round: number, offeredUnique: readonly CardId[]): RankedDailyOffer {
  const open = (id: CardId) => !offeredUnique.includes(id);
  const seed = hashSeed(dailyKey + ':ranked-daily:v1:' + round);
  const rare = (round + 1) % RARE_ROUND_INTERVAL === 0;
  const decksets = rollDecksets(seed);
  const themePool = roundPool(decksetCards(decksets).filter(open), rare, RANKED_DAILY_THEME_CARDS);
  const [theme, next] = pickDistinct(hashSeed(seed + ':theme'), themePool, RANKED_DAILY_THEME_CARDS);
  const generalPool = roundPool(GENERAL_POOL.filter(id => open(id) && !theme.includes(id)), rare, 1);
  const [[general]] = pickDistinct(next, generalPool, 1);
  return { decksets, theme, general: general! };
}

const draftCache = new Map<string, readonly RankedDailyOffer[]>();

/**
 * The whole day's draft. It depends only on the day, never on the player's
 * class or picks, so every player sees the same offers. Unique cards are
 * never offered twice in one day's draft.
 */
export function rankedDailyDraft(dailyKey: string): readonly RankedDailyOffer[] {
  const cached = draftCache.get(dailyKey);
  if (cached) return cached;
  const offers: RankedDailyOffer[] = [];
  for (let round = 0; round < RANKED_DAILY_DRAFT_ROUNDS; round++) {
    const offeredUnique = offers.flatMap(rankedDailyChoices).filter(isUniqueCard);
    offers.push(roundOffer(dailyKey, round, offeredUnique));
  }
  draftCache.set(dailyKey, offers);
  return offers;
}

/** The offer for one round of the day's draft. */
export const rankedDailyOffers = (dailyKey: string, round: number): RankedDailyOffer => rankedDailyDraft(dailyKey)[round]!;

/** The four cards of a round in display order: theme first, general last. */
export function rankedDailyChoices(offer: RankedDailyOffer): CardId[] {
  return [...offer.theme, offer.general];
}

/** Basic set plus the picked card of each round, or undefined when a pick is not on offer. */
export function rankedDailyDeck(dailyKey: string, starter: StarterName, picks: readonly number[], conquestVersion: number): CardId[] | undefined {
  if (picks.length !== RANKED_DAILY_DRAFT_ROUNDS) return undefined;
  const drafted = picks.map((pick, round) => rankedDailyChoices(rankedDailyOffers(dailyKey, round))[pick]);
  if (drafted.some(id => id === undefined)) return undefined;
  return [...starterDeck(starter, true, true, conquestVersion), ...drafted.flatMap(id => id ? [id] : [])];
}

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
  const { region } = profile.rankedDaily;
  const { city } = profile.rankedDaily;
  const ranked: RunState = { ...run, rankedDaily: { deck: [...profile.rankedDaily.deck], ...(region !== undefined && { region }), ...(city && { city }) } };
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
  return { deck: value.deck, ...(isCampaignRegion(region) && { region }), ...(city && { city: true as const }) };
}

// --- START REQUEST ---
/** What the client sends: class, one pick index per round, and packed card receipts. */
export type RankedDailyStart = { starter: StarterName; picks: number[]; bringCards: string[] };

/** Reads the start request body; undefined when any field is malformed. */
export function readRankedDailyStart(body: unknown): RankedDailyStart | undefined {
  if (!body || typeof body !== 'object') return undefined;
  const starter = 'starter' in body ? body.starter : undefined;
  const picks = 'picks' in body ? body.picks : undefined;
  const bringCards = 'bringCards' in body ? body.bringCards ?? [] : [];
  if (!isStarterName(starter) || !isCarrySelection(bringCards)) return undefined;
  if (!Array.isArray(picks) || picks.length !== RANKED_DAILY_DRAFT_ROUNDS || !picks.every(pick => Number.isSafeInteger(pick))) return undefined;
  return { starter, picks: picks.filter((pick): pick is number => typeof pick === 'number'), bringCards };
}

