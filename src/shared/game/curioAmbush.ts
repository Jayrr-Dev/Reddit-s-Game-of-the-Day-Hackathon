// --- CURIO AMBUSH ---
// A Curio that turns into a fight. It reuses the side-route Skirmish builder, so every
// wave is a real lineup from the region's own roster at the region's power scale.
import { buildBranchSkirmish, type AreaBattle } from './conquestAreas.ts';
import { regionIndexOf } from './kingdom.ts';

// --- CONSTANTS ---
const AMBUSH_WAVE_NAME = 'Ambush';
const REGIONS_PER_WAVE_TIER = 3;
const MAX_AMBUSH_WAVES = 3;

/** Early regions send 1 wave, middle regions 2, late regions 3. */
export const curioAmbushWaveCount = (region: number) =>
  Math.min(MAX_AMBUSH_WAVES, 1 + Math.floor(region / REGIONS_PER_WAVE_TIER));

/** Build the ambush battle for this stop; each wave draws a different lineup. */
export function buildCurioAmbush(seed: number, stop: number): AreaBattle {
  const count = curioAmbushWaveCount(regionIndexOf(stop));
  const waves = Array.from({ length: count }, (_, wave) => ({
    ...buildBranchSkirmish(seed, stop, wave, true).waves[0]!,
    name: AMBUSH_WAVE_NAME,
  }));
  return { finish: 'elite', rooms: 0, secrets: 0, waves };
}
