import assert from 'node:assert/strict';
import { test } from 'node:test';
import { areaMapNodes, type AreaMapNode } from './areaMap.ts';
import { outdoorRouteLayout } from './outdoorRouteLayout.ts';
import { pinsClash } from './pinSpacing.ts';
import { buildAreaBattles, DIRECT_LANE_CONQUEST_VERSION, EVEN_LANES_CONQUEST_VERSION, FIRST_WAVE_HOME_CONQUEST_VERSION, STORY_POLISH_CONQUEST_VERSION, type AreaSite, type ConquestVersion } from './conquestAreas.ts';
import { laneGuard, withLaneGuards } from './laneGuards.ts';
import { createHeroUnit } from './combat.ts';
import { bonusShop } from './mapShops.ts';
import { createRun, runReducer, type RunState } from './run.ts';
import { roadsideCurios } from './roadsideCurios.ts';
import { CAMPFIRE_ROOM } from './restSites.ts';
import { VAULT_CACHE_ROOM } from './vaultCaches.ts';

// --- FIXTURES ---
const ROAD: AreaSite = { name: "King's Road", map: "King's Road", kind: 'field', flavour: '' };
const KEY = 'even-lane-check';
const PILGRIM_CAIRN = 40;

/** A fresh post-battle camp on an ordinary road map. */
function camp(version: ConquestVersion): RunState {
  const run = createRun(KEY, undefined, 0, 0, [], undefined, 1, undefined, false, version);
  const battles = buildAreaBattles(ROAD, KEY, 1, 0, version);
  return { ...run, hp: 30, phase: { kind: 'area-camp', explored: 0 },
    // Entering a local map freezes fork rules at Story Polish, as selectRoute does in real runs.
    area: { site: ROAD, stop: { kind: 'horde', heroIds: [], site: ROAD }, battles, battle: 0, wave: 0, branchRules: STORY_POLISH_CONQUEST_VERSION } };
}

const choose = (room: number) => ({ type: 'areaCamp', choice: 'explore', room, chooseReward: true } as const);

// --- TESTS ---
void test('from v85 an unguarded roadside lane starts its own Skirmish first', () => {
  const guarded = runReducer(camp(EVEN_LANES_CONQUEST_VERSION), choose(PILGRIM_CAIRN));
  assert.equal(guarded.area?.branchCombat?.room, PILGRIM_CAIRN);
  const open = runReducer(camp(FIRST_WAVE_HOME_CONQUEST_VERSION), choose(PILGRIM_CAIRN));
  assert.equal(open.area?.branchCombat, undefined, 'older runs keep open lanes');
});

void test('shared corridor stops never get a lane guard', () => {
  const battles = buildAreaBattles(ROAD, KEY, 1, 0, EVEN_LANES_CONQUEST_VERSION);
  assert.equal(laneGuard(ROAD, battles, battles.length - 1, VAULT_CACHE_ROOM, { dailyKey: KEY, stop: 1, attempt: 0, version: EVEN_LANES_CONQUEST_VERSION }), undefined);
});

void test('every lane stop on the map shows a Skirmish in front of it', () => {
  const battles = buildAreaBattles(ROAD, KEY, 1, 0, EVEN_LANES_CONQUEST_VERSION);
  const seed = { dailyKey: KEY, stop: 1, attempt: 0, version: STORY_POLISH_CONQUEST_VERSION, rulesVersion: EVEN_LANES_CONQUEST_VERSION };
  const nodes = withLaneGuards([...areaMapNodes(ROAD, battles), ...roadsideCurios(ROAD, battles, EVEN_LANES_CONQUEST_VERSION)], ROAD, battles, seed);
  const lanes = nodes.filter(node => node.kind === 'curio');
  assert.ok(lanes.length >= 3);
  for (const lane of lanes)
    assert.ok(nodes.some(node => node.kind === 'skirmish' && node.battle === lane.battle && node.room === lane.room), lane.label + ' has a guard');
});

