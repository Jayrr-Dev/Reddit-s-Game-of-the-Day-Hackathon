/** Atlas landmarks native to the middle three campaign regions. */
export const MIDDLE_CURIO_POOLS = {
  3: ['reach-bell', 'reach-triptych', 'reach-pilgrim-column'],
  4: ['dominion-ore-cart', 'dominion-steam-vent', 'dominion-lift-wheel'],
  5: ['astral-sighting-scope', 'astral-armillary', 'astral-fallen-star'],
} as const;

export type MiddleCurioDesign = (typeof MIDDLE_CURIO_POOLS)[keyof typeof MIDDLE_CURIO_POOLS][number];
