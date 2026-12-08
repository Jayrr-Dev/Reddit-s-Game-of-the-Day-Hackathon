// ===================================================================
// RANKED DAILY RULES (ENGINE SIDE)
// The few facts the run engine reads about a ranked Daily Run. Kept free
// of run imports so run.ts can use them without an import cycle; the draft and
// run setup live in rankedDaily.ts.
// ===================================================================

import { ALL_CARD_IDS, isCardId, type CardId } from './cards.ts';
import { decksetOwnerOf, type FeaturedDecksetId } from './decksetCatalog.ts';
import { starterDeckSize } from './starters.ts';
import { isLastRegion } from './conquestAreas.ts';
import { regionIndexOf } from './kingdom.ts';
import { STOPS_PER_REGION } from './rules.ts';
import { STEADY_GROWTH } from '../constants/tierGrowth.ts';
import type { HeroTier } from './types.ts';
import { isDailyKey } from '../utils/dailyKey.ts';

// --- TYPES ---
/** Marks a ranked Daily run: the deck it must start with (basic set + drafted picks). */
export type RankedDaily = {
  deck: readonly CardId[];
  /**
   * The one region this Daily plays (0-based; Sam, 2026-12-08). Absent on
   * runs started before the one-region Daily, which keep the full campaign.
   */
  region?: number;
  /** One expanded city at the region's capital instead of the whole region (Sam, 2026-12-08). */
  city?: true;
  /** Curse or Blessing taken after the 5th pick (rankedDailyBoons.ts; Sam, 2026-12-08). */
  boon?: string;
  /** Amulet then rings picked before the run (equipped at the start). */
  gear?: readonly string[];
  /** Decksets kept in the opening; card rewards roll only from these (Sam, 2026-12-08). */
  decksets?: readonly FeaturedDecksetId[];
};

// --- CONSTANTS ---
/** Drafted picks on top of the 10-card basic set. */
export const RANKED_DAILY_DRAFT_ROUNDS = 10;
/** Change at the UTC challenge boundary so an existing leaderboard keeps one ruleset. */
export const RANKED_DAILY_GROWTH_START = '2026-12-09';
export const hasRankedDailyGrowthBonus = (day: string | undefined): boolean =>
  isDailyKey(day) && day >= RANKED_DAILY_GROWTH_START;
/**
 * Reward seed shared by every ranked Daily run on a post. WHY: rewardSeedKey
 * appends the run id so Story runs differ; a ranked run must give every
 * player the same rolls, so all of them use this one key instead.
 */
export const RANKED_DAILY_SEED_KEY = 'ranked-daily';

// --- RULES ---
/** Battle XP after the ranked Daily bonus (unchanged for other runs). */
export const rankedDailyXp = (run: { rankedDaily?: RankedDaily | undefined; dailyKey?: string | undefined }, xp: number): number =>
  run.rankedDaily ? xp * (hasRankedDailyGrowthBonus(run.dailyKey) ? 3 : 2) : xp;

/** True when the starter deck action matches the drafted deck exactly. */
export const isRankedDailyDeck = (rankedDaily: RankedDaily, cards: readonly CardId[]): boolean =>
  cards.length === rankedDaily.deck.length && cards.every((id, index) => id === rankedDaily.deck[index]);

/** A logged starter deck of ranked Daily size (the reducer checks the exact cards). */
// Drafted picks only since Sam dropped the basic cards (2026-12-08); older runs carried starter + picks.
export const isRankedDailyDeckShape = (cards: unknown): cards is CardId[] =>
  Array.isArray(cards) && (cards.length === RANKED_DAILY_DRAFT_ROUNDS || cards.length === starterDeckSize(true) + RANKED_DAILY_DRAFT_ROUNDS) && cards.every(isCardId);

// --- ONE REGION ---
/**
 * Region Boss and City Hero per-act power growth from Act 2 on (the locked
 * Slay the Spire boss rates, cut 20%; docs/BALANCING.md).
 */
