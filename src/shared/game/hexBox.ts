import { albumIsFull } from './carryCards.ts';
import type { CardId } from './cards.ts';
import type { ShopWallet } from './ringShop.ts';
import type { RunAction, SealHexBoxAction } from './run.ts';

export type HexBoxApproval = { index: number; actionCount: number; digest: string };
export const isHexBoxApproval = (value: unknown): value is HexBoxApproval => !!value && typeof value === 'object' &&
  'index' in value && Number.isSafeInteger(value.index) && Number(value.index) >= 0 &&
  'actionCount' in value && Number.isSafeInteger(value.actionCount) && Number(value.actionCount) >= 0 &&
  'digest' in value && typeof value.digest === 'string' && /^[a-f0-9]{64}$/.test(value.digest);

// --- SERVER APPROVALS ---
/**
 * Read every Hex Box approval stored on a run baseline, oldest first.
 * Runs saved before multi-box (Sam, 2026-12-07) stored a single `hexBoxApproval`.
 */
export function readHexBoxApprovals(saved: unknown): HexBoxApproval[] {
  if (!saved || typeof saved !== 'object') return [];
  if ('hexBoxApprovals' in saved && Array.isArray(saved.hexBoxApprovals)) return saved.hexBoxApprovals.filter(isHexBoxApproval);
  return 'hexBoxApproval' in saved && isHexBoxApproval(saved.hexBoxApproval) ? [saved.hexBoxApproval] : [];
}

/**
 * Bind each seal to its exact replay position and prefix; historical and guest runs have no authorization.
 * Seals must match the approvals in order. Only the newest approval may still be waiting for its seal
 * (the client has not logged it yet), and never when the run is ending.
 */
export function hexBoxLogAllowed(actions: readonly RunAction[], approvals: readonly HexBoxApproval[], digest: (actions: readonly RunAction[]) => string, ending = false) {
  const seals = actions.flatMap((action, at) => action.type === 'sealHexBox' ? [{ at, action }] : []);
  if (seals.length > approvals.length) return false;
  const sealsMatch = seals.every(({ at, action }, n) => {
    const approval = approvals[n]!;
    return at === approval.actionCount && action.index === approval.index && digest(actions.slice(0, at)) === approval.digest;
  });
  if (!sealsMatch) return false;
  if (seals.length === approvals.length) return true;
  const pending = approvals[seals.length]!;
  return seals.length === approvals.length - 1 && !ending && actions.length <= pending.actionCount &&
    (actions.length < pending.actionCount || digest(actions) === pending.digest);
}

/** The seal the server already paid for but the client has not logged yet. */
export function pendingHexSeal(actions: readonly RunAction[], approvals: readonly HexBoxApproval[], digest: (actions: readonly RunAction[]) => string): SealHexBoxAction | undefined {
  const latest = approvals.at(-1);
  return latest && actions.length === latest.actionCount && digest(actions) === latest.digest
    ? { type: 'sealHexBox', index: latest.index } : undefined;
}

// --- HELL COFFIN RECEIPTS ---
/** The nth box of a run (from 0). The first keeps the original receipt id so older saves still release. */
export const hexBoxReceipt = (runId: string, n = 0) => 'hex-box:' + runId + (n ? ':' + (n + 1) : '');

/** Hold a Hell Coffin slot for the nth sealed card until the run ends. */
export function reserveHexCard(wallet: ShopWallet, runId: string, cardId: CardId, n = 0): ShopWallet | undefined {
  const id = hexBoxReceipt(runId, n);
  if (wallet.carry?.[id] || Object.hasOwn(wallet.unreadCarry ?? {}, id) || albumIsFull(wallet.carry, cardId)) return;
  return { ...wallet, carry: { ...wallet.carry, [id]: { id, cardId, source: 'hex-box', sealed: true } } };
}

/** Make the nth sealed card usable once the run is over. */
export function releaseHexCard(wallet: ShopWallet, runId: string, cardId: CardId, n = 0): ShopWallet | undefined {
  const id = hexBoxReceipt(runId, n);
  const current = wallet.carry?.[id];
  if (current?.source !== 'hex-box' || current.cardId !== cardId || !current.sealed) return;
  return { ...wallet, carry: { ...wallet.carry, [id]: { id, cardId, source: 'hex-box' } } };
}

/** Release every sealed card of a finished run, in seal order. */
export function releaseHexCards(wallet: ShopWallet, runId: string, cardIds: readonly CardId[]): ShopWallet | undefined {
  return cardIds.reduce<ShopWallet | undefined>((next, cardId, n) => next && releaseHexCard(next, runId, cardId, n), wallet);
}

export type HexBoxRequest = { runId: string; actions: RunAction[]; index: number };
export type HexBoxResponse = { action: SealHexBoxAction; count: number };
