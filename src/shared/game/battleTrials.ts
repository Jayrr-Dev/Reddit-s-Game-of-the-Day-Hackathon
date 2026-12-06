// ===================================================================
// BATTLE TRIALS
// Challenge, Gauntlet and Siege: harder side-lane fights (Sam, 2026-12-06).
// Every unit comes from the region's own roster, because per-region stat
// tuning only covers those units; a Lowlands Officer dropped into a later
// region would fight with untuned, far weaker stats.
// ===================================================================
import {
  BATTLE_TRIAL_FIRST_STOP, BATTLE_TRIAL_LANE_PERCENT, BATTLE_TRIAL_NAMES, BATTLE_TRIALS, BATTLE_TRIALS_CONQUEST_VERSION,
  CHALLENGE_OFFICER_SUPPORT_WEIGHTS, CITY_TRIAL_PERCENT, CITY_TRIALS_CONQUEST_VERSION, SIEGE_COMMAND_CONQUEST_VERSION, SIEGE_ELITE_WAVE, SIEGE_ENGINE_CONQUEST_VERSION, SIEGE_SECOND_OFFICER_PERCENT, TRIAL_COMMANDER_SUPPORT, VARIED_LANE_FIGHTS_CONQUEST_VERSION, type BattleTrial,
} from '../constants/battleTrials.ts';
import { REGIONAL_LINEUPS, regionalWave, type AreaBattle, type Wave } from './conquestAreas.ts';
import { CONQUEST_SCENARIOS } from './conquestScenarios.ts';
import { CITY_OBSTACLES_CONQUEST_VERSION } from '../constants/cityObstacles.ts';
import { withCityObstacles } from './obstacles.ts';
import { getHero, REGIONAL_UNIT_IDS, type HeroId } from './heroes.ts';
import { regionIndexOf, stopSeed } from './kingdom.ts';
import { pickRegionalScenario, type RegionalScenarioTier } from './regionalScenarios.ts';
import { nextInt, pickOne, pickWeighted, type RngState } from './rng.ts';

// --- TYPES ---
type CommanderRank = 'officer' | 'elite';
/** One wave of a trial: a regional scenario of some size, or a commander wave ('leader' = Officer or Elite). */
type TrialWavePlan = RegionalScenarioTier | 'leader' | 'elite-commander' | 'officer-commander';

// --- UNIT POOLS ---
/** Officers that belong to each region (Lowlands' two banded Officers, the Wilds' beasts, Apollyon). */
const REGION_OFFICERS: readonly (readonly HeroId[])[] = [
  ['holt', 'lysa'], [], ['ivoryWerewolf', 'wolfCentaur'], [], [], [], [], [], ['apollyonSeraph'],
];
/** Before v93 the Dwarf Cannon (a siege engine) never led; Sam counts siege engines as Elites, so now it can. */
const LEGACY_NOT_COMMANDERS = new Set<HeroId>(['dwarfCannon']);

/** A region's roster units of one tier, without duplicates. */
function rosterOfTier(region: number, tier: 'grunt' | 'elite', siegeLeads = false): HeroId[] {
  const roster = REGIONAL_UNIT_IDS[region] ?? REGIONAL_UNIT_IDS[0]!;
  const ids: HeroId[] = Object.values(roster).flat();
  return [...new Set(ids)].filter(id => getHero(id).tier === tier && (siegeLeads || !LEGACY_NOT_COMMANDERS.has(id)));
}

/** Officers of a region. */
const officersOf = (region: number): readonly HeroId[] => REGION_OFFICERS[region] ?? [];

// --- COMMANDERS ---
/**
 * The commander slot of a wave. An Officer rank in a region without an
 * Officer is filled by two Elites, since an Officer is worth about two
 * Elites on the power bands (0.5 vs 0.23 of a hero). An Elite rank in a
 * region without Elites (the Lowlands) takes an Officer.
 */
function commanderOf(region: number, rank: CommanderRank, rng: RngState, siegeLeads = false): HeroId[] {
  const officers = officersOf(region);
  const elites = rosterOfTier(region, 'elite', siegeLeads);
  if (rank === 'officer' && officers.length) return [pickOne(rng, officers)[0]];
  if (rank === 'officer' && elites.length) {
    const [first, next] = pickOne(rng, elites);
    return [first, pickOne(next, elites)[0]];
  }
  if (elites.length) return [pickOne(rng, elites)[0]];
  return [pickOne(rng, officers.length ? officers : rosterOfTier(region, 'grunt'))[0]];
}

