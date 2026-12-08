import { useEffect } from 'react';
import { isBagLayout, type BagLayout } from '../../shared/game/bagLayout';
import { reconcileInventoryLayout, type InventoryOwner } from '../../shared/game/inventory';

/** Reconcile once per owned stack change, not per visit to the Inventory tab. */
export function useInventoryLayout(owner: InventoryOwner, saved: BagLayout | undefined, ready: boolean, save: (layout: BagLayout) => void) {
  const layout = ready ? reconcileInventoryLayout(owner, saved) : saved;
  useEffect(() => {
    if (ready && layout && isBagLayout(layout) && JSON.stringify(layout) !== JSON.stringify(saved)) save(layout);
  }, [ready, layout, save, saved]);
  const onLayout = (next: BagLayout) => save({ ...next, ...(layout?.known && { known: layout.known }) });
  return { layout, onLayout } as const;
}
