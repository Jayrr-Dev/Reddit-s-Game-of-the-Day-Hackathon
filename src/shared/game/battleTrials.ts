// ===================================================================
// BATTLE TRIALS
// Challenge, Gauntlet and Siege: harder side-lane fights (Sam, 2026-12-06).
// Every unit comes from the region's own roster, because per-region stat
// tuning only covers those units; a Lowlands Officer dropped into a later
// region would fight with untuned, far weaker stats.
// ===================================================================
import {
  BATTLE_TRIAL_FIRST_STOP, BATTLE_TRIAL_LANE_PERCENT, BATTLE_TRIAL_NAMES, BATTLE_TRIALS, BATTLE_TRIALS_CONQUEST_VERSION,
  CHALLENGE_OFFICER_SUPPORT_WEIGHTS, CITY_TRIAL_PERCENT, CITY_TRIALS_CONQUEST_VERSION, FIRST_AREA_TRIALS_CONQUEST_VERSION, SIEGE_COMMAND_CONQUEST_VERSION, SIEGE_ELITE_WAVE, SIEGE_ENGINE_CONQUEST_VERSION, SIEGE_SECOND_OFFICER_PERCENT, SHORT_GAUNTLET_CONQUEST_VERSION, SHORT_SIEGE_CONQUEST_VERSION, SIEGE_BALLISTA_FINALE_CONQUEST_VERSION, TRIAL_COMMANDER_SUPPORT, type BattleTrial,
} from '../constants/battleTrials.ts';
import { REGIONAL_LINEUPS, regionalWave, type AreaBattle, type Wave } from './conquestAreas.ts';
import { CITY_OBSTACLES_CONQUEST_VERSION } from '../constants/cityObstacles.ts';
import { withCityObstacles } from './obstacles.ts';
import { APPROVED_OFFICERS_BY_REGION, APPROVED_SIEGE_BY_REGION, APPROVED_ROSTER_CONQUEST_VERSION } from './approvedRoster.ts';
import { getHero, LEGACY_REGIONAL_UNIT_IDS, REGIONAL_UNIT_IDS, type HeroId } from './heroes.ts';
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
function rosterOfTier(region: number, tier: 'grunt' | 'elite', siegeLeads = false, approvedRoster = false): HeroId[] {
  const rosters = approvedRoster ? REGIONAL_UNIT_IDS : LEGACY_REGIONAL_UNIT_IDS;
  const roster = rosters[region] ?? rosters[0]!;
  const ids: HeroId[] = Object.values(roster).flat();
  return [...new Set(ids)].filter(id => getHero(id).tier === tier && (siegeLeads || !LEGACY_NOT_COMMANDERS.has(id)));
}

/** Officers of a region. */
const officersOf = (region: number, approvedRoster = false): readonly HeroId[] => {
  const recruit = approvedRoster ? APPROVED_OFFICERS_BY_REGION[region] : undefined;
  return recruit ? [...(REGION_OFFICERS[region] ?? []), recruit] : REGION_OFFICERS[region] ?? [];
};

// --- COMMANDERS ---
/**
 * The commander slot of a wave. An Officer rank in a region without an
 * Officer is filled by two Elites, since an Officer is worth about two
 * Elites on the power bands (0.5 vs 0.23 of a hero). An Elite rank in a
 * region without Elites (the Lowlands) takes an Officer.
 */
function commanderOf(region: number, rank: CommanderRank, rng: RngState, siegeLeads = false, approvedRoster = false): HeroId[] {
  const officers = officersOf(region, approvedRoster);
  const elites = rosterOfTier(region, 'elite', siegeLeads, approvedRoster);
  if (rank === 'officer' && officers.length) return [pickOne(rng, officers)[0]];
  if (rank === 'officer' && elites.length) {
    const [first, next] = pickOne(rng, elites);
    return [first, pickOne(next, elites)[0]];
  }
  if (elites.length) return [pickOne(rng, elites)[0]];
  return [pickOne(rng, officers.length ? officers : rosterOfTier(region, 'grunt'))[0]];
}

/** The rank a Challenge or Gauntlet leader takes: either, seeded, when the region has both. */
function leaderRank(region: number, rng: RngState, siegeLeads = false, approvedRoster = false): CommanderRank {
  const hasOfficer = officersOf(region, approvedRoster).length > 0;
  const hasElite = rosterOfTier(region, 'elite', siegeLeads, approvedRoster).length > 0;
  if (hasOfficer && hasElite) return nextInt(rng, 2)[0] ? 'officer' : 'elite';
  return hasOfficer ? 'officer' : 'elite';
}

