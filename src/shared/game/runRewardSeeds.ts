import { RUN_REWARD_SEEDS_CONQUEST_VERSION } from '../constants/runRewardSeeds.ts';

export { RUN_REWARD_SEEDS_CONQUEST_VERSION };

// --- TYPES ---
/** The run fields a reward seed reads. */
export type RewardSeedRun = { dailyKey: string; attempt: number; hellGiftKey?: string | undefined; conquestVersion?: number | undefined };

// --- REWARD SEED KEY ---
/**
 * Key for per-run reward rolls (Spoils of War, Curios, Sin shops, forges).
 * WHY: the map is meant to be the same for everyone on a post, so it keeps the
 * day key; rewards must differ per run. The server replays every run with
 * attempt 0 but the real run id, so the run id is the source of variety and
 * the attempt is only the fallback for local runs that have no id.
 */
export const rewardSeedKey = (run: RewardSeedRun): string => {
  if ((run.conquestVersion ?? 0) < RUN_REWARD_SEEDS_CONQUEST_VERSION) return run.dailyKey;
  return run.dailyKey + ':run:' + (run.hellGiftKey ?? 'attempt-' + run.attempt);
};
