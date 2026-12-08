import { isDailyKey } from '../utils/dailyKey.ts';

export const RIO_DIVE_CONQUEST_VERSION = 179;
export const REDUCED_RIO_DIVE_CONQUEST_VERSION = 192;
export const REDUCED_RIO_DIVE_ENDLESS_VERSION = 54;
export const RIO_DIVE_DAMAGE_PERCENT = 70;
export const RIO_DIVE_ENDLESS_VERSION = 46;
const RIO_DIVE_DAILY_START = '2026-12-09';

export const hasReducedRioDive = (run: { dailyKey: string; rankedDaily?: unknown; conquestVersion?: number | undefined; currentEndlessReducedRioDive?: true | undefined }): boolean =>
  (run.currentEndlessReducedRioDive === true || (run.conquestVersion ?? 0) >= REDUCED_RIO_DIVE_CONQUEST_VERSION) &&
  (!run.rankedDaily || (isDailyKey(run.dailyKey) && run.dailyKey >= '2026-12-09'));

export function hasRioHorizonDive(run: { dailyKey: string; rankedDaily?: unknown; conquestVersion?: number | undefined; currentEndlessRioDive?: true | undefined }): boolean {
  return run.rankedDaily
    ? isDailyKey(run.dailyKey) && run.dailyKey >= RIO_DIVE_DAILY_START
    : run.currentEndlessRioDive === true || (run.conquestVersion ?? 0) >= RIO_DIVE_CONQUEST_VERSION;
}