/** The rank a Challenge or Gauntlet leader takes: either, seeded, when the region has both. */
function leaderRank(region: number, rng: RngState, siegeLeads = false): CommanderRank {
  const hasOfficer = officersOf(region).length > 0;
  const hasElite = rosterOfTier(region, 'elite', siegeLeads).length > 0;
  if (hasOfficer && hasElite) return nextInt(rng, 2)[0] ? 'officer' : 'elite';
  return hasOfficer ? 'officer' : 'elite';
}

/** Grunts from the region's roster that stand beside a commander. */
function supportOf(region: number, count: number, rng: RngState): HeroId[] {
  const grunts = rosterOfTier(region, 'grunt');
  return Array.from({ length: count }, (_, index) => pickOne(rng + 7919 * (index + 1), grunts)[0]);
}

/** A commander wave; unit stats come from the region tuning, so might stays 1. */
function commanderWave(name: string, region: number, rank: CommanderRank, support: number, rng: RngState, siegeLeads = false): Wave {
  return { name, heroIds: [...commanderOf(region, rank, rng, siegeLeads), ...supportOf(region, support, rng + 104729)], might: 1 };
}

/** The siege engine each region rolls out: Dominion's own Dwarf Cannon, the Ballista everywhere else. */
const siegeEngineOf = (region: number): HeroId => region === 4 ? 'dwarfCannon' : 'ballista';

/**
 * A v93 Siege's last wave: an Officer plus a second leader (another Officer 35%
 * of the time where the region has one, else an Elite), with support; from v94 one
 * grunt gives way to the region's siege engine. Regions
 * without Officers fill the Officer slot with two Elites, so that wave holds three.
 */
function siegeCommandWave(name: string, region: number, rng: RngState, withEngine = false): Wave {
  const second: CommanderRank = officersOf(region).length && (!rosterOfTier(region, 'elite', true).length || nextInt(rng + 61, 100)[0] < SIEGE_SECOND_OFFICER_PERCENT)
    ? 'officer' : 'elite';
  const leaders = [...commanderOf(region, 'officer', rng, true), ...commanderOf(region, second, rng + 3571, true)];
  // From v94 a siege engine takes one grunt's place (unless a leader already is one), so the wave keeps its size.
  const engine = siegeEngineOf(region);
  const addsEngine = withEngine && !leaders.includes(engine);
  const support = supportOf(region, TRIAL_COMMANDER_SUPPORT - Number(addsEngine), rng + 104729);
  return { name, heroIds: [...leaders, ...(addsEngine ? [engine] : []), ...support], might: 1 };
}

// --- ORDINARY WAVES ---
/** Unit count of the fallback lineup for each scenario tier. */
const TIER_SIZE: Readonly<Record<RegionalScenarioTier, number>> = { skirmish: 2, standard: 3, elite: 4 };

/** A regional scenario of the given size, or a roster lineup of that size when none is left. */
function scenarioWave(name: string, region: number, tier: RegionalScenarioTier, rng: RngState, used: Set<string>): Wave {
  const preset = pickRegionalScenario(region, rng, tier, true, used);
  if (preset) {
    used.add(preset.id);
    return { name, heroIds: preset.heroIds, might: 1 };
  }
  const lineups = REGIONAL_LINEUPS.filter(lineup => lineup.roles.length === TIER_SIZE[tier]);
  return { ...regionalWave(pickOne(rng, lineups)[0], region, rng, 1), name, might: 1 };
}

// --- PLANS ---
/** Siege: scenarios grow from pairs to four-unit packs; an Elite commands wave 5 and an Officer wave 10. */
const SIEGE_PLAN: readonly TrialWavePlan[] = (['skirmish', 'skirmish', 'standard', 'standard', 'standard', 'standard', 'standard', 'elite', 'elite', 'officer-commander'] as const)
  .map((plan, index): TrialWavePlan => index === SIEGE_ELITE_WAVE - 1 ? 'elite-commander' : plan);
/** Wave plans per trial. */
const TRIAL_PLANS: Readonly<Record<BattleTrial, readonly TrialWavePlan[]>> = {
  challenge: ['leader'],
  gauntlet: ['skirmish', 'skirmish', 'standard', 'standard', 'leader'],
  siege: SIEGE_PLAN,
};

