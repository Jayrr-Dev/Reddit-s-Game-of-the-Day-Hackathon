import { isDailyKey } from '../utils/dailyKey.ts';

export const LASTING_RECYCLE_CONQUEST_VERSION = 204;
export const LASTING_RECYCLE_ENDLESS_VERSION = 63;

/** Preserve previously issued saves and the current locked live leaderboard. */
export const defersLastingRecycle = (run: {
  dailyKey: string; conquestVersion?: number; currentEndlessLastingRecycle?: true; rankedDaily?: unknown; localMaps?: true; lastingRecycleAdopted?: true;
}): boolean =>
  run.lastingRecycleAdopted === true ||
  ((run.currentEndlessLastingRecycle === true || (run.conquestVersion ?? 0) >= LASTING_RECYCLE_CONQUEST_VERSION) &&
    (!run.rankedDaily || run.localMaps === true || (isDailyKey(run.dailyKey) && run.dailyKey >= '2026-12-10')));
