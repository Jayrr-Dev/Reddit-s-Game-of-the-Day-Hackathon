import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BOSS_CITY_CONQUEST_VERSION, CITY_GATE_BUILDINGS_CONQUEST_VERSION, STREET_ROOMS, WALL_BREACH_GARRISON_CONQUEST_VERSION, WALL_BREACH_SIEGE_ENGINES } from '../constants/bossCity.ts';
import { CITY_OBSTACLE_IDS } from '../constants/cityObstacles.ts';
import { CAPITAL_ELITES_CONQUEST_VERSION, CAPITAL_EXTRA_ELITES, CAPITAL_MAX_WAVE_UNITS } from '../constants/capitalElites.ts';
import { areaMapNodes } from './areaMap.ts';
import { cityStreetGuard, isStreetCity } from './bossCity.ts';
import { buildAreaBattles, FIRST_AREA_TRIALS_CONQUEST_VERSION, isConquestVersion, LATEST_CONQUEST_VERSION, type AreaSite } from './conquestAreas.ts';
import { createRun, runReducer, type RunState } from './run.ts';
import { getHero, type HeroId } from './heroes.ts';
import { startCombat } from './combat.ts';

// --- FIXTURES ---
const CITY: AreaSite = { name: 'Giltgate', map: 'Castle Gates', kind: 'city', cityBoss: 'twinAxeKnight', flavour: '' };
const CAPITAL: AreaSite = { name: 'Aurelian Citadel', map: 'Castle Gates', kind: 'capital', flavour: '' };
const STOP = 4;
const KEYS = Array.from({ length: 12 }, (_, index) => 'boss-city-' + index);
const SIEGE_ENGINES: readonly HeroId[] = ['ballista', 'dwarfCannon'];
const isObstacle = (id: HeroId) => (CITY_OBSTACLE_IDS as readonly HeroId[]).includes(id);
const guardSeed = (dailyKey: string) => ({ dailyKey, stop: STOP, attempt: 0, version: BOSS_CITY_CONQUEST_VERSION, rulesVersion: BOSS_CITY_CONQUEST_VERSION });

// --- VERSION ---
void test('v121 is the issued version and older runs keep the two-fight city', () => {
  assert.ok(LATEST_CONQUEST_VERSION >= BOSS_CITY_CONQUEST_VERSION);
  assert.ok(isConquestVersion(BOSS_CITY_CONQUEST_VERSION));
  assert.equal(buildAreaBattles(CITY, 'old', STOP, 0, FIRST_AREA_TRIALS_CONQUEST_VERSION, 0).length, 2);
});

// --- BATTLE PLAN ---
void test('boss cities run grass approach, City Gate, Wall and Barricade streets, then the boss', () => {
  for (const site of [CITY, CAPITAL]) for (const key of KEYS) {
    const battles = buildAreaBattles(site, key, STOP, 0, BOSS_CITY_CONQUEST_VERSION, 1);
    assert.equal(battles.length, 5, site.name);
    assert.ok(isStreetCity(battles));
    // The approach is open grass: no obstacles out there.
    assert.ok(!battles[0]!.waves.some(wave => wave.heroIds.some(isObstacle)), 'approach has no obstacle');
    assert.equal(battles[1]!.street, 'gate');
    assert.equal(battles[1]!.waves[0]!.heroIds[0], 'gate', 'the gate fight always shows the Gate');
    assert.deepEqual(new Set(battles.slice(2, 4).map(battle => battle.street)), new Set(['wall', 'blockage']));
    assert.equal(battles[4]!.street, undefined);
    assert.match(battles[4]!.finish, /boss/);
  }
});

void test('every Wall fight brings exactly one siege engine', () => {
  for (const key of KEYS) {
    const wall = buildAreaBattles(CITY, key, STOP, 0, BOSS_CITY_CONQUEST_VERSION, 0).find(battle => battle.street === 'wall')!;
    const ids = wall.waves[0]!.heroIds;
    assert.equal(ids[0], 'wall');
    assert.equal(ids.filter(id => SIEGE_ENGINES.includes(id)).length, 1, key);
  }
});

