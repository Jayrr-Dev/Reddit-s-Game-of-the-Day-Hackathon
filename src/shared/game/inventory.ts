// ===================================================================
// PLAYER INVENTORY
// Turns the player's saved profile into RPG bag sections. The screen only
// draws what this module returns, so new things to carry are added here.
// ===================================================================
import { BELT_SLOTS } from '../constants/game.ts';
import { arrangeBag, type BagLayout } from './bagLayout.ts';
import { backpackSlotsForBag, isCapacityUpgrade } from './capacityUpgrades.ts';
import { getCard, type CardId } from './cards.ts';
import type { CarryCard } from './carryCards.ts';
import { createCharacter, type CharacterState, type EquipmentSlot } from './character.ts';
import { ITEMS, itemQuantity, startingBag, type ItemBag, type ItemDef, type ItemId } from './items.ts';

// --- TYPES ---
/** What the inventory reads from the player's saved profile. */
export type InventoryOwner = {
  character: CharacterState;
  /** Consumables owned, saved on the server with the profile. */
  bag: ItemBag;
  carryCards?: readonly CarryCard[];
};
/** Fields every stack shares. */
type StackBase = {
  name: string;
  quantity: number;
  /** False for things the trash refuses. */
  isTrashable: boolean;
};
/** One owned stack. `kind` picks how the screen draws its icon and details. */
export type InventorySlot = StackBase & (
  | { kind: 'item'; id: ItemId; icon: ItemDef['icon']; description: string }
  | { kind: 'jewelry'; id: string; slot: EquipmentSlot; equipped: boolean }
  | { kind: 'card'; id: string; cardId: CardId; source: CarryCard['source'] }
);
export type InventorySection = { id: string; label: string; slots: InventorySlot[] };
/** One row of the inventory list: a section and how it reads the profile. */
type InventorySource = {
  id: string;
  label: string;
  slotsOf: (owner: InventoryOwner) => InventorySlot[];
};

// --- SOURCES ---
/** Lists consumables from the item list that the player has at least one of. */
const bagSlots = ({ bag }: InventoryOwner): InventorySlot[] =>
  ITEMS.filter((item) => itemQuantity(bag, item.id) > 0).map((item) => ({
    kind: 'item',
    id: item.id,
    name: item.name,
    quantity: itemQuantity(bag, item.id),
    icon: item.icon,
    description: item.description,
    isTrashable: !isCapacityUpgrade(item),
  }));

/** Lists rings and amulets the character owns, worn or not. */
const jewelrySlots = ({ character }: InventoryOwner): InventorySlot[] => {
  const { rings, amulet } = character.equipment;
  const worn = new Set([...rings, amulet].filter((id) => id !== null));
  return character.inventory.map((item) => ({
    kind: 'jewelry',
    id: item.id,
    name: item.name,
    quantity: 1,
    slot: item.slot,
    equipped: worn.has(item.id),
    isTrashable: true,
  }));
};

const carrySlots = ({ carryCards = [] }: InventoryOwner): InventorySlot[] =>
  carryCards.filter(card => !card.spent).map(card => ({
    kind: 'card', id: card.id, cardId: card.cardId, source: card.source,
    name: getCard(card.cardId).name, quantity: 1, isTrashable: false,
  }));

/**
 * THE INVENTORY LIST. Add a row here to give the bag a new section;
 * the Inventory tab draws every row without code changes.
 */
export const INVENTORY_SOURCES: readonly InventorySource[] = [
  { id: 'items', label: 'Items', slotsOf: (owner) => [...bagSlots(owner), ...jewelrySlots(owner), ...carrySlots(owner)] },
];

// --- BUILD ---
/** Reads every inventory source for one player. */
export const inventoryOf = (owner: InventoryOwner): InventorySection[] =>
  INVENTORY_SOURCES.map(({ id, label, slotsOf }) => ({ id, label, slots: slotsOf(owner) }));

/** Every owned stack in bag order. */
export const inventoryStacks = (owner: InventoryOwner): InventorySlot[] =>
  inventoryOf(owner).flatMap((section) => section.slots);

/** Equipped jewelry belongs to Equipment, not a backpack or belt cell. */
export const backpackStacks = (owner: InventoryOwner): InventorySlot[] =>
  inventoryStacks(owner).filter(slot => slot.kind !== 'jewelry' || !slot.equipped);

/** Owned, unequipped jewelry in belt order. Stale and duplicate cells are ignored. */
export function equipmentBeltOf(character: CharacterState, belt?: BagLayout['belt']): CharacterState['inventory'][number][] {
  const worn = new Set([...character.equipment.rings, character.equipment.amulet]);
  const remaining = new Map(character.inventory.filter(item => !worn.has(item.id)).map(item =>
    [stackKey({ kind: 'jewelry', id: item.id }), item]));
  return (belt ?? []).slice(0, BELT_SLOTS).flatMap(key => {
    const item = key === null ? undefined : remaining.get(key);
    if (!item || key === null) return [];
    remaining.delete(key);
    return [item];
  });
}

/** A stack's key is unique across kinds, since two kinds may share an id. */
export const stackKey = (slot: Pick<InventorySlot, 'kind' | 'id'>) => `${slot.kind}:${slot.id}`;

/** New stacks get the first free belt cell. Neither an old stack nor a quantity change is new loot. */
export function reconcileInventoryLayout(owner: InventoryOwner, saved?: BagLayout): BagLayout {
  const all = inventoryStacks(owner);
  const known = all.map(stackKey).sort();
  const previous = new Set(saved?.known ?? inventoryStacks({ character: createCharacter(), bag: startingBag() }).map(stackKey));
  const visible = all.filter(slot => slot.kind !== 'jewelry' || !slot.equipped);
  const beltFirst = new Set(visible.filter(slot => !previous.has(stackKey(slot)) &&
    (slot.kind !== 'item' || slot.isTrashable)).map(stackKey));
  const result = arrangeBag(saved, visible.map(stackKey), backpackSlotsForBag(owner.bag), beltFirst);
  // Remember where equipped jewelry sat, without counting it as a visible belt item.
  const worn = new Set(all.filter(slot => slot.kind === 'jewelry' && slot.equipped).map(stackKey));
  const seen = new Set<string>();
  for (const area of ['belt', 'backpack'] as const) {
    for (let i = 0; i < result[area].length; i++) {
      const key = saved?.[area][i];
      if (result[area][i] === null && key && worn.has(key) && !seen.has(key)) {
        result[area][i] = key;
        seen.add(key);
      }
    }
  }
  return { ...result, known };
}
