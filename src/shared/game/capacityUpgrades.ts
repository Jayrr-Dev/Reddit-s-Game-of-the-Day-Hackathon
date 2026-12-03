import { BACKPACK_COLUMNS, BACKPACK_SLOTS } from '../constants/game.ts';
import { ITEMS, itemQuantity, type ItemBag, type ItemDef } from './items.ts';

export const BASE_STASH_CAPACITY = 1;
export const BASE_CARRY_CAPACITY = 4;
const STASH_CAPACITY_BY_TIER = [BASE_STASH_CAPACITY, 4, 8, 16] as const;
export const MAX_CAPACITY_TIER = 3;
export const MAX_STASH_CAPACITY = STASH_CAPACITY_BY_TIER[MAX_CAPACITY_TIER];

export type CapacityUpgrade = Extract<ItemDef, { kind: 'capacity' }>;
export const isCapacityUpgrade = (item: ItemDef): item is CapacityUpgrade => 'kind' in item && item.kind === 'capacity';
export const CAPACITY_UPGRADES = ITEMS.filter(isCapacityUpgrade);

/** The highest unlocked tier wins; upgrades never stack with lower copies. */
export function ownedCapacityTier(bag: ItemBag, kind: CapacityUpgrade['upgrade']): number {
  return CAPACITY_UPGRADES.reduce((best, item) => item.upgrade === kind && itemQuantity(bag, item.id) > 0 ? Math.max(best, item.tier) : best, 0);
}

export type CapacityTiers = Record<CapacityUpgrade['upgrade'], number> & { externalActive?: number; trainingUnits?: readonly string[] };
export type CapacityUpgradeId = CapacityUpgrade['id'];
export const capacityTiersForBag = (bag: ItemBag, externalActive = 0, trainingUnits: readonly string[] = []): CapacityTiers => ({
  ...(trainingUnits.length && { trainingUnits: [...new Set(trainingUnits)] }),
  ...(externalActive > 0 && { externalActive }), stash: ownedCapacityTier(bag, 'stash'), carry: ownedCapacityTier(bag, 'carry'), backpack: ownedCapacityTier(bag, 'backpack'),
});

export function readCapacityTiers(value: unknown): CapacityTiers | undefined {
  if (!value || typeof value !== 'object' || !('stash' in value) || !('carry' in value) || !('backpack' in value)) return;
  const isTier = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= MAX_CAPACITY_TIER;
  if (!isTier(value.stash) || !isTier(value.carry) || !isTier(value.backpack)) return;
  return { stash: value.stash, carry: value.carry, backpack: value.backpack,
    ...('trainingUnits' in value && Array.isArray(value.trainingUnits) && value.trainingUnits.length <= 512 &&
      value.trainingUnits.every(unit => typeof unit === 'string' && /^[A-Za-z0-9-]{1,70}$/.test(unit)) && { trainingUnits: [...new Set(value.trainingUnits)] }),
    ...('externalActive' in value && typeof value.externalActive === 'number' && Number.isSafeInteger(value.externalActive) && value.externalActive > 0 && { externalActive: value.externalActive }) };
}

export const carrySlotsForBag = (bag: ItemBag) => BASE_CARRY_CAPACITY + ownedCapacityTier(bag, 'carry');
export const stashSlotsForTier = (tier: number) => STASH_CAPACITY_BY_TIER[tier] ?? BASE_STASH_CAPACITY;
export const backpackSlotsForBag = (bag: ItemBag) => BACKPACK_SLOTS + BACKPACK_COLUMNS * ownedCapacityTier(bag, 'backpack');
