import assert from 'node:assert/strict';
import { test } from 'node:test';
import { areaBranches } from './areaBranches.ts';
import { buildAreaBattles, isConquestVersion, OUTDOOR_ROUTE_CONQUEST_VERSION, type AreaSite, type ConquestVersion } from './conquestAreas.ts';
import { oneWayOutdoorRoutes, outdoorSideRouteClosed } from './outdoorRoutes.ts';
import { createHeroUnit } from './combat.ts';
import { areaTrailKey, createRun, currentAreaTrail, runReducer, type RunState } from './run.ts';
import { CENTER_OUTDOOR_CURIO, roadsideCurios } from './roadsideCurios.ts';
import { VAULT_CACHE_ROOM } from './vaultCaches.ts';

const ROAD: AreaSite = { name: "King's Road", map: "King's Road", kind: 'field', flavour: '' };
const NEW_VERSION = OUTDOOR_ROUTE_CONQUEST_VERSION;
const HEAL_ROOM = 40;
const CARD_ROOM = 41;
const STEP = { type: 'areaCamp', choice: 'continue' } as const;
const SKIP = { type: 'roomReward', take: false } as const;

/** Exercise the same post-battle action used by the local map buttons. */
function camp(version: ConquestVersion, site = ROAD): RunState {
  const key = 'outdoor-route-check';
  const run = createRun(key, undefined, 0, 0, [], undefined, 1, undefined, false, version);
  const battles = buildAreaBattles(site, key, 1, 0, version);
  return { ...run, hp: 30, phase: { kind: 'area-camp', explored: 0 },
    area: { site, stop: { kind: 'horde', heroIds: [], site }, battles, battle: 0, wave: 0 } };
}

/** Explicitly choose a map room so reserved cache and curio IDs are valid. */
const choose = (room: number) => ({ type: 'areaCamp', choice: 'explore', room, chooseReward: true } as const);

void test('one-way routes only change new ordinary road, wood, peak and bridge encounters', () => {
  assert.ok(isConquestVersion(NEW_VERSION));
  for (const map of ["King's Road", 'Elven Forest', 'Frozen Lake', 'Old Bridge']) {
    assert.ok(oneWayOutdoorRoutes({ ...ROAD, map }, NEW_VERSION));
    assert.ok(!oneWayOutdoorRoutes({ ...ROAD, map }, 10));
  }
  assert.ok(!oneWayOutdoorRoutes({ ...ROAD, map: 'Village Green' }, NEW_VERSION));
  assert.ok(!oneWayOutdoorRoutes({ ...ROAD, kind: 'secret' }, NEW_VERSION));
});

void test('the first side path closes all other paths but leads to the shared main cache', () => {
  const start = camp(NEW_VERSION);
  const fork = areaBranches(ROAD, start.area!.battles[0]!, 0,
    { dailyKey: start.dailyKey, stop: 1, attempt: 0, version: NEW_VERSION });
  assert.ok(fork.length === 2);
  const heal = runReducer(start, choose(HEAL_ROOM));
  assert.equal(heal.phase.kind, 'area-camp');
  assert.deepEqual(heal.phase.visited, [HEAL_ROOM]);
  assert.ok(!outdoorSideRouteClosed(HEAL_ROOM, heal.phase.visited ?? []));
  for (const room of [CARD_ROOM, 0, 1, ...fork.map(route => route.room)]) {
    assert.ok(outdoorSideRouteClosed(room, heal.phase.visited ?? []));
    assert.equal(runReducer(heal, choose(room)), heal);
  }
  assert.equal(runReducer(heal, { type: 'areaCamp', choice: 'explore' }), heal);
  assert.ok(!outdoorSideRouteClosed(VAULT_CACHE_ROOM, heal.phase.visited ?? []));
  const sharedCache = runReducer(heal, choose(VAULT_CACHE_ROOM));
  assert.deepEqual(sharedCache.secretProgress?.vaultCacheStops, [1]);
  assert.equal(sharedCache.phase.kind, 'area-camp');
  assert.doesNotMatch(sharedCache.phase.event?.detail ?? '', /main.path caches opened/i);
  assert.equal(runReducer(runReducer(sharedCache, SKIP), STEP).stop, 2);
});

void test('going straight through is optional and opening the shared cache cannot reopen side routes', () => {
  const start = camp(NEW_VERSION);
  assert.equal(runReducer(start, STEP).stop, 2);
  const forward = runReducer(runReducer(start, choose(VAULT_CACHE_ROOM)), SKIP);
  assert.equal(forward.phase.kind, 'area-camp');
  assert.deepEqual(forward.phase.visited, [VAULT_CACHE_ROOM]);
  assert.equal(runReducer(forward, choose(HEAL_ROOM)), forward);
  assert.equal(runReducer(forward, choose(CARD_ROOM)), forward);
});

void test('the active area trail survives leaving and is only saved for the option travelled', () => {
  const state = camp(NEW_VERSION);
  const active: RunState = { ...state, area: { ...state.area!, stop: { ...state.area!.stop, optionIndex: 1 } } };
  const visited = runReducer(active, choose(HEAL_ROOM));
  assert.deepEqual(currentAreaTrail(visited)?.rooms, { 0: [HEAL_ROOM] });
  assert.equal(currentAreaTrail(visited)?.exited, undefined);
  const atlas = runReducer(visited, STEP);
  assert.equal(atlas.area, undefined);
  assert.deepEqual(atlas.areaTrails?.[areaTrailKey(1, 1)], { battle: 0, rooms: { 0: [HEAL_ROOM] }, exited: true });
  assert.equal(atlas.areaTrails?.[areaTrailKey(1, 0)], undefined);
});

