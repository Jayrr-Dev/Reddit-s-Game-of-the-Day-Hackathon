// --- UNKNOWN MAP STOPS ---
import { UNKNOWN_STOP_PERCENT, type UnknownStopKind } from '../constants/unknownStops.ts';
import { stopSeed } from './kingdom.ts';
import { nextInt } from './rng.ts';

/** First run version whose area maps hide some stops behind Unknown pins (Sam, 2026-12-06). */
export const UNKNOWN_STOPS_CONQUEST_VERSION = 86;
export const UNKNOWN_STOP_LABEL = 'Unknown';
export const UNKNOWN_STOP_CLUE = 'You cannot tell what waits here until you go. It could be a Curio, a fight, a shop or a place to rest.';

export type UnknownStopSeed = { dailyKey: string; stop: number; attempt: number; version?: number | undefined; rulesVersion?: number | undefined };
export type UnknownStopCandidate = { id: string; kind: UnknownStopKind };

/** Whether a stop is drawn as Unknown: a seeded per-stop roll, so the same run always hides the same stops. */
export function isUnknownStop(seed: UnknownStopSeed, siteName: string, stop: UnknownStopCandidate): boolean {
  // Entered areas cap `version` at their map rules, so the run's own version decides.
  if ((seed.rulesVersion ?? seed.version ?? 0) < UNKNOWN_STOPS_CONQUEST_VERSION) return false;
  const rng = stopSeed(seed.dailyKey, 'unknown-stop-v1:' + seed.attempt + ':' + siteName + ':' + stop.id, seed.stop);
  return nextInt(rng, 100)[0] < UNKNOWN_STOP_PERCENT[stop.kind];
}
