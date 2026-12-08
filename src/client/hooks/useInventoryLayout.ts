import { useLayoutEffect, useRef } from 'react';
import { isBagLayout, type BagLayout } from '../../shared/game/bagLayout';
import { layoutAfterEquipmentChange, reconcileInventoryLayout, type InventoryOwner } from '../../shared/game/inventory';

/** Reconcile once per owned stack change, not per visit to the Inventory tab. */
export function useInventoryLayout(owner: InventoryOwner, saved: BagLayout | undefined, ready: boolean, save: (layout: BagLayout) => void) {
  const layout = ready ? reconcileInventoryLayout(owner, saved) : saved;
  const previous = useRef<InventoryOwner['character'] | undefined>(undefined);
  useLayoutEffect(() => {
    if (!ready) return;
    const before = previous.current;
    previous.current = owner.character;
    const planned = before && saved ? layoutAfterEquipmentChange(owner, saved, before) : saved;
    const next = planned === saved ? layout : reconcileInventoryLayout(owner, planned);
    if (next && isBagLayout(next) && JSON.stringify(next) !== JSON.stringify(saved)) save(next);
  }, [ready, owner, layout, save, saved]);
  const onLayout = (next: BagLayout) => save({ ...next, ...(layout?.known && { known: layout.known }) });
  return { layout, onLayout } as const;
}
