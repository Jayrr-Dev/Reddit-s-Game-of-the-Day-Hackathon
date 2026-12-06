/** Illustrated landmarks for the first three campaign regions. */
export const EARLY_CURIO_POOLS = {
  0: ['lowlands-windmill', 'lowlands-sun-fountain', 'lowlands-scarecrow'],
  1: ['glacier-frostbell', 'glacier-icebound-sled', 'glacier-crystal-cairn'],
  2: ['wilds-mooncap-ring', 'wilds-root-arch', 'wilds-moth-lantern'],
} as const;

export type EarlyCurioDesign = typeof EARLY_CURIO_POOLS[keyof typeof EARLY_CURIO_POOLS][number];
