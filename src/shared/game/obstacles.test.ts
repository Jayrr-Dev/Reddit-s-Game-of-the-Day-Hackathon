import assert from 'node:assert/strict';
import { test } from 'node:test';
import { endTurn, plannedHeroMove, removeFallen, startCombat } from './combat.ts';
import { moveFree } from './movement.ts';
import { cellsOf, fallBack, interceptorFor, isSheltered, legalTargets, strikesThroughGate } from './battlefield.ts';
import { buildAreaBattles, CITY_OBSTACLES_CONQUEST_VERSION, CITY_TRIALS_CONQUEST_VERSION, type AreaSite } from './conquestAreas.ts';
import { CITY_OBSTACLE_IDS } from '../constants/cityObstacles.ts';
import { getHero, type HeroId } from './heroes.ts';
import { cityObstaclesFor, isCityObstacleId, obstacleHpAt, withCityObstacles } from './obstacles.ts';
import type { CombatState, HeroUnit } from './types.ts';

// --- HELPERS ---
/** A fight with `obstacle` in front of an Archer in the left lane, plus a Squire. */
function obstacleFight(obstacle: HeroId, region?: number): CombatState {
  const state = startCombat({ hp: 500, maxHp: 500, deck: ['backhand'], heroIds: [obstacle, 'archer', 'squire'] satisfies HeroId[],
    seed: 4, might: 1, formation: 'home', ...(region !== undefined && { regionalMoveRegion: region }) });
  const place = (unit: HeroUnit): HeroUnit =>
    unit.heroId === obstacle ? { ...unit, row: 'front', col: 0 }
      : unit.heroId === 'archer' ? { ...unit, row: 'back', col: 0 } : { ...unit, row: 'back', col: 2 };
  return { ...state, heroes: state.heroes.map(place) };
}
const walledFight = (region?: number) => obstacleFight('wall', region);
const gatedFight = () => obstacleFight('gate');
const byId = (state: CombatState, id: HeroId) => state.heroes.find(unit => unit.heroId === id);

// --- RULES ---
void test('obstacles start in the Frontline and never act or move', () => {
  const opened = startCombat({ hp: 500, maxHp: 500, deck: ['backhand'], heroIds: ['archer', 'gate'], seed: 2, might: 1 });
  assert.equal(byId(opened, 'gate')?.row, 'front');
  const state = walledFight();
  const wall = byId(endTurn(endTurn(state)), 'wall')!;
  assert.deepEqual([wall.row, wall.col, wall.moveIndex], ['front', 0, 0]);
});

void test('the Gate works like the Wall: spans the Frontline, Intercepts Range, shelters from Melee', () => {
  const state = gatedFight();
  const gate = byId(state, 'gate')!;
  const archer = byId(state, 'archer')!;
  assert.deepEqual([...new Set(cellsOf(gate).map(cell => Math.floor(cell.col)))], [0, 1, 2]);
  assert.equal(interceptorFor(state.heroes, archer)?.uid, gate.uid);
  assert.equal(isSheltered(state.heroes, archer, 'melee'), true);
  assert.ok(legalTargets(state.heroes, 'any', 'magic').some(unit => unit.uid === archer.uid));
});

void test('the Wall spans the Frontline and Intercepts Range shots at the units behind it', () => {
  const state = walledFight();
  const wall = byId(state, 'wall')!;
  const archer = byId(state, 'archer')!;
  assert.deepEqual([...new Set(cellsOf(wall).map(cell => Math.floor(cell.col)))], [0, 1, 2]);
  assert.ok(legalTargets(state.heroes, 'any', 'range').some(unit => unit.uid === archer.uid));
  assert.equal(interceptorFor(state.heroes, archer)?.uid, wall.uid);
  assert.equal(isSheltered(state.heroes, archer, 'melee'), true);
});

void test('the unit right behind a Gate can Melee through it', () => {
  const state = gatedFight();
  const squire = { ...byId(state, 'squire')!, row: 'back' as const, col: 0 };
  const heroes = state.heroes.map(unit => unit.uid === squire.uid ? squire : unit.heroId === 'archer' ? { ...unit, col: 2 } : unit);
  assert.equal(strikesThroughGate(heroes, squire), true);
  assert.equal(plannedHeroMove(squire, heroes)?.move.name, 'Swing');
  const open = heroes.filter(unit => unit.heroId !== 'gate');
  assert.equal(strikesThroughGate(open, squire), false);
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

void test('obstacles stay put when the villain Back Steps, even alone', () => {
  const solo = startCombat({ hp: 500, maxHp: 500, deck: ['backhand'], heroIds: ['wall'], seed: 4, might: 1, formation: 'home' });
  const wall = byId(solo, 'wall');
  assert.deepEqual(byId(moveFree(solo, 'backStep'), 'wall'), wall);
  const state = walledFight();
  assert.deepEqual(byId(moveFree(state, 'backStep'), 'wall'), byId(state, 'wall'));
});

void test('a lone obstacle (solo training) stands until it is broken', () => {
  const solo = startCombat({ hp: 500, maxHp: 500, deck: ['backhand'], heroIds: ['gate'], seed: 4, might: 1, formation: 'home' });
  assert.equal(removeFallen(solo).heroes.length, 1);
  const chipped = { ...solo, heroes: solo.heroes.map(unit => ({ ...unit, hp: unit.hp - 1 })) };
  assert.equal(removeFallen(chipped).heroes.length, 1);
});

void test('a broken Wall or Gate leaves a ruin where it stood until the villain Charges past', () => {
  const gated = gatedFight();
  const gateBroken = removeFallen({ ...gated, heroes: gated.heroes.map(unit => unit.heroId === 'gate' ? { ...unit, hp: 0 } : unit) });
  assert.deepEqual(gateBroken.ruins, [{ heroId: 'gate', row: 'front', col: 0 }]);
  const state = walledFight();
  const broken = removeFallen({ ...state, heroes: state.heroes.map(unit => unit.heroId === 'wall' ? { ...unit, hp: 0 } : unit) });
  assert.deepEqual(broken.ruins, [{ heroId: 'wall', row: 'front', col: 0 }]);
  // Back Step (like knockback) leaves the ruin standing; only a Charge clears it.
  assert.equal(moveFree(broken, 'backStep').ruins?.length, 1);
  const charged = moveFree(broken, 'charge');
  assert.notDeepEqual(charged, broken);
  assert.deepEqual(charged.ruins, []);
  const lastStand = removeFallen({ ...state, heroes: state.heroes.map(unit => unit.heroId === 'wall' ? unit : { ...unit, hp: 0 }) });
  assert.equal(lastStand.ruins, undefined);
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

// --- KNOCKBACK ---
void test('a Wall stays in place in the world when the villain is knocked back (it ends up farther away, not following)', () => {
  const state = startCombat({ hp: 500, maxHp: 500, deck: ['backhand'], heroIds: ['wall', 'archer'], seed: 4, might: 1, formation: 'home' });
  const wall = state.heroes.find(unit => unit.heroId === 'wall')!;
  assert.equal(wall.row, 'front');
  const knocked = fallBack(state.heroes, 1, undefined, false, true);
  assert.equal(knocked.find(unit => unit.heroId === 'wall')!.row, 'back');
  // Back Step keeps the older rule: obstacles hold their line.
  const stepped = fallBack(state.heroes, 1, undefined, true);
  assert.equal(stepped.find(unit => unit.heroId === 'wall')!.row, 'front');
});