const BOSS_GROWTH = [1.72, 2.04, 1.87, 1.87, 1.87, 1.87, 1.87, 1.87] as const;

/** Power of a tier in a region over its Act 1 power on the locked curve. */
const regionPowerRatio = (region: number, tier: HeroTier): number =>
  tier === 'boss' ? BOSS_GROWTH.slice(0, region).reduce((ratio, growth) => ratio * growth, 1) : STEADY_GROWTH ** region;

/** True when a one-region Daily is in its region (old ranked runs report false). */
export const isOneRegionDaily = (run: { rankedDaily?: RankedDaily | undefined }): boolean =>
  run.rankedDaily?.region !== undefined;

/** The stop a run begins at: its region's first stop in a one-region Daily, else stop 1. */
export const runStartStop = (run: { rankedDaily?: RankedDaily | undefined }): number =>
  (run.rankedDaily?.region ?? 0) * STOPS_PER_REGION + (run.rankedDaily?.city ? STOPS_PER_REGION : 1);

/**
 * The map palette region of a ranked Daily: its one area's region, fixed for the
 * whole run. WHY separate from the Campaign rule (region of the current stop):
 * the Daily is one area, so its map colour must never depend on which stop or
 * screen the run is on (Sam, 2026-12-08). Undefined outside a one-region Daily.
 */
export const dailyMapRegion = (run: { rankedDaily?: RankedDaily | undefined }): number | undefined =>
  run.rankedDaily?.region;

/** True for a Daily that is one expanded city (capital stop only). */
export const isDailyCity = (run: { rankedDaily?: RankedDaily | undefined }): boolean => run.rankedDaily?.city === true;

/** True while the run stands at its first stop (where the deck and gift are chosen). */
export const isAtRunStart = (run: { stop: number; rankedDaily?: RankedDaily | undefined }): boolean =>
  run.stop === runStartStop(run);

/** True in the run's last region: the day's region in a one-region Daily, else the campaign's last. */
export const isFinalRegion = (run: { stop: number; rankedDaily?: RankedDaily | undefined }): boolean =>
  isOneRegionDaily(run) ? regionIndexOf(run.stop) === run.rankedDaily?.region : isLastRegion(run.stop);

/**
 * Shrinks one enemy from its region's power to Region 1 power. WHY: a level 1
 * hero with a 20-card deck plays any region, so the region keeps its map,
 * roster and bosses but not their growth. Power grows with HP x damage, so
 * each takes the square root of the ratio (HP directly, damage through might,
 * the same lever Godly Blessing uses).
 */
export function shrinkToRegionOne<T extends { maxHp: number; hp: number; might: number }>(unit: T, region: number, tier: HeroTier): T {
  if (region <= 0) return unit;
  const factor = 1 / Math.sqrt(regionPowerRatio(region, tier));
  return { ...unit, maxHp: Math.max(1, Math.round(unit.maxHp * factor)), hp: Math.max(1, Math.round(unit.hp * factor)), might: unit.might * factor };
}

// --- CARD REWARDS ---
const rewardExclusionCache = new Map<string, readonly CardId[]>();

/**
 * Cards a ranked Daily may NOT offer as rewards: everything outside its kept
 * decksets (Sam, 2026-12-08: "it should be based on the deckset", not the class). WHY an
 * exclusion list: every reward roll already honours exclusions, so one list
 * covers spoils, boss cards, rerolls and events. Empty for older runs.
 */
export function rankedDailyRewardExclusions(daily: RankedDaily | undefined): readonly CardId[] {
  if (!daily?.decksets?.length) return [];
  const key = daily.decksets.join('+');
  const cached = rewardExclusionCache.get(key);
  if (cached) return cached;
  const allowed: readonly FeaturedDecksetId[] = daily.decksets;
  const excluded = ALL_CARD_IDS.filter(id => { const owner = decksetOwnerOf(id); return !owner || !allowed.includes(owner as FeaturedDecksetId); });
  rewardExclusionCache.set(key, excluded);
  return excluded;
}
