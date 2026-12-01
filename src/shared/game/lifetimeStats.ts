import { isDailyKey } from '../utils/dailyKey.ts';
import type { RunState, RunStats } from './run.ts';

/** Account-wide totals from verified Story endings received since tracking began. */
export type LifetimeStats = {
  storyRunsCompleted: number;
  enemiesKilled: number;
  wavesCleared: number;
  regionsConquered: number;
  trackedSince: string;
};

const isCount = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;

export function isLifetimeStats(value: unknown): value is LifetimeStats {
  return !!value && typeof value === 'object' &&
    'storyRunsCompleted' in value && isCount(value.storyRunsCompleted) &&
    'enemiesKilled' in value && isCount(value.enemiesKilled) &&
    'wavesCleared' in value && isCount(value.wavesCleared) &&
    'regionsConquered' in value && isCount(value.regionsConquered) &&
    'trackedSince' in value && isDailyKey(value.trackedSince);
}

/** A victory or real defeat, not abandoning on the map or in a battle. */
export function countsForLifetimeStats(run: Pick<RunState, 'phase'>): boolean {
  return run.phase.kind === 'conquered' || (run.phase.kind === 'fallen' && !!run.phase.battlefield);
}

/** Invoke only on the first verified completion receipt for a run. */
export function addStoryRunToLifetimeStats(previous: LifetimeStats | undefined, summary: RunStats, creditedOn: string): LifetimeStats {
  return {
    storyRunsCompleted: (previous?.storyRunsCompleted ?? 0) + 1,
    enemiesKilled: (previous?.enemiesKilled ?? 0) + summary.heroesSlain,
    wavesCleared: (previous?.wavesCleared ?? 0) + summary.wavesCleared,
    regionsConquered: (previous?.regionsConquered ?? 0) + summary.regionsConquered,
    trackedSince: previous?.trackedSince ?? creditedOn,
  };
}