void test('version 10 replays still allow both roadside curios in a single visit', () => {
  const first = runReducer(camp(10), choose(HEAL_ROOM));
  const second = runReducer(first, choose(CARD_ROOM));
  assert.equal(second.phase.kind, 'area-camp');
  assert.deepEqual(second.phase.visited, [HEAL_ROOM, CARD_ROOM]);
});

// The battle must resolve before its reward is opened, but the choice is
// already exclusive while combat is in progress.
void test('a tactical skirmish commits the lane through combat and its reward', () => {
  const start = camp(NEW_VERSION);
  const fork = areaBranches(ROAD, start.area!.battles[0]!, 0,
    { dailyKey: start.dailyKey, stop: 1, attempt: 0, version: NEW_VERSION });
  const route = fork.find(candidate => candidate.event.reward)!;
  const started = runReducer(start, choose(route.room));
  assert.equal(started.phase.kind, 'combat');
  assert.equal(started.area?.branchCombat?.room, route.room);
  assert.equal(runReducer(started, choose(HEAL_ROOM)), started);
  assert.equal(runReducer(started, STEP), started);
  const uid = started.phase.combat.heroes[0]!.uid;
  const ready: RunState = { ...started, phase: { ...started.phase, combat: { ...started.phase.combat,
    heroes: [{ ...createHeroUnit('squire', uid, 1), hp: 1, guard: 0, row: 'front', col: 1 }],
    hand: ['backhand'], energy: 5 } } };
  const won = runReducer(ready, { type: 'playCard', handIndex: 0, targetUid: uid });
  assert.equal(won.phase.kind, 'area-camp');
  assert.ok(won.phase.event?.cardOffer);
  assert.deepEqual(won.phase.visited, [route.room]);
  const resolved = runReducer(won, SKIP);
  assert.equal(runReducer(resolved, choose(HEAL_ROOM)), resolved);
  assert.equal(runReducer(resolved, choose(fork.find(candidate => candidate !== route)!.room)), resolved);
  assert.deepEqual(runReducer(resolved, choose(VAULT_CACHE_ROOM)).secretProgress?.vaultCacheStops, [1]);
});

void test('a cleared Skirmish returns to the area map before opening its Curio', () => {
  const start = camp(NEW_VERSION);
  const routes = areaBranches(ROAD, start.area!.battles[0]!, 0,
    { dailyKey: start.dailyKey, stop: 1, attempt: 0, version: NEW_VERSION });
  const route = routes.find(candidate => candidate.event.reward)!;
  const click = { ...choose(route.room), eventLibrary: true, manualCurio: true } as const;
  const started = runReducer(start, click);
  assert.equal(started.phase.kind, 'combat');
  const uid = started.phase.combat.heroes[0]!.uid;
  const ready: RunState = { ...started, phase: { ...started.phase, combat: { ...started.phase.combat,
    heroes: [{ ...createHeroUnit('squire', uid, 1), hp: 1, guard: 0, row: 'front', col: 1 }],
    hand: ['backhand'], energy: 5 } } };
  const won = runReducer(ready, { type: 'playCard', handIndex: 0, targetUid: uid });
  assert.equal(won.phase.kind, 'area-camp');
  assert.equal(won.phase.event, undefined);
  assert.equal(won.phase.explored, 0);
  assert.equal(won.area?.branchWon?.room, route.room);
  assert.equal(runReducer(won, choose(routes.find(candidate => candidate !== route)!.room)), won);
  const opened = runReducer(won, click);
  assert.equal(opened.phase.kind, 'area-camp');
  assert.ok(opened.phase.event);
  assert.deepEqual(opened.phase.visited, [route.room]);
  assert.equal(runReducer(opened, click), opened);
});

void test('the center shrine is a real one-way choice on bridges, woods and highlands', () => {
  for (const map of ['Old Bridge', 'Elven Forest', 'Mountain Pass']) {
    const site = { ...ROAD, map };
    const start = camp(NEW_VERSION, site);
    const shrine = roadsideCurios(site, start.area!.battles, NEW_VERSION).find(node => node.room === CENTER_OUTDOOR_CURIO);
    assert.equal(shrine?.x, 50);
    assert.equal(shrine?.destination?.heal, .05);
    for (const legacy of [undefined, 7, 9, 10]) {
      assert.ok(roadsideCurios(site, start.area!.battles, legacy).some(node => node.room === CENTER_OUTDOOR_CURIO));
    }
    const visited = runReducer(start, choose(CENTER_OUTDOOR_CURIO));
    assert.equal(visited.phase.kind, 'area-camp');
    assert.deepEqual(visited.phase.visited, [CENTER_OUTDOOR_CURIO]);
    assert.ok(visited.hp > start.hp);
    assert.equal(runReducer(visited, choose(0)), visited);
    assert.equal(runReducer(visited, STEP).stop, 2);
  }
});
