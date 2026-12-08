import { isDailyKey } from '../utils/dailyKey.ts';

export const RIO_DISTANT_OPENING_CONQUEST_VERSION = 180;
export const RIO_FRONTLINE_OPENING_CONQUEST_VERSION = 182;
export const RIO_MIDLINE_AIR_OPENING_CONQUEST_VERSION = 184;
export const RIO_GROUNDED_MIDLINE_FLIGHT_CONQUEST_VERSION = 185;
export const RIO_CHARGE_APPROACH_CONQUEST_VERSION = 187;
const RIO_DISTANT_OPENING_DAILY_START = '2026-12-09';

/** Only Rio’s solo city battle starts at the far edge. Replays keep their issued start. */
export const hasRioDistantOpening = (run: { dailyKey: string; conquestVersion?: number | undefined; rankedDaily?: unknown }): boolean =>
  (run.conquestVersion ?? 0) >= RIO_DISTANT_OPENING_CONQUEST_VERSION &&
  (run.conquestVersion ?? 0) < RIO_FRONTLINE_OPENING_CONQUEST_VERSION &&
  (!run.rankedDaily || (isDailyKey(run.dailyKey) && run.dailyKey >= RIO_DISTANT_OPENING_DAILY_START));

/** Preserve the airborne opening for signed v184 runs only. */
export const hasRioMidlineAirOpening = (run: Parameters<typeof hasRioDistantOpening>[0]): boolean =>
  (run.conquestVersion ?? 0) === RIO_MIDLINE_AIR_OPENING_CONQUEST_VERSION &&
  (!run.rankedDaily || (isDailyKey(run.dailyKey) && run.dailyKey >= RIO_DISTANT_OPENING_DAILY_START));

/** Rio opens grounded but takes his actual flights from the Midline. */
export const hasRioMidlineFlight = (run: Parameters<typeof hasRioDistantOpening>[0]): boolean =>
  (run.conquestVersion ?? 0) >= RIO_GROUNDED_MIDLINE_FLIGHT_CONQUEST_VERSION &&
  (!run.rankedDaily || (isDailyKey(run.dailyKey) && run.dailyKey >= RIO_DISTANT_OPENING_DAILY_START));

/** Fresh encounters support voluntary approach; issued replays keep their original rules. */
export const hasRioChargeApproach = (run: Parameters<typeof hasRioDistantOpening>[0]): boolean =>
  (run.conquestVersion ?? 0) >= RIO_CHARGE_APPROACH_CONQUEST_VERSION &&
  (!run.rankedDaily || (isDailyKey(run.dailyKey) && run.dailyKey >= RIO_DISTANT_OPENING_DAILY_START));
