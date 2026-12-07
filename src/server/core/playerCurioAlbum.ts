import { createHash } from 'node:crypto';
import { redis } from '@devvit/web/server';
import { curioAlbumSelectedCopies, sameCurioAlbumAction, curioAlbumTransferReceipt, depositCurioAlbumTransfer, readCurioAlbumTransferAnchors,
  verifyCurioAlbumTransferLog, isCurioAlbumTransferAction, type CurioAlbumTransferAction } from '../../shared/game/storyCurioAlbumTransfer';
import { MAX_RUN_ACTIONS } from '../../shared/game/rules';
import { readShopWallet } from '../../shared/game/ringShop';
import { redisKeys } from './redisKeys';

export const curioAlbumActionDigest = (actions: readonly unknown[]) =>
  createHash('sha256').update(JSON.stringify(actions)).digest('hex');

/**
 * Reserved for the Story Curio dispatcher. authorize must perform a side-effect-free
 * replay of this exact prefix from the provided trusted baseline, check existing
 * irreversible anchors (including Hex Box), and validate the event, gold, card
 * provenance, boss gate, deck floor and any other authored conditions.
 */
export async function commitCurioAlbumTransfer(
  userId: string,
  day: string,
  runId: string,
  actions: readonly unknown[],
  requested: CurioAlbumTransferAction,
  authorize: (saved: Readonly<Record<string, unknown>>) => boolean | Promise<boolean>,
): Promise<CurioAlbumTransferAction | undefined> {
  if (!isCurioAlbumTransferAction(requested) || actions.length >= MAX_RUN_ACTIONS) return;
  const baseline = redisKeys.runBaseline(userId, day, runId);
  const shop = redisKeys.ringPurchases(userId);
  const digest = curioAlbumActionDigest(actions);
  for (let attempt = 0; attempt < 6; attempt++) {
    const tx = await redis.watch(baseline, shop);
    let active = false;
    let complete = false;
    try {
      const [raw, rawWallet] = await Promise.all([redis.get(baseline), redis.get(shop)]);
      const saved: unknown = raw ? JSON.parse(raw) : undefined;
      if (!saved || typeof saved !== 'object' || Array.isArray(saved) ||
          'testVisit' in saved || 'hexBoxRunClosed' in saved) return;
      const trusted = saved as Record<string, unknown>;
      const anchors = readCurioAlbumTransferAnchors(trusted.curioAlbumTransfers);
      if (!anchors) return;
      const verified = verifyCurioAlbumTransferLog(actions, anchors, curioAlbumActionDigest);
      if (!verified) return;
      if (verified.pending) return sameCurioAlbumAction(verified.pending, requested) ? verified.pending : undefined;
      if (anchors.length >= 64 || anchors.some(anchor => anchor.action.eventId === requested.eventId) ||
          !await authorize(trusted)) return;
      let next = readShopWallet(rawWallet);
      for (const [index, copy] of curioAlbumSelectedCopies(requested).entries()) {
        const appended = depositCurioAlbumTransfer(next, curioAlbumTransferReceipt(runId, requested.eventId, index), copy.card);
        if (!appended) return;
        next = appended;
      }
      await tx.multi();
      active = true;
      await tx.set(shop, JSON.stringify(next));
      await tx.set(baseline, JSON.stringify({
        ...trusted, curioAlbumTransfers: [...anchors, { action: requested, digest, at: actions.length }],
      }));
      const result = await tx.exec();
      complete = true;
      if (result.length === 2 && result.every(value => value === 'OK')) return requested;
    } finally {
      if (!complete) {
        if (active) await tx.discard().catch(() => {});
        else await tx.unwatch().catch(() => {});
      }
    }
  }
  throw new Error('Could not commit the Hell Coffin transfer. Try again.');
}