// --- SIDE FIGHTS ---
void test('each street guards exactly one of its two Curios', () => {
  for (const key of KEYS) {
    const battles = buildAreaBattles(CITY, key, STOP, 0, BOSS_CITY_CONQUEST_VERSION, 0);
    for (const battle of [1, 2, 3]) {
      const guarded = Array.from({ length: STREET_ROOMS }, (_, room) => cityStreetGuard(CITY, battles, battle, room, guardSeed(key))).filter(Boolean);
      assert.equal(guarded.length, 1, key + ' street ' + battle);
    }
    assert.equal(cityStreetGuard(CITY, battles, 4, 0, guardSeed(key)), undefined, 'boss Curios are open');
  }
});

/** The camp after the City Gate fight. */
function gateCamp(dailyKey: string): RunState {
  const run = createRun(dailyKey, undefined, 0, 0, [], undefined, 1, undefined, false, BOSS_CITY_CONQUEST_VERSION);
  const battles = buildAreaBattles(CITY, dailyKey, STOP, 0, BOSS_CITY_CONQUEST_VERSION, 0);
  return { ...run, stop: STOP, hp: 30, phase: { kind: 'area-camp', explored: 0 },
    area: { site: CITY, stop: { kind: 'horde', heroIds: [], site: CITY }, battles, battle: 1, wave: 0, approach: 0 } };
}

void test('the reducer starts the guard fight on the guarded street Curio only', () => {
  const key = KEYS[0]!;
  const camp = gateCamp(key);
  const guarded = [0, 1].find(room => cityStreetGuard(CITY, camp.area!.battles, 1, room, guardSeed(key)))!;
  const explore = (room: number) => runReducer(camp, { type: 'areaCamp', choice: 'explore', room });
  const fought = explore(guarded);
  assert.equal(fought.area?.branchCombat?.room, guarded);
  assert.equal(explore(1 - guarded).area?.branchCombat, undefined);
  // Continuing leads to the next street fight, not straight to the boss.
  const next = runReducer(camp, { type: 'areaCamp', choice: 'continue' });
  assert.equal(next.area?.battle, 2);
});

// --- MAP ---
void test('the map shows every stop of the tall city, bottom to top', () => {
  const battles = buildAreaBattles(CITY, KEYS[0]!, STOP, 0, BOSS_CITY_CONQUEST_VERSION, 0);
  const nodes = areaMapNodes(CITY, battles, true);
  const fights = nodes.filter(node => node.kind === 'battle' && node.approach === undefined).sort((a, b) => a.battle - b.battle);
  assert.deepEqual(fights.map(node => node.label), ['City Gate', battles[2]!.street === 'wall' ? 'Wall Breach' : 'Barricade', battles[3]!.street === 'wall' ? 'Wall Breach' : 'Barricade', 'City Boss']);
  // Each later fight sits higher on the board.
  fights.slice(1).forEach((node, index) => assert.ok(node.y < fights[index]!.y));
  assert.equal(nodes.filter(node => node.kind === 'curio').length, 2 + 3 * STREET_ROOMS + battles[4]!.rooms);
});

// --- CITY GATE BUILDINGS (v156) ---
/** The camp after the City Gate fight on a v156 run. */
function gateBuildingCamp(dailyKey: string): RunState {
  const run = createRun(dailyKey, undefined, 0, 0, [], undefined, 1, undefined, false, CITY_GATE_BUILDINGS_CONQUEST_VERSION);
  const battles = buildAreaBattles(CITY, dailyKey, STOP, 0, CITY_GATE_BUILDINGS_CONQUEST_VERSION, 0);
  return { ...run, stop: STOP, hp: 30, phase: { kind: 'area-camp', explored: 0 },
    area: { site: CITY, stop: { kind: 'horde', heroIds: [], site: CITY }, battles, battle: 1, wave: 0, approach: 0 } };
}

