import { isDailyKey } from '../utils/dailyKey.ts';

export const PARRY_DECAY_CONQUEST_VERSION = 203;
export const PARRY_DECAY_ENDLESS_VERSION = 63;

/** Keep previously issued runs on their original Parry rule. */
export const hasParryDecay = (run: {
  dailyKey: string; rankedDaily?: unknown; conquestVersion?: number; currentEndlessParryDecay?: true;
}): boolean =>
  (run.currentEndlessParryDecay === true || (run.conquestVersion ?? 0) >= PARRY_DECAY_CONQUEST_VERSION) &&
  (!run.rankedDaily || (isDailyKey(run.dailyKey) && run.dailyKey >= '2026-12-10'));
