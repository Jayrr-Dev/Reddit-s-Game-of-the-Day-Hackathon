// ===================================================================
// BAG SWAP RULES
// One source of truth for the text that explains when items can move
// between the belt and the backpack (Inventory tab info dialog).
// ===================================================================

/** Dialog title for the belt info button. */
export const BAG_SWAP_RULES_TITLE = 'Swapping items';

/** Place the loot rule first, followed by what the player can do in each location. */
export const BAG_SWAP_RULES = [
  '**New loot:** Fills open **Belt** slots first, then goes into the **Backpack**.',
  '**Backpack full:** Extra items go into overflow rows.',
  '**On the road:** Rearrange only **Belt** slots. Equip jewelry from the **Belt**.',
  '**At a safe stop:** Repack the **Backpack** at a rest site, inn, shop, or shrine.',
] as const;
