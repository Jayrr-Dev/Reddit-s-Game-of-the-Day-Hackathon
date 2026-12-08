import { isDailyKey } from '../utils/dailyKey.ts';

export const MOVEMENT_SHOCK_CONQUEST_VERSION = 194;
export const MOVEMENT_SHOCK_ENDLESS_VERSION = 56;

/** Keep old saved combat and ranked replays on their issued rules. */
export const hasMovementShockShed = (run: {
  dailyKey: string; rankedDaily?: unknown; conquestVersion?: number; currentEndlessMovementShockShed?: true;
}): boolean => (run.currentEndlessMovementShockShed === true || (run.conquestVersion ?? 0) >= MOVEMENT_SHOCK_CONQUEST_VERSION) &&
  (!run.rankedDaily || (isDailyKey(run.dailyKey) && run.dailyKey >= '2026-12-09'));
