import { isDailyKey } from '../utils/dailyKey.ts';

export const UNIFIED_ALOFT_CONQUEST_VERSION = 190;
export const UNIFIED_ALOFT_ENDLESS_VERSION = 52;

export const hasUnifiedAloft = (run: { dailyKey: string; conquestVersion?: number | undefined; rankedDaily?: unknown; currentEndlessUnifiedAloft?: true | undefined }): boolean =>
  (run.currentEndlessUnifiedAloft === true || (run.conquestVersion ?? 0) >= UNIFIED_ALOFT_CONQUEST_VERSION) &&
  (!run.rankedDaily || (isDailyKey(run.dailyKey) && run.dailyKey >= '2026-12-09'));