void test('the City Gate opens two different random buildings instead of Curios; other streets keep Curios', () => {
  const seen = new Set<number>();
  for (const key of KEYS) {
    const battles = buildAreaBattles(CITY, key, STOP, 0, CITY_GATE_BUILDINGS_CONQUEST_VERSION, 0);
    const buildings = battles[1]!.buildings!;
    assert.equal(new Set(buildings).size, STREET_ROOMS, key);
    buildings.forEach(room => seen.add(room));
    assert.equal(battles[2]!.buildings, undefined);
    const gateStops = areaMapNodes(CITY, battles).filter(node => node.battle === 1 && node.kind !== 'battle');
    assert.deepEqual(gateStops.map(node => node.room), [...buildings]);
    assert.ok(gateStops.every(node => node.label !== 'Curio'), key);
  }
  assert.equal(seen.size, 3, 'Inn, Blacksmith and Shop all appear across seeds');
  assert.equal(buildAreaBattles(CITY, KEYS[0]!, STOP, 0, BOSS_CITY_CONQUEST_VERSION, 0)[1]!.buildings, undefined, 'v121 runs keep Curios');
});

void test('entering an open City Gate building opens that service', () => {
  for (const key of KEYS) {
    const camp = gateBuildingCamp(key);
    const battles = camp.area!.battles;
    const open = battles[1]!.buildings!.filter(room => !cityStreetGuard(CITY, battles, 1, room, guardSeed(key)));
    assert.equal(open.length, 1, key);
    const next = runReducer(camp, { type: 'areaCamp', choice: 'explore', room: open[0]! });
    assert.notEqual(next, camp, key);
    assert.match(next.phase.kind, /rest-site|sin-curio/, key);
  }
});

// --- WALL BREACH GARRISON (v158) ---
void test('a v158 Wall Breach: Wall in the Frontline, Officer and Tank in the Midline, two siege engines in the Backline', () => {
  for (const key of KEYS) {
    const wall = buildAreaBattles(CITY, key, STOP, 0, WALL_BREACH_GARRISON_CONQUEST_VERSION, 0).find(battle => battle.street === 'wall')!;
    const wave = wall.waves[0]!;
    assert.equal(wave.heroIds.filter(id => SIEGE_ENGINES.includes(id)).length, WALL_BREACH_SIEGE_ENGINES, key);
    assert.ok(wave.heroIds.some(id => getHero(id).tier === 'officer'), key + ' has an Officer');
    const state = startCombat({ hp: 500, maxHp: 500, deck: ['backhand'], heroIds: wave.heroIds, homeRows: wave.homeRows, seed: 3, might: 1, formation: 'home', regionalMoveRegion: 0 });
    const rowOf = (id: HeroId) => state.heroes.filter(hero => hero.heroId === id && !hero.inReserve).map(hero => hero.row);
    assert.deepEqual(rowOf('wall'), ['front']);
    for (const id of wave.heroIds.filter(id => SIEGE_ENGINES.includes(id))) assert.ok(rowOf(id).every(row => row === 'horizon'), key + ' siege in Backline');
    for (const id of wave.heroIds.filter(id => getHero(id).tier === 'officer')) assert.deepEqual(rowOf(id), ['back'], key + ' Officer waits in the Midline');
  }
});

void test('older runs keep the one-engine Wall Breach', () => {
  const wall = buildAreaBattles(CITY, KEYS[0]!, STOP, 0, BOSS_CITY_CONQUEST_VERSION, 0).find(battle => battle.street === 'wall')!;
  assert.equal(wall.waves[0]!.homeRows, undefined);
});

