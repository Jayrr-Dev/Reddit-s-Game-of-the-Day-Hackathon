// ===================================================================
// RUN TOMES
// Counts the Tomes of Regret a story run knows about: the ones owned
// when it started plus the ones bought or found on the way. In-run
// respecs spend from this count, so the replayed log alone proves
// each respec was paid for. The server then debits the account bag
// once per respec (see runRespecReceipts).
// ===================================================================
import { RESPEC_ITEM, type ItemId } from './items.ts';
import type { RunState } from './run.ts';

// --- COUNTS ---
/** Tomes owned at the start plus every Tome bought or found in this run. */
export const runTomesGained = (run: Pick<RunState, 'startingTomes' | 'worldShopPurchases' | 'storyCurioWorldItems'>): number =>
  (run.startingTomes ?? 0) + (run.worldShopPurchases ?? []).filter(id => id === RESPEC_ITEM).length +
  (run.storyCurioWorldItems ?? []).reduce((sum, find) => sum + (find.item === RESPEC_ITEM ? find.quantity : 0), 0);

/** Tomes still available to spend on an in-run respec. */
export const runTomesLeft = (run: Pick<RunState, 'startingTomes' | 'worldShopPurchases' | 'storyCurioWorldItems' | 'respecs'>): number =>
  runTomesGained(run) - (run.respecs?.length ?? 0);

// --- SERVER RECEIPTS ---
/** One bag debit per in-run respec; the ids keep repeated saves from charging twice. */
export const runRespecReceipts = (runId: string, run: Pick<RunState, 'respecs'>): { id: string; item: ItemId; quantity: number }[] =>
  (run.respecs ?? []).map((_, index) => ({ id: runId + ':respec:' + index, item: RESPEC_ITEM, quantity: -1 }));
