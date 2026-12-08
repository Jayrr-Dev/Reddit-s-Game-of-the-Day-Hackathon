// ===================================================================
// USE BAG ACTIONS
// Drag to move or swap a stack. Tapping a bag cell only inspects it.
// Wearing jewelry stays on the Equipment tab.
// ===================================================================
import { useState } from 'react';
import {
  arrangeBag,
  canMoveBagCell,
  moveStack,
  placeStack,
  sortBackpack,
  type BagCell,
  type BagLayout,
} from '../../../../shared/game/bagLayout';
import { backpackSlotsForBag } from '../../../../shared/game/capacityUpgrades';
import { backpackStacks, stackKey, type InventoryOwner, type InventorySlot } from '../../../../shared/game/inventory';

// --- TYPES ---
/** A cell that can receive a dragged stack. */
export type BagTarget = { kind: 'cell'; cell: BagCell };
export type BagHandlers = {
  layout: BagLayout | undefined;
  onLayout: (layout: BagLayout) => void;
  onTrash: (stack: InventorySlot) => void;
  onBlockedMove?: () => void;
  allowRepack?: boolean;
};

// --- DROP ZONES ---
/** The attribute that marks a square as a drop zone for a dragged stack. */
export const BAG_ZONE_ATTRIBUTE = 'data-bag-zone';

/** Names a target as a drop-zone string, e.g. "cell:belt:2". */
export const zoneOf = (target: BagTarget): string =>
  `cell:${target.cell.area}:${target.cell.index}`;

/** Reads a drop-zone string back into a target. */
export const targetOf = (zone: string | null): BagTarget | null => {
  const [kind, a, b] = (zone ?? '').split(':');
  if (kind === 'cell' && (a === 'backpack' || a === 'belt')) return { kind: 'cell', cell: { area: a, index: Number(b) } };
  return null;
};

// --- HOOK ---
/** Selection, notices and every move the Inventory allows. */
export function useBagActions(owner: InventoryOwner, { layout, onLayout, onTrash, onBlockedMove, allowRepack = true }: BagHandlers) {
  const stacks = backpackStacks(owner);
  const keys = stacks.map(stackKey);
  const capacity = backpackSlotsForBag(owner.bag);
  const bag = arrangeBag(layout, keys, capacity);
  const [selectedKey, setSelectedKey] = useState<string | undefined>();
  const stackOf = (key: string | null | undefined) => stacks.find((stack) => stackKey(stack) === key);
  const selected = stackOf(selectedKey);

  /** Selects a stack, or clears the selection when it is tapped again. */
  const toggle = (key: string) => {
    setSelectedKey((current) => (current === key ? undefined : key));
  };

  /** Puts a stack into a bag cell, swapping with whatever is there. */
  const toCell = (stack: InventorySlot, cell: BagCell) => {
    const key = stackKey(stack);
    const from = (['backpack', 'belt'] as const).flatMap((area) =>
      bag[area].flatMap((k, index) => (k === key ? [{ area, index }] : [])))[0];
    if (!canMoveBagCell(from, cell, allowRepack)) {
      if (from?.area !== cell.area || from.index !== cell.index) onBlockedMove?.();
      return;
    }
    onLayout(from ? moveStack(bag, from, cell) : placeStack(bag, key, cell));
  };

  /** Moves a stack to a backpack or belt cell. */
  const drop = (stack: InventorySlot, target: BagTarget) => {
    toCell(stack, target.cell);
    setSelectedKey(undefined);
  };

  /** Inspect the tapped stack without changing the layout. */
  const tap = (heldKey: string | null) => {
    if (heldKey) return toggle(heldKey);
    setSelectedKey(undefined);
  };

  /** The dedicated trash button opens confirmation for the selected item. */
  const tapTrash = () => {
    if (selected?.isTrashable) onTrash(selected);
  };

  return {
    bag,
    capacity,
    allowRepack,
    stacks,
    selected,
    stackOf,
    tap,
    tapTrash,
    drop,
    /** Packs the backpack in list order: consumables, then jewelry. */
    sort: () => { if (allowRepack) onLayout(sortBackpack(bag, keys)); },
    /** Returns every stack from the belt and spreads the backpack back to its default order. */
    clear: () => { if (allowRepack) onLayout(arrangeBag(undefined, keys, capacity)); },
  };
}
