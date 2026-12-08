// ===================================================================
// RANKED DAILY RULES (ENGINE SIDE)
// The few facts the run engine reads about a ranked Daily Run. Kept free
// of run imports so run.ts can use them without an import cycle; the draft and
// run setup live in rankedDaily.ts.
// ===================================================================

import { isCardId, type CardId } from './cards.ts';
import { starterDeckSize } from './starters.ts';

// --- TYPES ---
/** Marks a ranked Daily run: the deck it must start with (basic set + drafted picks). */
export type RankedDaily = { deck: readonly CardId[] };

// --- CONSTANTS ---
/** Drafted picks on top of the 10-card basic set. */
export const RANKED_DAILY_DRAFT_ROUNDS = 10;
/** Battle XP multiplier in a ranked Daily run (Sam, 2026-12-08: "XP is Doubled"). */
export const RANKED_DAILY_XP_MULTIPLIER = 2;
/**
 * Reward seed shared by every ranked Daily run on a post. WHY: rewardSeedKey
 * appends the run id so Story runs differ; a ranked run must give every
 * player the same rolls, so all of them use this one key instead.
 */
export const RANKED_DAILY_SEED_KEY = 'ranked-daily';

// --- RULES ---
/** Battle XP after the ranked Daily bonus (unchanged for other runs). */
export const rankedDailyXp = (run: { rankedDaily?: RankedDaily | undefined }, xp: number): number =>
  run.rankedDaily ? xp * RANKED_DAILY_XP_MULTIPLIER : xp;

/** True when the starter deck action matches the drafted deck exactly. */
export const isRankedDailyDeck = (rankedDaily: RankedDaily, cards: readonly CardId[]): boolean =>
  cards.length === rankedDaily.deck.length && cards.every((id, index) => id === rankedDaily.deck[index]);

/** A logged starter deck of ranked Daily size (the reducer checks the exact cards). */
export const isRankedDailyDeckShape = (cards: unknown): cards is CardId[] =>
  Array.isArray(cards) && cards.length === starterDeckSize(true) + RANKED_DAILY_DRAFT_ROUNDS && cards.every(isCardId);
