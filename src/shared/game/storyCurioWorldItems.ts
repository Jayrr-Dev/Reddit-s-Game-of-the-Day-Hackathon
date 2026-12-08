import { BACKPACK_COLUMNS, BACKPACK_SLOTS } from '../constants/game.ts';
import { capacityTierInRun } from './capacityQuests.ts';
import { LARGER_BACKPACK_CONQUEST_VERSION, STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION } from './conquestAreas.ts';
import { hasPandoraDrops, victoryItemReceipts } from './gold.ts';
import { HEX_BOX, REALM_APPLE, RESPEC_ITEM, type ItemId } from './items.ts';
import type { RunState } from './run.ts';

export type CurioWorldItem = typeof HEX_BOX | typeof RESPEC_ITEM;
export type CurioWorldItemGrant = { item: CurioWorldItem; quantity: number };
export type CurioWorldItemFind = CurioWorldItemGrant & { eventId: string };

function curioOwnedItems(run: RunState) {
  const owned = new Set<ItemId>(run.startingCapacity?.worldItemBag?.items);
  for (const item of run.worldShopPurchases ?? []) owned.add(item);
  for (const { item } of run.storyCurioWorldItems ?? []) owned.add(item);
  for (const item of run.capacityQuestClaims ?? []) owned.add(item);
  if (run.hellGiftKey) {
    for (const { item } of victoryItemReceipts(run.hellGiftKey, run.goldVictories, true, hasPandoraDrops(run.conquestVersion))) owned.add(item);
  }
  if (run.foundHexBox) owned.add(HEX_BOX);
  if (run.shinigamiTradedApple) owned.add(REALM_APPLE);
  return owned;
}

/** Capacity is checked against the replayed bag, not a later account read on payout. */
export function canGrantCurioWorldItem(run: RunState, eventId: string, grant: CurioWorldItemGrant) {
  const baseline = run.startingCapacity?.worldItemBag;
  if ((run.conquestVersion ?? 0) < STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION || !baseline ||
      !eventId || run.storyCurioWorldItems?.some(find => find.eventId === eventId) ||
      (grant.item !== RESPEC_ITEM && grant.item !== HEX_BOX) ||
      !Number.isSafeInteger(grant.quantity) || grant.quantity < 1 || grant.quantity > (grant.item === HEX_BOX ? 2 : 3)) return false;
  const owned = curioOwnedItems(run);
  return owned.has(grant.item) || curioBagCanFitNewStack(run, owned);
}

export function curioBagCanFitNewStack(run: RunState, owned = curioOwnedItems(run)) {
  const baseline = run.startingCapacity?.worldItemBag;
  if (!baseline) return false;
  const worn = new Set([...run.character.equipment.rings, run.character.equipment.amulet]);
  const stacks = new Set([
    ...[...owned].map(item => 'item:' + item),
    ...run.character.inventory.filter(item => !worn.has(item.id)).map(item => 'jewelry:' + item.id),
    ...baseline.album.map(id => 'card:' + id),
  ]);
  const used = stacks.size - baseline.belt.filter(key => stacks.has(key)).length;
  // Keep item choices stable when replaying an attempt started with the smaller pack.
  const base = (run.conquestVersion ?? 0) >= LARGER_BACKPACK_CONQUEST_VERSION ? BACKPACK_SLOTS : 12;
  return used < base + BACKPACK_COLUMNS * capacityTierInRun(run, 'backpack');
}

/** One ledger key per accepted event stage, regardless of reward count or choice. */
export function storyCurioWorldItemReceipts(runId: string, run: Pick<RunState, 'storyCurioWorldItems'>) {
  return (run.storyCurioWorldItems ?? []).map(({ eventId, item, quantity }) => ({
    id: runId + ':story-curio-item:' + eventId, item, quantity,
  }));
}
