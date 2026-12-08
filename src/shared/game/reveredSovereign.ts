import { isDailyKey } from '../utils/dailyKey.ts';

export const REVERED_SOVEREIGN_CONQUEST_VERSION = 183;
export const REVERED_SOVEREIGN_PERIOD = 3;
export const ARTURUS_ROYAL_GUARD = ['holyKing', 'archer', 'priest'] as const;

export const hasReveredSovereign = (run: { conquestVersion?: number | undefined; dailyKey: string; rankedDaily?: unknown }): boolean =>
  (run.conquestVersion ?? 0) >= REVERED_SOVEREIGN_CONQUEST_VERSION &&
  (!run.rankedDaily || (isDailyKey(run.dailyKey) && run.dailyKey >= '2026-12-09'));
