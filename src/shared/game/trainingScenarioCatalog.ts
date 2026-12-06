import type { SandboxScenario } from './sandbox.ts';
import { getCatalogHero } from './heroes.ts';
import { CAMPAIGN_REGION_NAMES } from './regionBalance.ts';
import { trainingUnitRegion } from './trainingUnitCatalog.ts';

const PRACTICE_LINEUPS = new Set(['squireArmy', 'mixedRows', 'archers', 'tankWall', 'elites', 'champion', 'ballista']);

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
  return [playtest, ...groups, other].filter(group => group.scenarios.length > 0);
}
