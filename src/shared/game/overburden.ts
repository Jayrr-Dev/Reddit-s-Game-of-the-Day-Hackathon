import { BACKPACK_COLUMNS, BACKPACK_SLOTS, BELT_SLOTS } from '../constants/game.ts';
import { jewelryForBattle, type BattleJewelryDrop } from './battleJewelry.ts';
import { capacityTierInRun } from './capacityQuests.ts';
import { OVERBURDEN_CONQUEST_VERSION } from './conquestAreas.ts';
import { BATTLE_JEWELRY, hasPandoraDrops, victoryDropReceipts } from './gold.ts';
import { HEX_BOX, REALM_APPLE, RESPEC_ITEM, type ItemBag, type ItemId } from './items.ts';
import { nextJewelryId } from './jewelryCopies.ts';
import { ringInventory } from './ringShop.ts';
import type { RunState } from './run.ts';

export type RunSpoilsJewelry = BattleJewelryDrop & { copyId: string };
type ItemReceipt = { id: string; item: ItemId };

/** Signed Campaign starts only. Existing runs may already have banked these receipts. */
export const usesOverburden = (run: RunState): boolean =>
  (run.conquestVersion ?? 0) >= OVERBURDEN_CONQUEST_VERSION && !!run.startingCapacity?.worldItemBag && !!run.hellGiftKey && !run.rankedDaily;

/** Combat consumables stay on the original ledger so sealing/respec cannot lose payment. */
const protectedDrop = (item: ItemId) => item === HEX_BOX || item === RESPEC_ITEM;

/** Put battle jewelry in the run immediately; the eventual account payout uses its receipt. */
export function addRunSpoilsJewelry(previous: RunState, next: RunState): RunState {
  if (next.goldVictories.length <= previous.goldVictories.length || !usesOverburden(next)) return next;
  const prior = next.runSpoilsJewelry ?? [];
  const old = new Set(victoryDropReceipts(next.hellGiftKey!, previous.goldVictories, hasPandoraDrops(next.conquestVersion)).map(drop => drop.id));
  const owned = Object.fromEntries([...next.character.inventory.map(item => item.id), ...prior.map(item => item.copyId)].map(id => [id, 0]));
  const copies: RunSpoilsJewelry[] = [];
  const added: RunState['character']['inventory'][number][] = [];
  for (const { id, drop } of victoryDropReceipts(next.hellGiftKey!, next.goldVictories, hasPandoraDrops(next.conquestVersion))) {
    if (old.has(id) || drop !== BATTLE_JEWELRY) continue;
    const jewelry = jewelryForBattle(id);
    const copyId = nextJewelryId(owned, jewelry);
    if (!copyId) continue;
    const item = ringInventory([copyId])[0];
    if (!item) continue;
    owned[copyId] = 0;
    copies.push({ id, jewelry, copyId });
    added.push(item);
  }
  return copies.length ? { ...next, runSpoilsJewelry: [...prior, ...copies], character: { ...next.character, inventory: [...next.character.inventory, ...added] } } : next;
}

/** New battle loot is usable while travelling; only the stacks that fit leave the run. */
export function runOverburden(run: RunState): {
  atRisk: string[];
  pendingItems: ItemBag;
  keptItems: ItemReceipt[];
  keptJewelry: BattleJewelryDrop[];
  deferredItemIds: Set<string>;
} {
  const atRisk: string[] = [];
  const pendingItems: ItemBag = {};
  const keptItems: ItemReceipt[] = [];
  const keptJewelry: BattleJewelryDrop[] = [];
  const deferredItemIds = new Set<string>();
  const result = { atRisk, pendingItems, keptItems, keptJewelry, deferredItemIds };
  if (!usesOverburden(run)) return result;
  const drops = victoryDropReceipts(run.hellGiftKey!, run.goldVictories, hasPandoraDrops(run.conquestVersion));
  const worn = new Set([...run.character.equipment.rings, run.character.equipment.amulet]);
  const inventory = new Set(run.character.inventory.map(item => item.id));
  const jewelry = new Map((run.runSpoilsJewelry ?? []).map(drop => [drop.id, drop]));
  const pendingJewelry = new Set([...jewelry.values()].map(drop => drop.copyId));
  const accounted = new Map<string, boolean>();
  // Account-owned items and explicit awards/purchases always carry. Never remove an existing item.
  const world = new Set(run.startingCapacity?.worldItemBag?.items);
  for (const item of run.worldShopPurchases ?? []) world.add(item);
  for (const { item } of run.storyCurioWorldItems ?? []) world.add(item);
  for (const item of run.capacityQuestClaims ?? []) world.add(item);
  if (run.foundHexBox) world.add(HEX_BOX);
  if (run.shinigamiTradedApple) world.add(REALM_APPLE);
  for (const { drop } of drops) if (drop !== BATTLE_JEWELRY && protectedDrop(drop)) world.add(drop);
  for (const item of world) accounted.set('item:' + item, true);
  for (const id of inventory) if (!worn.has(id) && !pendingJewelry.has(id)) accounted.set('jewelry:' + id, true);
  let room = BACKPACK_SLOTS + BACKPACK_COLUMNS * capacityTierInRun(run, 'backpack') + BELT_SLOTS - accounted.size;
  const fits = (key: string) => {
    if (accounted.has(key)) return accounted.get(key)!;
    const keep = room > 0;
    if (keep) room--;
    else atRisk.push(key);
    accounted.set(key, keep);
    return keep;
  };
  for (const { id, drop } of drops) {
    if (drop === BATTLE_JEWELRY) {
      const piece = jewelry.get(id);
      if (piece && inventory.has(piece.copyId) && (worn.has(piece.copyId) || fits('jewelry:' + piece.copyId))) keptJewelry.push(piece);
    } else if (!protectedDrop(drop)) {
      deferredItemIds.add(id);
      pendingItems[drop] = (pendingItems[drop] ?? 0) + 1;
      if (fits('item:' + drop)) keptItems.push({ id, item: drop });
    }
  }
  return result;
}
