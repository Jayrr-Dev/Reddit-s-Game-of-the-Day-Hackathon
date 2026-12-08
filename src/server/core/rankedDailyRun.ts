// ===================================================================
// RANKED DAILY RUN (SERVER)
// Starts the day's one ranked Daily Run: checks the draft against the
// shared offers, claims the day's ranked attempt, and saves the baseline
// the finish replay reads. Rules live in shared/game/rankedDaily.ts.
// ===================================================================

import { randomUUID } from 'node:crypto';
import { redis } from '@devvit/web/server';
import { LATEST_CONQUEST_VERSION } from '../../shared/game/conquestAreas';
import { rankedDailyDeck, type RankedDailyStart } from '../../shared/game/rankedDaily';
import type { RunProfile } from '../../shared/types/api';
import { beginRun, hasStartedRankedRun } from './rankedRun';
import { bindRunItems } from './playerRingShop';
import { redisKeys } from './redisKeys';

// --- TYPES ---
export type RankedDailyResult = { profile: RunProfile } | { error: string; status: 400 | 409 };

// --- START ---
/**
 * Claims today's ranked attempt and saves the baseline. Steps run in order:
 * check the attempt is unused, build the deck from the shared offers, bind
 * packed cards, then mark the attempt started.
 */
export async function startRankedDaily(userId: string, day: string, input: RankedDailyStart): Promise<RankedDailyResult> {
  if (await hasStartedRankedRun(day, userId)) return { status: 409, error: 'You already used today\'s ranked Daily Run. Come back tomorrow.' };
  const deck = rankedDailyDeck(day, input.starter, input.picks, LATEST_CONQUEST_VERSION);
  if (!deck) return { status: 400, error: 'Those picks are not in today\'s draft.' };
  const base: RunProfile = { id: randomUUID(), wins: 0, xpStartWins: 0, bonusXp: 0, storyStarter: input.starter, cardRules: 1,
    progressionVersion: 2, conquestVersion: LATEST_CONQUEST_VERSION, vigorVersion: 1, spoilsFive: true, rankedDaily: { deck } };
  const profile = input.bringCards.length ? await bindRunItems(userId, day, base, undefined, input.bringCards, deck, true) : base;
  if (!profile) return { status: 400, error: 'One or more packed cards are unavailable. Pick again.' };
  if (!input.bringCards.length) await redis.set(redisKeys.runBaseline(userId, day, profile.id), JSON.stringify(profile));
  if (!await beginRun(day, userId)) return { status: 409, error: 'You already used today\'s ranked Daily Run. Come back tomorrow.' };
  return { profile };
}
