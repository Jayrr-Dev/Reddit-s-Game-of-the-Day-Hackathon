// ===================================================================
// BATTLE JEWELRY
// When a Story Horde or Elite win's drop is equipment, it is one piece
// of jewelry, drawn the same way Pandora's Box draws jewelry. The piece
// is chosen by seeded rolls, so the Spoils screen and the server agree,
// and it joins the player's jewelry collection for free at run end.
// ===================================================================

import { BATTLE_JEWELRY, battleReceiptId, victoryDropReceipts, victoryItemDrops, type GoldVictory } from './gold.ts';
import type { ItemId } from './items.ts';
import { drawPandoraJewelry, type ShopRingId, type ShopWallet } from './ringShop.ts';
import { hashSeed } from './rng.ts';
import { nextJewelryId } from './jewelryCopies.ts';

export { BATTLE_JEWELRY };

// --- TYPES ---
/** One jewelry drop, keyed by the same receipt id as the battle's item drops. */
export type BattleJewelryDrop = { id: string; jewelry: ShopRingId };

// --- ROLLS ---
/** The piece of jewelry one battle's equipment drop is. */
export function jewelryForBattle(receipt: string): ShopRingId {
  const seed = (part: string) => hashSeed(`villain-run:battle-jewelry:${part}:${receipt}`);
  return drawPandoraJewelry(seed('slot'), seed('tier'), seed('piece'));
}

/** Every equipment drop in a run, in battle order. */
export function victoryJewelryDrops(runId: string, victories: readonly GoldVictory[], pandora = false): BattleJewelryDrop[] {
  return victoryDropReceipts(runId, victories, pandora)
    .flatMap(({ id, drop }) => drop === BATTLE_JEWELRY ? [{ id, jewelry: jewelryForBattle(id) }] : []);
}

// --- CREDIT ---
/**
 * Adds new jewelry drops to a wallet at no cost. A receipt already credited is
 * skipped. A Common, Uncommon or Rare piece already owned becomes another copy;
 * an owned Epic or Legendary is skipped. Returns undefined when nothing changes.
 */
export function creditBattleJewelry(wallet: ShopWallet, drops: readonly BattleJewelryDrop[]): ShopWallet | undefined {
  let next = wallet;
  for (const { id, jewelry } of drops) {
    const saveAs = next.battleJewelry?.[id] ? undefined : nextJewelryId(next.items, jewelry);
    if (!saveAs) continue;
    next = { ...next, items: { ...next.items, [saveAs]: 0 }, battleJewelry: { ...next.battleJewelry, [id]: saveAs } };
  }
  return next === wallet ? undefined : next;
}

// --- SPOILS ---
/** What the latest victory dropped, split into a bag item or a piece of jewelry, for the Spoils screen. */
export function latestVictoryDrop(runId: string, victories: readonly GoldVictory[], pandora = false): { item?: ItemId; jewelry?: ShopRingId } {
  const drop = victoryItemDrops(runId, victories, pandora).at(-1);
  if (!drop) return {};
  if (drop !== BATTLE_JEWELRY) return { item: drop };
  const last = victories.at(-1)!;
  return { jewelry: jewelryForBattle(battleReceiptId(runId, last.stop, last.battle, last.trial, last.trial?.lane ?? last.lane)) };
}