// --- HARDER CAPITALS (v159) ---
void test('v159 capitals add an Elite to each non-boss fight; City Boss cities are unchanged', () => {
  const units = (site: AreaSite, key: string, version: typeof WALL_BREACH_GARRISON_CONQUEST_VERSION | typeof CAPITAL_ELITES_CONQUEST_VERSION) =>
    buildAreaBattles(site, key, STOP, 0, version, 1).slice(0, 4).map(battle => battle.waves[0]!.heroIds);
  for (const key of KEYS) {
    const before = units(CAPITAL, key, WALL_BREACH_GARRISON_CONQUEST_VERSION);
    const after = units(CAPITAL, key, CAPITAL_ELITES_CONQUEST_VERSION);
    after.forEach((ids, index) => {
      assert.ok(ids.length <= CAPITAL_MAX_WAVE_UNITS);
      assert.deepEqual(ids.slice(0, before[index]!.length), before[index], 'old lineup kept in front');
      const added = ids.slice(before[index]!.length);
      assert.equal(added.length, Math.min(CAPITAL_EXTRA_ELITES, CAPITAL_MAX_WAVE_UNITS - before[index]!.length));
      for (const id of added) assert.notEqual(getHero(id).tier, 'grunt', id);
    });
    assert.deepEqual(units(CITY, key, CAPITAL_ELITES_CONQUEST_VERSION), units(CITY, key, WALL_BREACH_GARRISON_CONQUEST_VERSION));
  }
});

// --- DAILY CITY MAP AUDIT (Sam, 2026-12-08: "see what is causing the bug systematically") ---
void test('every Daily city Curio and town building has a road, and every guard fight sits on it', async () => {
  const { withLaneGuards } = await import('./laneGuards.ts');
  const { bossCityLinks } = await import('./bossCity.ts');
  const { placeStreetGuards } = await import('./areaMap.ts');
  const { conquestStops } = await import('./conquestAreas.ts');
  const { rankedDailyRegion } = await import('./rankedDaily.ts');
  const { STOPS_PER_REGION } = await import('./rules.ts');
  for (let day = 1; day <= 40; day++) {
    const dailyKey = '2026-12-' + String(day).padStart(2, '0') + (day > 31 ? ':' + day : '');
    const stop = (rankedDailyRegion(dailyKey) + 1) * STOPS_PER_REGION;
    const site = conquestStops(dailyKey, stop, undefined, LATEST_CONQUEST_VERSION).map(entry => entry.site).find(entry => entry?.kind === 'capital');
    if (!site) continue;
    const battles = buildAreaBattles(site, dailyKey, stop, 0, LATEST_CONQUEST_VERSION, 0, 1, true);
    assert.ok(battles.some(battle => battle.finish === 'location-boss'), dailyKey + ': the City Boss guards the gate');
    const seed = { dailyKey, stop, attempt: 0, version: LATEST_CONQUEST_VERSION, rulesVersion: LATEST_CONQUEST_VERSION };
    const nodes = placeStreetGuards(withLaneGuards(areaMapNodes(site, battles, true), site, battles, seed));
    const links = bossCityLinks(nodes, 99, { x: 50, y: 0 });
    const reaches = (node: { x: number; y: number }) => links.some(link => link.to.x === node.x && link.to.y === node.y);
    for (const node of nodes.filter(entry => (entry.kind === 'curio' || entry.kind === 'building' || entry.kind === 'skirmish') && entry.approach === undefined)) {
      assert.ok(reaches(node), dailyKey + ': ' + node.id + ' (' + node.label + ') has no road');
    }
    for (const battle of battles.flatMap((entry, index) => entry.grassland ? [index] : [])) {
      const building = nodes.find(node => node.battle === battle && node.room !== undefined && battles[battle]!.buildings?.includes(node.room) && node.kind !== 'skirmish');
      assert.ok(building, dailyKey + ': grassland ' + battle + ' has its building');
      assert.ok(nodes.some(node => node.kind === 'skirmish' && node.battle === battle && node.room === building.room), dailyKey + ': grassland ' + battle + ' building is guarded');
    }
  }
});
