import assert from 'node:assert/strict';
import { test } from 'node:test';
import { areaMapNodes } from './areaMap.ts';
import { buildAreaBattles, EVEN_LANES_CONQUEST_VERSION, FIRST_WAVE_HOME_CONQUEST_VERSION, STORY_POLISH_CONQUEST_VERSION, type AreaSite, type ConquestVersion } from './conquestAreas.ts';
import { laneGuard, withLaneGuards } from './laneGuards.ts';
import { createRun, runReducer, type RunState } from './run.ts';
import { roadsideCurios } from './roadsideCurios.ts';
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
