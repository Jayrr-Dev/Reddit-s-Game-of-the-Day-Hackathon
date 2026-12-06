export const LATE_CURIO_POOLS = {
  6: ['dawnfire-sundial', 'dawnfire-kiln', 'dawnfire-cistern'],
  7: ['eclipse-gate', 'eclipse-mirrors', 'eclipse-meteor'],
  8: ['summit-vane', 'summit-bridge', 'summit-harp'],
} as const;

export type LateCurioDesign = typeof LATE_CURIO_POOLS[keyof typeof LATE_CURIO_POOLS][number];
