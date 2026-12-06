import assert from 'node:assert/strict';
import { test } from 'node:test';
import { endTurn, removeFallen, startCombat } from './combat.ts';
import { isSheltered, legalTargets } from './battlefield.ts';
import { buildAreaBattles, CITY_OBSTACLES_CONQUEST_VERSION, CITY_TRIALS_CONQUEST_VERSION, type AreaSite } from './conquestAreas.ts';
import { CITY_OBSTACLE_IDS } from '../constants/cityObstacles.ts';
import { getHero, type HeroId } from './heroes.ts';
import { cityObstaclesFor, isCityObstacleId, obstacleHpAt, withCityObstacles } from './obstacles.ts';
import type { CombatState, HeroUnit } from './types.ts';

// --- HELPERS ---
/** A fight with a Wall in front of an Archer in the same column, plus a Squire beside it. */
function walledFight(region?: number): CombatState {
  const state = startCombat({ hp: 500, maxHp: 500, deck: ['backhand'], heroIds: ['wall', 'archer', 'squire'] satisfies HeroId[],
    seed: 4, might: 1, formation: 'home', ...(region !== undefined && { regionalMoveRegion: region }) });
  const place = (unit: HeroUnit): HeroUnit =>
    unit.heroId === 'wall' ? { ...unit, row: 'front', col: 0 }
      : unit.heroId === 'archer' ? { ...unit, row: 'back', col: 0 } : { ...unit, row: 'front', col: 1 };
  return { ...state, heroes: state.heroes.map(place) };
}
const byId = (state: CombatState, id: HeroId) => state.heroes.find(unit => unit.heroId === id);

// --- RULES ---
void test('obstacles start in the Frontline and never act or move', () => {
  const opened = startCombat({ hp: 500, maxHp: 500, deck: ['backhand'], heroIds: ['archer', 'gate'], seed: 2, might: 1 });
  assert.equal(byId(opened, 'gate')?.row, 'front');
  const state = walledFight();
  const wall = byId(endTurn(endTurn(state)), 'wall')!;
  assert.deepEqual([wall.row, wall.col, wall.moveIndex], ['front', 0, 0]);
});

void test('Melee and Range cannot aim past an obstacle; Magic can', () => {
  const state = walledFight();
  const archer = byId(state, 'archer')!;
  assert.equal(isSheltered(state.heroes, archer), true);
  assert.ok(!legalTargets(state.heroes, 'any', 'range').some(unit => unit.uid === archer.uid));
  assert.ok(legalTargets(state.heroes, 'any', 'magic').some(unit => unit.uid === archer.uid));
  const broken = { ...state, heroes: state.heroes.filter(unit => unit.heroId !== 'wall') };
  assert.ok(legalTargets(broken.heroes, 'any', 'range').some(unit => unit.uid === archer.uid));
});

void test('obstacles crumble with the last defender and never count as kills', () => {
  const state = walledFight();
  const cleared = removeFallen({ ...state, heroes: state.heroes.map(unit => unit.heroId === 'wall' ? unit : { ...unit, hp: 0 }) });
  assert.equal(cleared.heroes.length, 0);
  assert.equal(cleared.slain, state.slain + 2);
  const broken = removeFallen({ ...state, heroes: state.heroes.map(unit => unit.heroId === 'wall' ? { ...unit, hp: 0 } : unit) });
  assert.equal(broken.heroes.length, 2);
  assert.equal(broken.slain, state.slain);
});

// --- REGION HP ---
void test('obstacle HP keeps its Lowlands value there and grows with each region', () => {
  for (const id of CITY_OBSTACLE_IDS) {
    assert.equal(obstacleHpAt(id, 0), getHero(id).maxHp);
    assert.ok(obstacleHpAt(id, 3) > obstacleHpAt(id, 1) && obstacleHpAt(id, 8) > obstacleHpAt(id, 3), id);
  }
  assert.ok(obstacleHpAt('gate', 5) < obstacleHpAt('blockage', 5) && obstacleHpAt('blockage', 5) < obstacleHpAt('wall', 5));
  assert.equal(byId(walledFight(4), 'wall')?.maxHp, obstacleHpAt('wall', 4));
});

// --- PLACEMENT ---
const CITY: AreaSite = { name: 'Giltgate', map: 'Castle Gates', flavour: '', kind: 'city' };
const FIELD: AreaSite = { name: 'Old Road', map: "King's Road", flavour: '', kind: 'field' };
const obstaclesIn = (sites: AreaSite, version: number, stop = 4) => Array.from({ length: 40 }, (_, day) =>
  buildAreaBattles(sites, 'day-' + day, stop, 0, version as never).flatMap(battle => battle.waves.flatMap(wave => wave.heroIds))).flat().filter(isCityObstacleId);

void test('obstacles appear only in city fights from their Conquest version on', () => {
  assert.ok(obstaclesIn(CITY, CITY_OBSTACLES_CONQUEST_VERSION).length > 0);
  assert.equal(obstaclesIn(CITY, CITY_TRIALS_CONQUEST_VERSION).length, 0);
  assert.equal(obstaclesIn(FIELD, CITY_OBSTACLES_CONQUEST_VERSION).length, 0);
});

void test('boss fights never get obstacles, and only the first wave does', () => {
  const waves = [{ name: 'a', heroIds: ['squire'] satisfies HeroId[], might: 1 }, { name: 'b', heroIds: ['archer'] satisfies HeroId[], might: 1 }];
  const seed = Array.from({ length: 50 }, (_, i) => i).find(i => cityObstaclesFor(i, 0).length > 0)!;
  const guarded = withCityObstacles({ finish: 'elite', rooms: 0, secrets: 0, waves }, seed, 0);
  assert.ok(guarded.waves[0]!.heroIds.some(isCityObstacleId));
  assert.ok(!guarded.waves[1]!.heroIds.some(isCityObstacleId));
  const boss = withCityObstacles({ finish: 'location-boss', rooms: 0, secrets: 0, waves }, seed, 0);
  assert.ok(!boss.waves.some(wave => wave.heroIds.some(isCityObstacleId)));
});
