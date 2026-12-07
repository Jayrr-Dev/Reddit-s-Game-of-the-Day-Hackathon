import { scenarioPowerOf } from '../balance/unitPower.ts';
import { getCatalogHero } from './heroes.ts';
import { REGIONAL_SCENARIO_POOLS } from './regionalScenarios.ts';
import type { SandboxScenario } from './sandbox.ts';

// --- TYPES ---
export type ScenarioDifficulty = 'easy' | 'normal' | 'hard' | 'challenging' | 'impossible';

// --- DIFFICULTY TABLE ---
/**
 * One rule for every region (Sam, 2026-12-07): a lineup's power divided by
 * its region's baseline. `below` is the exclusive upper bound of each band;
 * the colors follow card rarity (common grey to legendary orange).
 */
export const SCENARIO_DIFFICULTY = [
  { id: 'easy', label: 'Easy', below: 1.5, color: '#b8bcc4' },
  { id: 'normal', label: 'Normal', below: 3, color: '#5fcf6a' },
  { id: 'hard', label: 'Hard', below: 5, color: '#4ea3ff' },
  { id: 'challenging', label: 'Challenging', below: 8, color: '#b46bff' },
  { id: 'impossible', label: 'Impossible', below: Infinity, color: '#ff8a2a' },
] as const satisfies readonly { id: ScenarioDifficulty; label: string; below: number; color: string }[];

// --- POWER ---
/** A lineup's estimated power with its region's stat tuning. */
export const lineupPowerOf = (scenario: Pick<SandboxScenario, 'heroIds'>, region: number): number =>
  scenarioPowerOf(scenario.heroIds, undefined, region).power;

/**
 * The region's yardstick: the average power of its two original Easy
 * lineups (the first two regional skirmishes), so "Easy" means the same
 * share of effort in every region however strong its units are.
 */
const regionBaseline = (region: number): number | undefined => {
  const easy = REGIONAL_SCENARIO_POOLS[region]?.slice(0, 2) ?? [];
  if (easy.length === 0) return undefined;
  return easy.reduce((sum, scenario) => sum + lineupPowerOf(scenario, region), 0) / easy.length;
};

// --- LABEL ---
/** True when a boss leads the lineup: bosses get a Boss label, not a difficulty. */
export const isBossScenario = (scenario: Pick<SandboxScenario, 'heroIds'>): boolean =>
  scenario.heroIds.some(id => getCatalogHero(id).tier === 'boss');

/**
 * Boss Support bands, measured against the lead boss fighting alone
 * (a region's Easy lineups mean nothing next to a boss).
 */
const BOSS_SUPPORT_BANDS = [
  { ratio: 2, id: 'hard' }, { ratio: 4, id: 'challenging' }, { ratio: Infinity, id: 'impossible' },
] as const;

/** The band of a boss-led lineup: its power over the lead boss's solo power. */
function bossSupportDifficultyOf(scenario: Pick<SandboxScenario, 'heroIds'>, region: number) {
  const [lead] = scenario.heroIds;
  if (lead === undefined) return undefined;
  const ratio = lineupPowerOf(scenario, region) / lineupPowerOf({ heroIds: [lead] }, region);
  const id = BOSS_SUPPORT_BANDS.find(band => ratio < band.ratio)!.id;
  return SCENARIO_DIFFICULTY.find(band => band.id === id)!;
}

/** The difficulty band of a lineup, or undefined for solo bosses and unregioned presets. */
export function scenarioDifficultyOf(scenario: Pick<SandboxScenario, 'heroIds' | 'section'>, region: number | undefined) {
  if (region === undefined) return undefined;
  if (scenario.section === 'bossSupport') return bossSupportDifficultyOf(scenario, region);
  if (isBossScenario(scenario)) return undefined;
  const baseline = regionBaseline(region);
  if (!baseline) return undefined;
  const ratio = lineupPowerOf(scenario, region) / baseline;
  return SCENARIO_DIFFICULTY.find(band => ratio < band.below)!;
}
