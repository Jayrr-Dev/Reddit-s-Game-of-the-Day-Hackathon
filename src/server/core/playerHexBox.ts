import { createHash } from 'node:crypto';
import { redis } from '@devvit/web/server';
import { readHexBoxApprovals, releaseHexCards, reserveHexCard, type HexBoxApproval, type HexBoxResponse } from '../../shared/game/hexBox';
import { HEX_BOX, itemQuantity, spendItem } from '../../shared/game/items';
import type { CardId } from '../../shared/game/cards';
import { readShopWallet } from '../../shared/game/ringShop';
import type { RunAction } from '../../shared/game/run';
import { getItems } from './playerItems';
import { redisKeys } from './redisKeys';
import { curioAlbumActionDigest } from './playerCurioAlbum';
import { readCurioAlbumTransferAnchors, verifyCurioAlbumTransferLog } from '../../shared/game/storyCurioAlbumTransfer';

export const hexBoxActionDigest = (actions: readonly RunAction[]) =>
  createHash('sha256').update(JSON.stringify(actions)).digest('hex');

/**
 * Reserve the Hell Coffin copy and spend the actual item in the same transaction as the signed replay position.
 * A run may open any number of boxes; each new approval must come after every earlier seal is logged.
 */
export async function payHexBox(userId: string, day: string, runId: string, cardId: CardId, approval: HexBoxApproval, actions?: readonly RunAction[]): Promise<HexBoxResponse | undefined> {
  const baseline = redisKeys.runBaseline(userId, day, runId);
  const bag = redisKeys.playerItems(userId);
  const shop = redisKeys.ringPurchases(userId);
  const action = { type: 'sealHexBox', index: approval.index } as const;
  for (let attempt = 0; attempt < 6; attempt++) {
    const tx = await redis.watch(baseline, bag, shop);
    let active = false;
    let complete = false;
    try {
      const [raw, items, rawWallet] = await Promise.all([redis.get(baseline), getItems(userId), redis.get(shop)]);
      const saved: unknown = raw ? JSON.parse(raw) : undefined;
      if (!saved || typeof saved !== 'object' || Array.isArray(saved) || 'testVisit' in saved) return;
      const approvals = readHexBoxApprovals(saved);
      // A retry of an approval already paid for returns the same seal without spending again.
      if (approvals.some(found => found.index === approval.index && found.actionCount === approval.actionCount && found.digest === approval.digest))
        return { action, count: itemQuantity(items, HEX_BOX) };
      const latest = approvals.at(-1);
      if ((latest && latest.actionCount >= approval.actionCount) || 'hexBoxRunClosed' in saved) return;
      if ('curioAlbumTransfers' in saved) {
        const anchors = readCurioAlbumTransferAnchors(saved.curioAlbumTransfers);
        if (!actions || !anchors || !verifyCurioAlbumTransferLog(actions, anchors, curioAlbumActionDigest, true)) return;
      }
      const nextBag = spendItem(items, HEX_BOX);
      const nextWallet = reserveHexCard(readShopWallet(rawWallet), runId, cardId, approvals.length);
      if (!nextBag || !nextWallet) return;
      await tx.multi(); active = true;
      const { hexBoxApproval: _legacy, ...rest } = saved as Record<string, unknown>;
      await tx.set(baseline, JSON.stringify({ ...rest, hexBoxApprovals: [...approvals, approval] }));
      await tx.set(bag, JSON.stringify(nextBag));
      await tx.set(shop, JSON.stringify(nextWallet));
      const result = await tx.exec(); complete = true;
      if (result.length === 3 && result.every(value => value === 'OK')) return { action, count: itemQuantity(nextBag, HEX_BOX) };
    } finally {
      if (!complete) {
        if (active) await tx.discard().catch(() => {});
        else await tx.unwatch().catch(() => {});
      }
    }
  }
  throw new Error('Could not seal your card. Please try again.');
}

/** Release every card this run sealed and mark the run closed, so no box can be opened after it ends. */
export async function closeHexBoxRun(userId: string, day: string, runId: string, cardIds: readonly CardId[], actions?: readonly RunAction[]) {
  const key = redisKeys.ringPurchases(userId);
  const baseline = redisKeys.runBaseline(userId, day, runId);
  for (let attempt = 0; attempt < 6; attempt++) {
    const tx = await redis.watch(key, baseline);
    let active = false;
    let complete = false;
    try {
      const raw = await redis.get(baseline);
      const saved: unknown = raw ? JSON.parse(raw) : undefined;
      if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return true;
      if ('curioAlbumTransfers' in saved) {
        const anchors = readCurioAlbumTransferAnchors(saved.curioAlbumTransfers);
        if (!anchors || !actions || !verifyCurioAlbumTransferLog(actions, anchors, curioAlbumActionDigest, true)) return false;
      }
      if ('hexBoxRunClosed' in saved) return true;
      if (readHexBoxApprovals(saved).length !== cardIds.length) return false;
      const next = cardIds.length ? releaseHexCards(readShopWallet(await redis.get(key)), runId, cardIds) : undefined;
      if (cardIds.length && !next) return false;
      await tx.multi(); active = true;
      if (next) await tx.set(key, JSON.stringify(next));
      await tx.set(baseline, JSON.stringify({ ...saved, hexBoxRunClosed: true }));
      const result = await tx.exec(); complete = true;
      if (result.length === (next ? 2 : 1) && result.every(value => value === 'OK')) return true;
    } finally {
      if (!complete) {
        if (active) await tx.discard().catch(() => {});
        else await tx.unwatch().catch(() => {});
      }
    }
  }
  throw new Error('Could not return your sealed card.');
}
