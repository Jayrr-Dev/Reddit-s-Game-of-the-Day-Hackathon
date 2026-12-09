/** Help for each inventory area. Keep the rules close to the relevant controls. */
export const BAG_AREA_HELP = {
  belt: {
    title: 'Belt',
    rules: [
      'New loot fills the **Belt** first.',
      '**On the road**, rearrange and equip from the Belt only.',
    ],
  },
  backpack: {
    title: 'Backpack',
    rules: [
      'Stores new loot when the **Belt** is full.',
      '**Repack** at a rest site, inn, shop, or shrine.',
      '**Overflow** is lost after the run.',
    ],
  },
} as const;