/** One Elite for a v159 capital fight (siege engines count as Elites; an Officer where the region has none). */
export const capitalEliteOf = (region: number, rng: RngState, approvedRoster: boolean): HeroId =>
  commanderOf(region, 'elite', rng, true, approvedRoster)[0]!;

// --- WALL BREACH GARRISON ---
/**
 * The defenders behind a v158 Wall Breach (Sam, 2026-12-08): the region's Officer
 * (two Elites where it has none, as in every commander slot), one Tank from the
 * region's roster, and its siege engine.
 */
export function wallBreachGarrison(region: number, rng: RngState, approvedRoster: boolean): { officer: HeroId[]; tank: HeroId; engine: HeroId } {
  const rosters = approvedRoster ? REGIONAL_UNIT_IDS : LEGACY_REGIONAL_UNIT_IDS;
  const tanks = (rosters[region] ?? rosters[0]!).tank;
  return { officer: commanderOf(region, 'officer', rng, false, approvedRoster),
    tank: pickOne(rng + 4099, tanks)[0], engine: siegeEngineOf(region, approvedRoster) };
}

/** Grunts from the region's roster that stand beside a commander. */
function supportOf(region: number, count: number, rng: RngState): HeroId[] {
  const grunts = rosterOfTier(region, 'grunt');
  return Array.from({ length: count }, (_, index) => pickOne(rng + 7919 * (index + 1), grunts)[0]);
}

/** A commander wave; unit stats come from the region tuning, so might stays 1. */
function commanderWave(name: string, region: number, rank: CommanderRank, support: number, rng: RngState, siegeLeads = false, approvedRoster = false): Wave {
  return { name, heroIds: [...commanderOf(region, rank, rng, siegeLeads, approvedRoster), ...supportOf(region, support, rng + 104729)], might: 1 };
}

/** The siege engine each region rolls out: Dominion's own Dwarf Cannon, the Ballista everywhere else. */
export const siegeEngineOf = (region: number, approvedRoster: boolean): HeroId =>
  (approvedRoster ? APPROVED_SIEGE_BY_REGION[region] : undefined) ?? (region === 4 ? 'dwarfCannon' : 'ballista');

/**
 * A v93 Siege's last wave: an Officer plus a second leader (another Officer 35%
 * of the time where the region has one, else an Elite), with support; from v94 one
 * grunt gives way to the region's siege engine. Regions
 * without Officers fill the Officer slot with two Elites, so that wave holds three.
 */