void test('winning a lane guard in front of a Shop returns to the map instead of opening the shop', () => {
  const version = EVEN_LANES_CONQUEST_VERSION;
  const battles = buildAreaBattles(ROAD, KEY, 1, 0, version);
  const seedFor = (attempt: number) => ({ dailyKey: KEY, stop: 1, attempt, version: STORY_POLISH_CONQUEST_VERSION, rulesVersion: version });
  const attempt = Array.from({ length: 256 }, (_, i) => i).find(i => {
    const shop = bonusShop(ROAD, battles, seedFor(i));
    return shop && laneGuard(ROAD, battles, shop.battle, shop.room, seedFor(i));
  })!;
  assert.ok(attempt !== undefined, 'some attempt guards a bonus shop');
  const shop = bonusShop(ROAD, battles, seedFor(attempt))!;
  const base = camp(version);
  const start: RunState = { ...base, attempt, area: { ...base.area!, battle: shop.battle } };
  const click = { ...choose(shop.room), eventLibrary: true, shopMap: true, manualCurio: true, manualShop: true } as const;
  const started = runReducer(start, click);
  assert.equal(started.phase.kind, 'combat');
  if (started.phase.kind !== 'combat') return;
  const uid = started.phase.combat.heroes[0]!.uid;
  const ready: RunState = { ...started, phase: { ...started.phase, combat: { ...started.phase.combat,
    heroes: [{ ...createHeroUnit('squire', uid, 1), hp: 1, guard: 0, row: 'front', col: 1 }], hand: ['backhand'], energy: 5 } } };
  const won = runReducer(ready, { type: 'playCard', handIndex: 0, targetUid: uid });
  assert.equal(won.phase.kind, 'area-camp', 'back on the map after the fight');
  assert.equal(runReducer(won, click).phase.kind, 'sin-curio', 'the player then enters the shop');
});

void test('from v88 the straight lane into the Rest Site has its own guard, until a side lane is taken', () => {
  // Without shopMap this stop has no Wayside Inn, so the campfire Rest Site is its shared stop.
  const rest = choose(CAMPFIRE_ROOM);
  const guarded = runReducer(camp(DIRECT_LANE_CONQUEST_VERSION), rest);
  assert.equal(guarded.area?.branchCombat?.room, CAMPFIRE_ROOM);
  assert.equal(runReducer(camp(EVEN_LANES_CONQUEST_VERSION), rest).phase.kind, 'rest-site', 'v85 runs keep an open Rest Site');
  const base = camp(DIRECT_LANE_CONQUEST_VERSION);
  const afterSide: RunState = { ...base, phase: { kind: 'area-camp', explored: 1, visited: [PILGRIM_CAIRN] } };
  assert.equal(runReducer(afterSide, rest).phase.kind, 'rest-site', 'a side lane rejoins at an open Rest Site');
});

void test('a guarded middle lane never sits on a lane stop or its guard', () => {
  const battles = buildAreaBattles(ROAD, KEY, 1, 0, DIRECT_LANE_CONQUEST_VERSION);
  const seed = { dailyKey: KEY, stop: 1, attempt: 0, version: STORY_POLISH_CONQUEST_VERSION, rulesVersion: DIRECT_LANE_CONQUEST_VERSION };
  const rest: AreaMapNode = { id: 'trail-campfire', label: 'Rest Site', battle: 0, kind: 'curio', room: CAMPFIRE_ROOM, x: 50, y: 29 };
  const guarded = withLaneGuards([...areaMapNodes(ROAD, battles), ...roadsideCurios(ROAD, battles, DIRECT_LANE_CONQUEST_VERSION), rest], ROAD, battles, seed);
  const { nodes } = outdoorRouteLayout(guarded, false);
  assert.ok(nodes.some(node => node.kind === 'skirmish' && node.room === CAMPFIRE_ROOM), 'the middle lane is guarded');
  for (const [i, a] of nodes.entries()) for (const b of nodes.slice(i + 1)) assert.ok(!pinsClash(a, b), a.id + ' / ' + b.id);
});
