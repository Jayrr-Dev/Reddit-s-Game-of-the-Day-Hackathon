import { ALBUM_COPY_CAP, albumCardCount } from './carryCards.ts';
import type { CardId } from './cards.ts';
import type { ShopWallet } from './ringShop.ts';
import type { RunAction, SealHexBoxAction } from './run.ts';

export type HexBoxApproval = { index: number; actionCount: number; digest: string };
export const isHexBoxApproval = (value: unknown): value is HexBoxApproval => !!value && typeof value === 'object' &&
  'index' in value && Number.isSafeInteger(value.index) && Number(value.index) >= 0 &&
  'actionCount' in value && Number.isSafeInteger(value.actionCount) && Number(value.actionCount) >= 0 &&
  'digest' in value && typeof value.digest === 'string' && /^[a-f0-9]{64}$/.test(value.digest);

/** Bind the seal to its exact replay position and prefix; historical and guest runs have no authorization. */
export function hexBoxLogAllowed(actions: readonly RunAction[], approval: HexBoxApproval | undefined, digest: (actions: readonly RunAction[]) => string, ending = false) {
  const seals = actions.flatMap((action, at) => action.type === 'sealHexBox' ? [{ at, action }] : []);
  if (!approval) return !seals.length;
  if (!seals.length) {
    return !ending && actions.length <= approval.actionCount &&
      (actions.length < approval.actionCount || digest(actions) === approval.digest);
  }
  const seal = seals[0]!;
  return seals.length === 1 && seal.at === approval.actionCount && seal.action.index === approval.index &&
    digest(actions.slice(0, seal.at)) === approval.digest;
}

export function pendingHexSeal(actions: readonly RunAction[], approval: HexBoxApproval | undefined, digest: (actions: readonly RunAction[]) => string): SealHexBoxAction | undefined {
  return approval && actions.length === approval.actionCount && digest(actions) === approval.digest
    ? { type: 'sealHexBox', index: approval.index } : undefined;
}

export const hexBoxReceipt = (runId: string) => 'hex-box:' + runId;

export function reserveHexCard(wallet: ShopWallet, runId: string, cardId: CardId): ShopWallet | undefined {
  const id = hexBoxReceipt(runId);
  if (wallet.carry?.[id] || Object.hasOwn(wallet.unreadCarry ?? {}, id) || albumCardCount(wallet.carry, cardId) >= ALBUM_COPY_CAP) return;
  return { ...wallet, carry: { ...wallet.carry, [id]: { id, cardId, source: 'hex-box', sealed: true } } };
}

export function releaseHexCard(wallet: ShopWallet, runId: string, cardId: CardId): ShopWallet | undefined {
  const id = hexBoxReceipt(runId);
  const current = wallet.carry?.[id];
  if (current?.source !== 'hex-box' || current.cardId !== cardId || !current.sealed) return;
  return { ...wallet, carry: { ...wallet.carry, [id]: { id, cardId, source: 'hex-box' } } };
}

export type HexBoxRequest = { runId: string; actions: RunAction[]; index: number };
export type HexBoxResponse = { action: SealHexBoxAction; count: number };
