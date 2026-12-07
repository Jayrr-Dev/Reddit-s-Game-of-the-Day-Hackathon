// ===================================================================
// BAG SWAP RULES
// One source of truth for the text that explains when items can move
// between the belt and the backpack (Inventory tab info dialog).
// ===================================================================

/** Dialog title for the belt info button. */
export const BAG_SWAP_RULES_TITLE = 'Swapping items';

/** One rule line: which part of the bag it covers, and what it allows. */
export type BagSwapRule = { area: string; rule: string };

/** The belt can be swapped on the road; the backpack only where you can rest. */
export const BAG_SWAP_RULES: readonly BagSwapRule[] = [
  { area: 'Belt', rule: 'Items here can be switched at any time while exploring the world.' },
  { area: 'Backpack', rule: 'Items in your backpack can only be switched or equipped at a rest spot or a building such as an Inn, Blacksmith or Shrine.' },
];
