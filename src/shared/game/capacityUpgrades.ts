import { BACKPACK_COLUMNS, BACKPACK_SLOTS, BELT_SLOTS } from '../constants/game.ts';
import type { BagLayout } from './bagLayout.ts';
import { ITEMS, isItemId, itemQuantity, type ItemBag, type ItemDef, type ItemId } from './items.ts';

export const BASE_STASH_CAPACITY = 2;
export const BASE_CARRY_CAPACITY = 4;
const STASH_CAPACITY_BY_TIER = [BASE_STASH_CAPACITY, 4, 8, 16] as const;
export const MAX_CAPACITY_TIER = 3;
export const MAX_BACKPACK_SLOTS = BACKPACK_SLOTS + BACKPACK_COLUMNS * MAX_CAPACITY_TIER;
export const MAX_STASH_CAPACITY = STASH_CAPACITY_BY_TIER[MAX_CAPACITY_TIER];

export type CapacityUpgrade = Extract<ItemDef, { kind: 'capacity' }>;
export const isCapacityUpgrade = (item: ItemDef): item is CapacityUpgrade => 'kind' in item && item.kind === 'capacity';
export const CAPACITY_UPGRADES = ITEMS.filter(isCapacityUpgrade);

/** The highest unlocked tier wins; upgrades never stack with lower copies. */
export function ownedCapacityTier(bag: ItemBag, kind: CapacityUpgrade['upgrade']): number {
  return CAPACITY_UPGRADES.reduce((best, item) => item.upgrade === kind && itemQuantity(bag, item.id) > 0 ? Math.max(best, item.tier) : best, 0);
}

export type CurioBagSnapshot = { items: readonly ItemId[]; album: readonly string[]; belt: readonly string[] };

/** Capture current owned stack IDs once at run start for deterministic reward eligibility. */
export const curioBagSnapshot = (bag: ItemBag, album: readonly { id: string }[] = [], layout?: BagLayout): CurioBagSnapshot => ({
  items: ITEMS.filter(item => itemQuantity(bag, item.id) > 0).map(item => item.id),
  album: [...new Set(album.map(card => card.id))],
  belt: [...new Set(layout?.belt.filter((key): key is string => key !== null).slice(0, BELT_SLOTS) ?? [])],
});

function readCurioBagSnapshot(value: unknown): CurioBagSnapshot | undefined {
  if (!value || typeof value !== 'object' || !('items' in value) || !('album' in value) || !('belt' in value)) return;
  const { items, album, belt } = value;
  const strings = (data: unknown, limit: number): data is string[] =>
    Array.isArray(data) && data.length <= limit && data.every(key => typeof key === 'string' && key.length > 0 && key.length <= 128);
  if (!Array.isArray(items) || items.length > ITEMS.length || !items.every(isItemId) || !strings(album, 512) || !strings(belt, BELT_SLOTS)) return;
  return { items: [...new Set(items)], album: [...new Set(album)], belt: [...new Set(belt)] };
}

export type CapacityTiers = Record<CapacityUpgrade['upgrade'], number> & { externalActive?: number; trainingUnits?: readonly string[]; worldItemBag?: CurioBagSnapshot };
export type CapacityUpgradeId = CapacityUpgrade['id'];
export const capacityTiersForBag = (bag: ItemBag, externalActive = 0, trainingUnits: readonly string[] = [], worldItemBag?: CurioBagSnapshot): CapacityTiers => ({
  ...(worldItemBag && { worldItemBag }),
  ...(trainingUnits.length && { trainingUnits: [...new Set(trainingUnits)] }),
  ...(externalActive > 0 && { externalActive }), stash: ownedCapacityTier(bag, 'stash'), carry: ownedCapacityTier(bag, 'carry'), backpack: ownedCapacityTier(bag, 'backpack'),
});

export function readCapacityTiers(value: unknown): CapacityTiers | undefined {
  if (!value || typeof value !== 'object' || !('stash' in value) || !('carry' in value) || !('backpack' in value)) return;
  const isTier = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= MAX_CAPACITY_TIER;
  if (!isTier(value.stash) || !isTier(value.carry) || !isTier(value.backpack)) return;
  const worldItemBag = 'worldItemBag' in value ? readCurioBagSnapshot(value.worldItemBag) : undefined;
  return { stash: value.stash, carry: value.carry, backpack: value.backpack, ...(worldItemBag && { worldItemBag }),
    ...('trainingUnits' in value && Array.isArray(value.trainingUnits) && value.trainingUnits.length <= 512 &&
      value.trainingUnits.every(unit => typeof unit === 'string' && /^[A-Za-z0-9-]{1,70}$/.test(unit)) && { trainingUnits: [...new Set(value.trainingUnits)] }),
    ...('externalActive' in value && typeof value.externalActive === 'number' && Number.isSafeInteger(value.externalActive) && value.externalActive > 0 && { externalActive: value.externalActive }) };
}

export const carrySlotsForBag = (bag: ItemBag) => BASE_CARRY_CAPACITY + ownedCapacityTier(bag, 'carry');
export const stashSlotsForTier = (tier: number) => STASH_CAPACITY_BY_TIER[tier] ?? BASE_STASH_CAPACITY;
export const backpackSlotsForBag = (bag: ItemBag) => BACKPACK_SLOTS + BACKPACK_COLUMNS * ownedCapacityTier(bag, 'backpack');