/** City trials step every scenario wave up one size: pairs become trios, trios four-unit packs. */
const STRONGER_TIER: Readonly<Record<RegionalScenarioTier, RegionalScenarioTier>> = { skirmish: 'standard', standard: 'elite', elite: 'elite' };
/** A city Challenge Officer always brings at least one guard (weights for 1 or 2). */
const STRONGER_CHALLENGE_SUPPORT_WEIGHTS = [0, 55, 45] as const;

/** Builds the seeded waves of one trial at a stop; `stronger` is the city version (bigger packs, guarded Officers). */
export function buildTrialBattle(trial: BattleTrial, stop: number, rng: RngState, version = 0, stronger = false): AreaBattle {
  const region = regionIndexOf(stop);
  const siegeLeads = version >= SIEGE_COMMAND_CONQUEST_VERSION;
  const supportWeights = stronger ? STRONGER_CHALLENGE_SUPPORT_WEIGHTS : CHALLENGE_OFFICER_SUPPORT_WEIGHTS;
  const name = BATTLE_TRIAL_NAMES[trial];
  const used = new Set<string>();
  const waves = TRIAL_PLANS[trial].map((plan, index): Wave => {
    const seed = rng + 15485863 * (index + 1);
    if (plan === 'leader') {
      const rank = leaderRank(region, seed, siegeLeads);
      const support = trial === 'challenge' && rank === 'officer'
        ? pickWeighted(seed + 31, supportWeights.map((weight, item) => ({ item, weight })).filter(({ weight }) => weight > 0))[0]
        : TRIAL_COMMANDER_SUPPORT;
      return commanderWave(name, region, rank, support, seed, siegeLeads);
    }
    if (plan === 'officer-commander') return siegeLeads ? siegeCommandWave(name, region, seed, version >= SIEGE_ENGINE_CONQUEST_VERSION) : commanderWave(name, region, 'officer', TRIAL_COMMANDER_SUPPORT, seed);
    if (plan === 'elite-commander') return commanderWave(name, region, 'elite', TRIAL_COMMANDER_SUPPORT, seed, siegeLeads);
    return scenarioWave(name, region, stronger ? STRONGER_TIER[plan] : plan, seed, used);
  });
  return { finish: 'elite', rooms: 0, secrets: 0, trial, waves };
}

// --- LANE ROLL ---
/** Offset so the type roll never reuses the draws that built the Skirmish. */
const TRIAL_ROLL_OFFSET = 7_368_787;
/** Offset so the obstacle roll never reuses the trial's draws. */
const OBSTACLE_ROLL_OFFSET = 4_211_903;

/** A city fight's trial: always one, weighted toward the bigger ones. */
function cityTrialOf(rng: RngState): BattleTrial {
  let [roll] = nextInt(rng, 100);
  return BATTLE_TRIALS.find(trial => (roll -= CITY_TRIAL_PERCENT[trial]) < 0) ?? 'gauntlet';
}

/** True when a city map of this run uses v96 city trials. */
const isCityTrialRun = (city: boolean, version: number) => city && version >= CITY_TRIALS_CONQUEST_VERSION;

/** A side fight after the first area: a seeded Challenge, Gauntlet or Siege, else the given Skirmish. Cities from v96 always roll a stronger trial. */
export type LaneBattleRoll = { rowSeed: RngState; room: number; direct?: boolean };
const OPENING_GUARDS = ['skirmish', 'patrol', 'ambush', 'skirmish', 'challenge', 'patrol'] as const;

/** One small fight on each first-area side lane. The direct route stays a basic skirmish. */
function openingGuardFight(lane: LaneBattleRoll, rng: RngState, skirmish: () => AreaBattle): AreaBattle {
  const index = (lane.room + nextInt(lane.rowSeed, OPENING_GUARDS.length)[0]) % OPENING_GUARDS.length;
  const type = OPENING_GUARDS[index];
  if (lane.direct || type === 'skirmish' || !type) return skirmish();
  if (type === 'challenge') {
    // A solo local officer, with standard Challenge rewards but no early support mobs.
    return { finish: 'elite', rooms: 0, secrets: 0, trial: type,
      waves: [commanderWave(BATTLE_TRIAL_NAMES[type], 0, 'officer', 0, rng)] };
  }
  const scenario = type === 'patrol' ? CONQUEST_SCENARIOS.roadPatrol : CONQUEST_SCENARIOS.sideStreetAmbush;
  return { finish: 'elite', rooms: 0, secrets: 0, openingGuard: type,
    waves: [{ name: type === 'patrol' ? 'Patrol' : 'Ambush', heroIds: scenario.heroIds, might: 1 }] };
}

