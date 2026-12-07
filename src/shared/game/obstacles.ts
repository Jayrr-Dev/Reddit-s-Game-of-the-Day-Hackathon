// --- CITY OBSTACLES ---
// Walls, Gates and Blockages (Sam, 2026-12-06). The rules live where they act:
//   battlefield.ts  isObstacle / isSheltered (Melee and Range can't aim past one),
//                   Frontline placement, no marching
//   combat.ts       they skip the heroes' turn and crumble when no defender is left
// This file holds their region HP and where they appear.
import { CITY_OBSTACLE_IDS, CITY_OBSTACLE_PERCENT, FULL_WIDTH_OBSTACLE_IDS, SECOND_OBSTACLE_PERCENT, SECOND_OBSTACLE_REGION, type CityObstacleId } from '../constants/cityObstacles.ts';
import { getHero, LEGACY_REGIONAL_UNIT_IDS, type HeroId } from './heroes.ts';
import { tunedBaseHp, tunedRegionFor } from './regionalEncounterBalance.ts';
import { nextInt, type RngState } from './rng.ts';
import type { AreaBattle } from './conquestAreas.ts';

// --- HP ---
/**
 * Mean HP of a region's grunts (every role), after that region's own tuning.
 * Grunts, not tanks: later regions field Elites as their tanks, which would
 * make obstacles balloon.
 */
const regionGruntHp = (region: number): number => {
  const roster = LEGACY_REGIONAL_UNIT_IDS[region] ?? LEGACY_REGIONAL_UNIT_IDS.at(-1)!;
  const tuning = tunedRegionFor(region);
  const grunts = Object.values(roster).flat().filter((id: HeroId) => getHero(id).tier === 'grunt');
  const hps = grunts.map((id: HeroId) => tunedBaseHp(tuning, id, getHero(id).maxHp, true, false, false));
  return hps.reduce((sum, hp) => sum + hp, 0) / hps.length;
};

/**
 * An obstacle's max HP in a region: its Lowlands HP grown by as much as
 * that region's grunts grew, so a Wall stays as tough next to its defenders.
 */
export const obstacleHpAt = (id: CityObstacleId, region: number): number =>
  Math.round(getHero(id).maxHp * regionGruntHp(region) / regionGruntHp(0));

/** True for a hero id that is a city obstacle. */
export const isCityObstacleId = (id: HeroId): id is CityObstacleId =>
  (CITY_OBSTACLE_IDS as readonly HeroId[]).includes(id);

/** True for an obstacle that fills the whole Frontline (Wall, Gate). */
const isFullWidth = (id: CityObstacleId): boolean => (FULL_WIDTH_OBSTACLE_IDS as readonly CityObstacleId[]).includes(id);

// --- PLACEMENT ---
/**
 * The obstacles a city fight puts in front of its defenders: none, one,
 * or (from SECOND_OBSTACLE_REGION on) sometimes two different ones.
 */
export function cityObstaclesFor(seed: RngState, region: number): CityObstacleId[] {
  const [roll, afterRoll] = nextInt(seed, 100);
  if (roll >= CITY_OBSTACLE_PERCENT) return [];
  const [first, afterFirst] = nextInt(afterRoll, CITY_OBSTACLE_IDS.length);
  const picked = [CITY_OBSTACLE_IDS[first]!];
  // The Wall and Gate fill the whole Frontline, so they always stand alone.
  if (region < SECOND_OBSTACLE_REGION || isFullWidth(picked[0]!)) return picked;
  const [extra, afterExtra] = nextInt(afterFirst, 100);
  if (extra >= SECOND_OBSTACLE_PERCENT) return picked;
  const partners = CITY_OBSTACLE_IDS.filter(id => id !== picked[0] && !isFullWidth(id));
  if (partners.length === 0) return picked;
  const [second] = nextInt(afterExtra, partners.length);
  return [...picked, partners[second]!];
}

/** Gives a freshly made obstacle its region's HP (other units pass through). */
export function withRegionObstacleHp<Unit extends { heroId: HeroId; hp: number; maxHp: number }>(unit: Unit, region: number | undefined): Unit {
  if (region === undefined || !isCityObstacleId(unit.heroId)) return unit;
  const maxHp = obstacleHpAt(unit.heroId, region);
  return { ...unit, hp: maxHp, maxHp };
}

/** Boss fights keep their stage to themselves: no obstacles in front of a boss. */
const OBSTACLE_FREE_FINISHES: ReadonlySet<AreaBattle['finish']> = new Set(['location-boss', 'region-boss', 'dragon-boss', 'endless-boss', 'secret-boss']);

/**
 * A city fight with its seeded obstacles standing in front of the first
 * wave. Later waves march in behind them, and the obstacles crumble with
 * the last defender of the wave they guard.
 */
export function withCityObstacles(battle: AreaBattle, seed: RngState, region: number): AreaBattle {
  const [first, ...rest] = battle.waves;
  if (!first || OBSTACLE_FREE_FINISHES.has(battle.finish)) return battle;
  const obstacles = cityObstaclesFor(seed, region);
  if (obstacles.length === 0) return battle;
  return { ...battle, waves: [{ ...first, heroIds: [...obstacles, ...first.heroIds] }, ...rest] };
}
