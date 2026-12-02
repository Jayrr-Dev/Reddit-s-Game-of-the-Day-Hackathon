import { hashSeed, shuffle } from './rng.ts';
import { EARLY_CURIO_POOLS } from './curioRegionalEarly.ts';
import { MIDDLE_CURIO_POOLS } from './curioRegionalMiddle.ts';
import { LATE_CURIO_POOLS } from './curioRegionalLate.ts';

export const CURIO_DESIGNS = ['statue', 'building', 'abandoned-building', 'ruins', 'rocks', 'tree', 'obelisk', 'altar', 'cave'] as const;
export const INDOOR_CURIO_POOLS = {
  castle: ['empty-throne', 'royal-standard', 'armour-stand', 'sealed-sarcophagus', 'ceremonial-gong'],
  building: ['hidden-bookcase', 'alchemists-bench', 'shuttered-mirror', 'candle-shrine'],
} as const;
export const REGIONAL_CURIO_POOLS = { ...EARLY_CURIO_POOLS, ...MIDDLE_CURIO_POOLS, ...LATE_CURIO_POOLS };
export type OutdoorCurioDesign = typeof CURIO_DESIGNS[number];
export type IndoorCurioDesign = typeof INDOOR_CURIO_POOLS[keyof typeof INDOOR_CURIO_POOLS][number];
export type RegionalCurioDesign = typeof REGIONAL_CURIO_POOLS[keyof typeof REGIONAL_CURIO_POOLS][number];
export type CurioDesign = OutdoorCurioDesign | IndoorCurioDesign | RegionalCurioDesign;
export type CurioSetting = keyof typeof INDOOR_CURIO_POOLS | 'outdoor';

const CASTLE_INTERIORS = new Set(['Castle Gates', 'Royal Court', 'Throne Hall', 'Desert Palace', 'Dungeon']);
const BUILDING_INTERIORS = new Set(['Monastery', 'Cathedral Nave', 'Dwarf Forge Hall', 'Gilded Vault']);

/** Use the physical map, not the boss or city category; a city square is still outdoors. */
export function curioSetting(map: string): CurioSetting {
  if (CASTLE_INTERIORS.has(map)) return 'castle';
  if (BUILDING_INTERIORS.has(map)) return 'building';
  return 'outdoor';
}

/** Use a regional signature first, then mix in familiar outdoor landmarks. */
function shuffledPool(seed: string, setting: CurioSetting, region?: number): readonly CurioDesign[] {
  const rng = hashSeed('curio-art:' + seed);
  if (setting !== 'outdoor') return shuffle(rng, INDOOR_CURIO_POOLS[setting])[0];
  const regional: readonly RegionalCurioDesign[] | undefined = (REGIONAL_CURIO_POOLS as Partial<Record<number, readonly RegionalCurioDesign[]>>)[region ?? -1];
  if (!regional) return shuffle(rng, CURIO_DESIGNS)[0];
  const [[signature, ...otherRegional], next] = shuffle(rng, regional);
  return [signature!, ...shuffle<CurioDesign>(next, [...CURIO_DESIGNS, ...otherRegional])[0]];
}

/** A separate visual seed means artwork changes never affect encounters or loot. */
export function curioDesigns(seed: string, ids: readonly string[], setting: CurioSetting = 'outdoor', region?: number): ReadonlyMap<string, CurioDesign> {
  const designs = shuffledPool(seed, setting, region);
  return new Map([...new Set(ids)].sort().map((id, index) => [id, designs[index % designs.length]!]));
}
