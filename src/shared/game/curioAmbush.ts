// --- CURIO AMBUSH ---
// A Curio that turns into a fight of 1 to 3 waves. Every wave is one of the scenarios
// this region already offers, at the same power share as a side-route Skirmish.
import { tunedRegionalWave, type AreaBattle } from './conquestAreas.ts';
import { regionIndexOf } from './kingdom.ts';
import { regionBalanceOf } from './regionBalance.ts';
import { REGIONAL_SCENARIOS } from './regionalScenarios.ts';
import { nextInt, pickDistinct } from './rng.ts';

// --- CONSTANTS ---
export const MIN_AMBUSH_WAVES = 1;
export const MAX_AMBUSH_WAVES = 3;
/** Same share of the region's scale that a side-route Skirmish wave uses. */
const AMBUSH_POWER_SHARE = 0.3;

/** Every scenario offered in a region, base and veteran lineups alike. */
export const regionScenarios = (region: number) =>
  REGIONAL_SCENARIOS.filter((scenario) => scenario.region === region);

/** Build the ambush: roll 1 to 3 waves, each a different scenario from this region. */
export function buildCurioAmbush(seed: number, stop: number): AreaBattle {
  const region = regionIndexOf(stop);
  const [extraWaves, next] = nextInt(
    seed,
    MAX_AMBUSH_WAVES - MIN_AMBUSH_WAVES + 1
  );
  const [scenarios] = pickDistinct(
    next,
    regionScenarios(region),
    MIN_AMBUSH_WAVES + extraWaves
  );
  const power = regionBalanceOf(region).scale * AMBUSH_POWER_SHARE;
  const waves = scenarios.map((scenario) =>
    tunedRegionalWave(scenario.name, scenario.heroIds, power)
  );
  return { finish: 'elite', rooms: 0, secrets: 0, waves };
}
