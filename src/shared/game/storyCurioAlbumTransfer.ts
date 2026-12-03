import { albumIsFull, isCurioCarryCardId } from './carryCards.ts';
import { isCardId, isCardInPlay, type CardId } from './cards.ts';
import type { ShopWallet } from './ringShop.ts';

export type CurioAlbumTransferAction = {
  type: 'curioAlbumTransfer'; eventId: string; index: number; card: CardId;
};
export type CurioAlbumTransferAnchor = {
  action: CurioAlbumTransferAction;
  at: number;
  /** Digest of the preceding action prefix, not of user-controlled claims. */
  digest: string;
};

function object(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

export function isCurioAlbumTransferAction(value: unknown): value is CurioAlbumTransferAction {
  return object(value) && value.type === 'curioAlbumTransfer' &&
    typeof value.eventId === 'string' && /^[a-z0-9-]{1,96}$/.test(value.eventId) &&
    typeof value.index === 'number' && Number.isSafeInteger(value.index) && value.index >= 0 && isCardId(value.card);
}

export function readCurioAlbumTransferAnchors(value: unknown): readonly CurioAlbumTransferAnchor[] | undefined {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > 64) return;
  const anchors: CurioAlbumTransferAnchor[] = [];
  for (const entry of value) {
    if (!object(entry)) return;
    const action = entry.action;
    if (!isCurioAlbumTransferAction(action) || typeof entry.at !== 'number' ||
        !Number.isSafeInteger(entry.at) || entry.at <= (anchors.at(-1)?.at ?? -1) ||
        typeof entry.digest !== 'string' || !/^[a-f0-9]{64}$/.test(entry.digest) ||
        anchors.some(previous => previous.action.eventId === action.eventId)) return;
    anchors.push({ action, at: entry.at, digest: entry.digest });
  }
  return anchors;
}

const sameAction = (left: CurioAlbumTransferAction, right: CurioAlbumTransferAction) =>
  left.eventId === right.eventId && left.index === right.index && left.card === right.card;

/** No unapproved transfer and no replay fork around a deposit. Recover only the exact last missing action. */
export function verifyCurioAlbumTransferLog(
  actions: readonly unknown[],
  anchors: readonly CurioAlbumTransferAnchor[],
  digest: (actions: readonly unknown[]) => string,
  ending = false,
): { pending?: CurioAlbumTransferAction } | undefined {
  for (let i = 0, authorized = 0; i <= actions.length; i++) {
    const action = actions[i];
    const anchor = anchors[authorized];
    if (anchor?.at === i) {
      if (digest(actions.slice(0, i)) !== anchor.digest) return;
      if (i === actions.length && !ending && authorized === anchors.length - 1) return { pending: anchor.action };
      if (!isCurioAlbumTransferAction(action) || !sameAction(anchor.action, action)) return;
      authorized++;
    } else {
      if (object(action) && action.type === 'curioAlbumTransfer') return;
      if (i === actions.length) return authorized === anchors.length ? {} : undefined;
    }
  }
}

export const curioAlbumTransferReceipt = (runId: string, eventId: string) => 'curio-album:' + runId + ':' + eventId;

/** Append a new receipt only. Existing Album entries are never overwritten, retired, or unsealed here. */
export function depositCurioAlbumTransfer(
  wallet: ShopWallet,
  receipt: string,
  cardId: CardId,
): ShopWallet | undefined {
  if (!isCurioCarryCardId(receipt) || !isCardInPlay(cardId) || wallet.carry?.[receipt] || Object.hasOwn(wallet.unreadCarry ?? {}, receipt) ||
      albumIsFull(wallet.carry, cardId)) return;
  return { ...wallet, carry: { ...wallet.carry, [receipt]: { id: receipt, cardId, source: 'curio' } } };
}