/** Preview labels and combat use the same row seed; each slot has its own fixed roll. */
export function sideFight(stop: number, version: number, rng: RngState, skirmish: () => AreaBattle, city = false, lane?: LaneBattleRoll): AreaBattle {
  if (isCityTrialRun(city, version)) {
    const fight = buildTrialBattle(cityTrialOf(rng + TRIAL_ROLL_OFFSET), stop, rng, version, true);
    // CITY OBSTACLES (v97): Walls, Gates and Blockages guard city fights.
    return version >= CITY_OBSTACLES_CONQUEST_VERSION ? withCityObstacles(fight, rng + OBSTACLE_ROLL_OFFSET, regionIndexOf(stop)) : fight;
  }
  if (lane && version >= VARIED_LANE_FIGHTS_CONQUEST_VERSION) {
    if (stop < BATTLE_TRIAL_FIRST_STOP) return openingGuardFight(lane, rng, skirmish);
    // Spread adjacent rooms over the d100 without changing their overall trial odds.
    const roll = (nextInt(lane.rowSeed, 100)[0] + lane.room * 17) % 100;
    const trial = trialForRoll(roll);
    return trial ? buildTrialBattle(trial, stop, rng, version) : skirmish();
  }
  const trial = laneTrialOf(stop, version, rng + TRIAL_ROLL_OFFSET);
  return trial ? buildTrialBattle(trial, stop, rng, version) : skirmish();
}

/** The trial a city entry route rolls (v96+), seeded by site and route so the map and the fight agree. */
export function approachTrialOf(dailyKey: string, stop: number, siteName: string, approach: number, version: number): BattleTrial | undefined {
  if (!isCityTrialRun(true, version)) return undefined;
  return cityTrialOf(stopSeed(dailyKey, 'city-approach-trial-v1:' + siteName + ':' + approach, stop));
}

/** A city entry route as a stronger trial, keeping its map layout. */
export function approachTrialBattle(trial: BattleTrial, dailyKey: string, stop: number, siteName: string, approach: number, version: number, layout: { rooms: number; secrets: number }): AreaBattle {
  const rng = stopSeed(dailyKey, 'city-approach-waves-v1:' + siteName + ':' + approach, stop);
  return { ...buildTrialBattle(trial, stop, rng, version, true), ...layout };
}

/** The map label of a side fight. */
export const sideFightLabel = (battle: AreaBattle): string => battle.trial ? BATTLE_TRIAL_NAMES[battle.trial]
  : battle.openingGuard === 'patrol' ? 'Patrol' : battle.openingGuard === 'ambush' ? 'Ambush' : 'Skirmish';

/** Which trial, if any, guards one lane; seeded so the map and the reducer agree. */
export function laneTrialOf(stop: number, version: number, rng: RngState): BattleTrial | undefined {
  if (version < BATTLE_TRIALS_CONQUEST_VERSION || stop < BATTLE_TRIAL_FIRST_STOP) return undefined;
  return trialForRoll(nextInt(rng, 100)[0]);
}

function trialForRoll(roll: number): BattleTrial | undefined {
  return BATTLE_TRIALS.find(trial => (roll -= BATTLE_TRIAL_LANE_PERCENT[trial]) < 0);
}

// --- MAP COPY ---
/** What each trial promises on the map, before the player commits. */
const TRIAL_CLUES: Readonly<Record<BattleTrial, string>> = {
  challenge: 'A captain bars the trail and dares you to pass. One wave: an Officer or Elite, perhaps with a few loyal blades. Win, and better cards and gear are yours.',
  gauntlet: 'Squad after squad holds the road, and a commander waits behind the last. Break all five waves for richer cards and gear.',
  siege: 'The garrison has dug in for a long fight. Ten waves: an Elite leads the fifth, and their commanders hold the tenth together. Outlast them for the finest spoils short of a boss.',
};
/** The map detail line for a trial lane. */
export const battleTrialClue = (trial: BattleTrial): string => TRIAL_CLUES[trial];
