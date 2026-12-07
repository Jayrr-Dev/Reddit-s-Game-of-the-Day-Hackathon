import type { SandboxScenario } from './sandbox.ts';
import { getCatalogHero } from './heroes.ts';
import { CAMPAIGN_REGION_NAMES } from './regionBalance.ts';
import { trainingUnitRegion } from './trainingUnitCatalog.ts';
import { isBossScenario, lineupPowerOf } from './scenarioDifficulty.ts';

const PRACTICE_LINEUPS = new Set(['squireArmy', 'mixedRows', 'archers', 'tankWall', 'elites', 'champion', 'ballista',
  // Copies of Toll Watch / Banner Retinue that pushed the Lowlands over its quota.
  'gateWatch', 'bridgeRetinue']);

/** Boss escorts follow their boss. Regular lineups need one shared region. */
export function trainingScenarioRegion(scenario: SandboxScenario): number | undefined {
  if (scenario.region !== undefined) return scenario.region;
  if (PRACTICE_LINEUPS.has(scenario.id)) return undefined;
  const lead = scenario.leadHeroId ?? scenario.heroIds[0];
  if (lead === undefined) return undefined;
  const region = trainingUnitRegion(lead);
  if (getCatalogHero(lead).tier === 'boss' || scenario.heroIds.length === 1) return region;
  return region !== undefined && scenario.heroIds.every(id => trainingUnitRegion(id) === region)
    ? region
    : undefined;
}

/** List each preset once, in campaign order, with no invented regions. */
export function groupTrainingScenariosByRegion(scenarios: readonly SandboxScenario[]) {
  const groups = CAMPAIGN_REGION_NAMES.map((label, index) => ({
    id: 'region-' + index, label, scenarios: [] as SandboxScenario[],
  }));
  const playtest = { id: 'playtest', label: 'Playtest', scenarios: [] as SandboxScenario[] };
  const other = { id: 'practice', label: 'General Practice', scenarios: [] as SandboxScenario[] };
  for (const scenario of scenarios) {
    if (scenario.adminOnly) { playtest.scenarios.push(scenario); continue; }
    const region = trainingScenarioRegion(scenario);
    const group = region === undefined ? other : groups[region] ?? other;
    group.scenarios.push(scenario);
  }
  for (const [region, group] of groups.entries()) group.scenarios = sortByDifficulty(group.scenarios, region);
  return [playtest, ...groups, other].filter(group => group.scenarios.length > 0);
}

/** Easiest lineup first; bosses keep their order at the end of the region. */
function sortByDifficulty(scenarios: readonly SandboxScenario[], region: number): SandboxScenario[] {
  const lineups = scenarios.filter(scenario => !isBossScenario(scenario))
    .map(scenario => ({ scenario, power: lineupPowerOf(scenario, region) }))
    .sort((a, b) => a.power - b.power).map(entry => entry.scenario);
  return [...lineups, ...scenarios.filter(isBossScenario)];
}
