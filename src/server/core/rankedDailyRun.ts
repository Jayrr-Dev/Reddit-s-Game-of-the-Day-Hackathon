// ===================================================================
// RANKED DAILY RUN (SERVER)
// Starts a Daily Run (the day's first one ranks, replays are practice): checks the draft against the
// shared offers, claims the day's ranked attempt, and saves the baseline
// the finish replay reads. Rules live in shared/game/rankedDaily.ts.
// ===================================================================

import { randomUUID } from 'node:crypto';
import { redis } from '@devvit/web/server';
import { DAILY_DATA_TTL_DAYS } from '../../shared/constants/game';
import { PARRY_DECAY_CONQUEST_VERSION } from "../../shared/game/parryDecay";
import { LATEST_CONQUEST_VERSION } from '../../shared/game/conquestAreas';
import { rankedDailyRegion, rankedDailySetup, type RankedDailyStart } from '../../shared/game/rankedDaily';
import type { RunProfile } from '../../shared/types/api';
import { beginRun } from './rankedRun';
import { bindRunItems } from './playerRingShop';
import { redisKeys } from './redisKeys';

// --- TYPES ---
export type RankedDailyResult = { profile: RunProfile; isRanked: boolean } | { error: string; status: 400 | 409 };

// --- START ---
/**
 * Claims today's ranked attempt and saves the baseline. Steps run in order:
 * check the attempt is unused, build the deck from the shared offers, bind
 * packed cards, then mark the attempt started.
 */
export async function startRankedDaily(userId: string, day: string, input: RankedDailyStart): Promise<RankedDailyResult> {
  // Keep challengers on the same encounter set for the full ranked day.
  const conquestVersion = day >= "2026-12-10" ? LATEST_CONQUEST_VERSION : PARRY_DECAY_CONQUEST_VERSION;
  const setup = rankedDailySetup(day, input, conquestVersion);
  if (!setup) return { status: 400, error: 'Those picks are not in today\'s draft.' };
  const { deck, boon, gear, decksets } = setup;
  const base: RunProfile = { id: randomUUID(), wins: 0, xpStartWins: 0, bonusXp: 0, storyStarter: input.starter, cardRules: 1,
    progressionVersion: 2, conquestVersion, vigorVersion: 1, spoilsFive: true, rankedDaily: { deck, region: rankedDailyRegion(day), city: true, boon, gear, decksets } };
  const profile = input.bringCards.length ? await bindRunItems(userId, day, base, undefined, input.bringCards, deck, true) : base;
  if (!profile) return { status: 400, error: 'One or more packed cards are unavailable. Pick again.' };
  if (!input.bringCards.length) await redis.set(redisKeys.runBaseline(userId, day, profile.id), JSON.stringify(profile));
  // WHY: replays are allowed (Sam, 2026-12-08), but only the first run of the
  // day ranks. Its id is stored so a later replay cannot take its place.
  const isRanked = await beginRun(day, userId);
  if (isRanked) await redis.set(redisKeys.rankedDailyRunId(day, userId), profile.id, { expiration: new Date(Date.now() + DAILY_DATA_TTL_DAYS * 86_400_000) });
  return { profile, isRanked };
}

// --- FINISH ---
/** True when this run id is the player's ranked Daily attempt for the day. */
export async function isRankedDailyAttempt(userId: string, day: string, runId: string | undefined): Promise<boolean> {
  return !!runId && await redis.get(redisKeys.rankedDailyRunId(day, userId)) === runId;
}