function siegeCommandWave(name: string, region: number, rng: RngState, withEngine = false, approvedRoster = false): Wave {
  const officers = officersOf(region, approvedRoster);
  const mayDoubleOfficer = officers.length >= (approvedRoster ? 2 : 1);
  const second: CommanderRank = mayDoubleOfficer && (!rosterOfTier(region, 'elite', true, approvedRoster).length || nextInt(rng + 61, 100)[0] < SIEGE_SECOND_OFFICER_PERCENT)
    ? 'officer' : 'elite';
  const leaders = [...commanderOf(region, 'officer', rng, true, approvedRoster), ...commanderOf(region, second, rng + 3571, true, approvedRoster)];
  // From v94 a siege engine takes one grunt's place (unless a leader already is one), so the wave keeps its size.
  const engine = siegeEngineOf(region, approvedRoster);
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

// --- SHORT TRIALS ---
const isTrialMelee = (id: HeroId): boolean => {
  const { archetype } = getHero(id);
  return archetype === 'tank' || archetype === 'fighter' || archetype === 'assassin';
};

/** Prefer distinct units; repeat only once a region's eligible pool is exhausted. */
function trialTroops(pool: readonly HeroId[], count: number, seed: RngState): HeroId[] {
  const picks: HeroId[] = [];
  for (let i = 0; i < count; i++) {
    const remaining = pool.filter(id => !picks.includes(id));
    picks.push(pickOne(seed + i * 7919, remaining.length ? remaining : pool)[0]);
  }
  return picks;
}

function shortTrialOpeningWaves(trial: 'gauntlet' | 'siege', region: number, rng: RngState, city: boolean): Wave[] {
  const troops = rosterOfTier(region, 'grunt', false, true);
  const melee = troops.filter(isTrialMelee);
  const support = troops.filter(id => !isTrialMelee(id));
  const count = (seed: RngState) => city ? 2 + nextInt(seed, 2)[0] : 1 + nextInt(seed, 3)[0];
  const rank = leaderRank(region, rng + 17, false, true);
  const [leader] = commanderOf(region, rank, rng + 47, false, true);
  const makeWave = (heroIds: readonly HeroId[]): Wave => ({ name: BATTLE_TRIAL_NAMES[trial], heroIds, might: 1 });
  return [
    makeWave([...trialTroops(melee, count(rng + 71), rng + 107), ...trialTroops(support, 1, rng + 127)]),
    makeWave([...trialTroops(melee, 1, rng + 157), ...trialTroops(support, count(rng + 181), rng + 199)]),
    makeWave([leader!, ...trialTroops(isTrialMelee(leader!) ? support : melee, count(rng + 211), rng + 241)]),
  ];
}


/** The new Siege starts like a Gauntlet, then escalates to officers and engines. */
function shortSiegeWaves(region: number, rng: RngState, city: boolean): Wave[] {
  const engine = siegeEngineOf(region, true);
  const officer = pickOne(rng + 271, officersOf(region, true))[0];
  const elite = pickOne(rng + 307, rosterOfTier(region, 'elite', false, true).filter(id => id !== engine))[0];
  const troops = rosterOfTier(region, 'grunt', false, true);
  const support = troops.filter(id => !isTrialMelee(id));
  const front = troops.filter(id => getHero(id).row === 'front' && isTrialMelee(id));
  const escort = trialTroops(support, 1 + nextInt(rng + 331, 3)[0], rng + 353);
  const makeWave = (heroIds: readonly HeroId[]): Wave => ({ name: 'Siege', heroIds, might: 1 });
  const finale = nextInt(rng + 379, 3)[0];
  let defenders: HeroId[];
  switch (finale) {
    case 0:
      defenders = [...trialTroops(front, 2, rng + 401), officer, ...Array<HeroId>(1 + nextInt(rng + 421, 2)[0]).fill(engine)];
      break;
    case 1:
      defenders = ['wall', engine, engine, engine];
      break;
    default: {
      const cover: HeroId[] = nextInt(rng + 463, 2)[0] === 0 ? ['wall'] : ['blockage', 'blockage', 'blockage'];
      defenders = [...cover, officer, engine, engine];
    }
  }
  return [
    ...shortTrialOpeningWaves('siege', region, rng, city),
    makeWave([officer, elite, ...escort]),
    makeWave(defenders),
  ];
}

/** Put a normal breather between the Elite and the Officer's Ballistas. */
function ballistaSiegeWaves(region: number, rng: RngState, city: boolean): Wave[] {
  const opening = shortTrialOpeningWaves('siege', region, rng, city);
  const elite = pickOne(rng + 307, rosterOfTier(region, 'elite', false, true))[0];
  const officer = pickOne(rng + 271, officersOf(region, true))[0];
  const troops = rosterOfTier(region, 'grunt', false, true);
  const melee = troops.filter(isTrialMelee);
  const support = troops.filter(id => !isTrialMelee(id));
  const makeWave = (heroIds: readonly HeroId[]): Wave => ({ name: 'Siege', heroIds, might: 1 });
  const cover: HeroId[] = nextInt(rng + 379, 3)[0] === 0 ? ['wall'] : [];
  return [
    opening[0]!,
    opening[1]!,
    makeWave([elite, ...trialTroops(isTrialMelee(elite) ? support : melee, 1 + nextInt(rng + 211, 3)[0], rng + 241)]),
    makeWave([...trialTroops(melee, 1, rng + 401), ...trialTroops(support, 1, rng + 421)]),
    makeWave([...cover, officer, 'ballista', 'ballista']),
  ];
}

/** Builds the seeded waves of one trial at a stop; `stronger` is the city version (bigger packs, guarded Officers). */
export function buildTrialBattle(trial: BattleTrial, stop: number, rng: RngState, version = 0, stronger = false): AreaBattle {
  const region = regionIndexOf(stop);
  const siegeLeads = version >= SIEGE_COMMAND_CONQUEST_VERSION;
  const approvedRoster = version >= APPROVED_ROSTER_CONQUEST_VERSION;
  const supportWeights = stronger ? STRONGER_CHALLENGE_SUPPORT_WEIGHTS : CHALLENGE_OFFICER_SUPPORT_WEIGHTS;
  const name = BATTLE_TRIAL_NAMES[trial];
  const used = new Set<string>();
  const waves = trial === 'siege' && version >= SIEGE_BALLISTA_FINALE_CONQUEST_VERSION
    ? ballistaSiegeWaves(region, rng, stronger)
    : trial === 'siege' && version >= SHORT_SIEGE_CONQUEST_VERSION
    ? shortSiegeWaves(region, rng, stronger)
    : trial === 'gauntlet' && version >= SHORT_GAUNTLET_CONQUEST_VERSION
    ? shortTrialOpeningWaves('gauntlet', region, rng, stronger)
    : TRIAL_PLANS[trial].map((plan, index): Wave => {
    const seed = rng + 15485863 * (index + 1);
    if (plan === 'leader') {
      const rank = leaderRank(region, seed, siegeLeads, approvedRoster);
      const support = trial === 'challenge' && rank === 'officer'
        ? pickWeighted(seed + 31, supportWeights.map((weight, item) => ({ item, weight })).filter(({ weight }) => weight > 0))[0]
        : TRIAL_COMMANDER_SUPPORT;
      return commanderWave(name, region, rank, support, seed, siegeLeads, approvedRoster);
    }
    if (plan === 'officer-commander') return siegeLeads ? siegeCommandWave(name, region, seed, version >= SIEGE_ENGINE_CONQUEST_VERSION, approvedRoster) : commanderWave(name, region, 'officer', TRIAL_COMMANDER_SUPPORT, seed);
    if (plan === 'elite-commander') return commanderWave(name, region, 'elite', TRIAL_COMMANDER_SUPPORT, seed, siegeLeads, approvedRoster);
    return scenarioWave(name, region, stronger ? STRONGER_TIER[plan] : plan, seed, used);
  });
  return { finish: 'elite', rooms: 0, secrets: 0, trial, waves };
}

/** Adopt current wave rules at an explicit replay boundary. Keep waves which
 * already spawned, and retain map obstacles and the rest of the encounter. */
export function shortenBattleTrial(battle: AreaBattle, stop: number, rng: RngState, city: boolean, keep = 0): AreaBattle {
  const { trial, waves } = battle;
  if (trial !== 'gauntlet' && trial !== 'siege') return battle;
  const cap = trial === 'gauntlet' ? 3 : 5;
  if (keep >= waves.length || (trial === 'gauntlet' && waves.length <= cap)) return battle;
  const planned = buildTrialBattle(trial, stop, rng, SIEGE_BALLISTA_FINALE_CONQUEST_VERSION, city).waves;
  // Respect a wave already in combat even if this old run is beyond the cap.
  const shortened = [...waves.slice(0, keep), ...planned.slice(keep)];
  return { ...battle, waves: shortened };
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
export function sideFight(stop: number, version: number, rng: RngState, skirmish: () => AreaBattle, city = false, shortTrials = false): AreaBattle {
  if (isCityTrialRun(city, version)) {
    const trial = cityTrialOf(rng + TRIAL_ROLL_OFFSET);
    const fight = buildTrialBattle(trial, stop, rng, shortTrials && trial !== 'challenge' ? Math.max(version, SIEGE_BALLISTA_FINALE_CONQUEST_VERSION) : version, true);
    // CITY OBSTACLES (v97): Walls, Gates and Blockages guard city fights.
    return version >= CITY_OBSTACLES_CONQUEST_VERSION ? withCityObstacles(fight, rng + OBSTACLE_ROLL_OFFSET, regionIndexOf(stop)) : fight;
  }
  const trial = laneTrialOf(stop, version, rng + TRIAL_ROLL_OFFSET);
  return trial ? buildTrialBattle(trial, stop, rng, shortTrials && trial !== 'challenge' ? Math.max(version, SIEGE_BALLISTA_FINALE_CONQUEST_VERSION) : version) : skirmish();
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

/** The map button that starts a side fight or entry route, named after its own type. */
export const fightStartLabel = (trial: BattleTrial | undefined): string => 'Start ' + (trial ? BATTLE_TRIAL_NAMES[trial] : 'Skirmish').toLowerCase();

/** The map label of a side fight. */
export const sideFightLabel = (battle: AreaBattle): string => battle.trial ? BATTLE_TRIAL_NAMES[battle.trial] : 'Skirmish';

/** Which trial, if any, guards one lane; seeded so the map and the reducer agree. */
export function laneTrialOf(stop: number, version: number, rng: RngState): BattleTrial | undefined {
  // FIRST AREA: v87-v118 runs keep stop 1 plain; from v119 every area rolls.
  const firstStop = version >= FIRST_AREA_TRIALS_CONQUEST_VERSION ? 1 : BATTLE_TRIAL_FIRST_STOP;
  if (version < BATTLE_TRIALS_CONQUEST_VERSION || stop < firstStop) return undefined;
  let [roll] = nextInt(rng, 100);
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
