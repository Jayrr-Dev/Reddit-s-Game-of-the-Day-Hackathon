import { redis } from '@devvit/web/server';
import { addStoryRunToLifetimeStats, isLifetimeStats, type LifetimeStats } from '../../shared/game/lifetimeStats';
import type { RunStats } from '../../shared/game/run';
import { redisKeys } from './redisKeys';

const parseStats = (raw: string | undefined): LifetimeStats | undefined => {
  if (!raw) return;
  const value: unknown = JSON.parse(raw);
  if (!isLifetimeStats(value)) throw new Error('Invalid saved lifetime stats.');
  return value;
};

export async function readLifetimeStats(userId: string): Promise<LifetimeStats | undefined> {
  try {
    return parseStats(await redis.get(redisKeys.playerLifetimeStats(userId)));
  } catch (error) {
    console.error('Could not read lifetime Story stats', error);
    return undefined;
  }
}

/** Add all counters and acknowledge the run atomically. Retries never add it twice. */
export async function recordLifetimeStoryRun(userId: string, runId: string, summary: RunStats, creditedOn: string) {
  const totalsKey = redisKeys.playerLifetimeStats(userId);
  const ledgerKey = redisKeys.playerLifetimeRunReceipts(userId);
  for (let attempt = 0; attempt < 6; attempt++) {
    const tx = await redis.watch(totalsKey, ledgerKey);
    let active = false;
    let complete = false;
    try {
      const [receipt, raw] = await Promise.all([redis.zScore(ledgerKey, runId), redis.get(totalsKey)]);
      if (receipt != null) return;
      const totals = addStoryRunToLifetimeStats(parseStats(raw), summary, creditedOn);
      await tx.multi(); active = true;
      await tx.set(totalsKey, JSON.stringify(totals));
      await tx.zAdd(ledgerKey, { member: runId, score: 0 });
      const result = await tx.exec(); complete = true;
      if (result[0] === 'OK') return;
    } finally {
      if (!complete) {
        if (active) await tx.discard().catch(() => {});
        else await tx.unwatch().catch(() => {});
      }
    }
  }
  throw new Error('Could not save lifetime Story stats.');
}
