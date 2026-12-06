import { redis } from '@devvit/web/server';
import { redisKeys } from './redisKeys';

/** A verified, voluntarily ended Story run can leave a boon exactly once. */
export async function recordNextStoryStashBoon(userId: string, runId: string) {
  const pending = redisKeys.nextStoryStashBoon(userId);
  const receipts = redisKeys.nextStoryStashBoonReceipts(userId);
  for (let attempt = 0; attempt < 6; attempt++) {
    const tx = await redis.watch(pending, receipts);
    let active = false;
    let complete = false;
    try {
      if (await redis.zScore(receipts, runId) != null) return;
      await tx.multi(); active = true;
      await tx.set(pending, 'pending');
      await tx.zAdd(receipts, { member: runId, score: 0 });
      const result = await tx.exec(); complete = true;
      if (result[0] === 'OK') return;
    } finally {
      if (!complete) {
        if (active) await tx.discard().catch(() => {});
        else await tx.unwatch().catch(() => {});
      }
    }
  }
  throw new Error('Could not save the next Story run boon.');
}
