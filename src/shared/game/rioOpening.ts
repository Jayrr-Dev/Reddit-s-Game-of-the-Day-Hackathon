import { isDailyKey } from '../utils/dailyKey.ts';

export const RIO_DISTANT_OPENING_CONQUEST_VERSION = 180;
export const RIO_FRONTLINE_OPENING_CONQUEST_VERSION = 182;
const RIO_DISTANT_OPENING_DAILY_START = '2026-12-09';

/** Only Rio’s solo city battle starts at the far edge. Replays keep their issued start. */
export const hasRioDistantOpening = (run: { dailyKey: string; conquestVersion?: number | undefined; rankedDaily?: unknown }): boolean =>
  (run.conquestVersion ?? 0) >= RIO_DISTANT_OPENING_CONQUEST_VERSION &&
  (run.conquestVersion ?? 0) < RIO_FRONTLINE_OPENING_CONQUEST_VERSION &&
  (!run.rankedDaily || (isDailyKey(run.dailyKey) && run.dailyKey >= RIO_DISTANT_OPENING_DAILY_START));
