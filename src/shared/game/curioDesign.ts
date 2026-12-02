import { hashSeed, shuffle } from './rng.ts';

export const CURIO_DESIGNS = ['statue', 'building', 'abandoned-building', 'ruins', 'rocks', 'tree', 'obelisk', 'altar', 'cave'] as const;
export type CurioDesign = typeof CURIO_DESIGNS[number];

/** A separate visual seed means artwork changes never affect encounters or loot. */
export function curioDesigns(seed: string, ids: readonly string[]): ReadonlyMap<string, CurioDesign> {
  const [designs] = shuffle(hashSeed('curio-art:' + seed), CURIO_DESIGNS);
  return new Map([...new Set(ids)].sort().map((id, index) => [id, designs[index % designs.length]!]));
}
