import assert from 'node:assert/strict';
import { test } from 'node:test';
import { branchMapNodes } from './areaBranches.ts';
import { areaMapNodes, type AreaMapNode } from './areaMap.ts';
import { buildAreaBattles, conquestStops, SIEGE_CLOSE_KNOCKBACK_CONQUEST_VERSION, STORY_POLISH_CONQUEST_VERSION,
  VARIED_LANE_FIGHTS_CONQUEST_VERSION, type ConquestVersion } from './conquestAreas.ts';
import { laneGuard, withLaneGuards } from './laneGuards.ts';
import { outdoorRouteLayout } from './outdoorRouteLayout.ts';
import { CAMPFIRE_ROOM, sharedRestBattle } from './restSites.ts';
import { roadsideCurios } from './roadsideCurios.ts';
import { createRun, runReducer, type RunState } from './run.ts';
import { mainRouteVaultCache } from './vaultCaches.ts';

const makeRoad = (dailyKey: string, attempt = 0, rulesVersion: ConquestVersion = VARIED_LANE_FIGHTS_CONQUEST_VERSION, stop = 1, runKey?: string) => {
  const version = STORY_POLISH_CONQUEST_VERSION;
  const options = conquestStops(dailyKey, stop, undefined, rulesVersion);
  const option = options.findIndex(entry => entry.site?.name === (stop === 1 ? "King's Road" : "Wayside Road"));
  const site = options[option]!.site!;
  const battles = buildAreaBattles(site, dailyKey, stop, option, rulesVersion);
  const seed = { dailyKey, stop, attempt, version, rulesVersion, runKey };
  const originals = branchMapNodes(areaMapNodes(site, battles, true), site, battles, seed);
  const cache = mainRouteVaultCache(site, battles, stop, version);
  const rest = sharedRestBattle(site, battles);
  const campfire: AreaMapNode[] = rest === undefined ? [] : [{ id: 'trail-campfire', label: 'Rest Site', battle: rest, kind: 'curio', room: CAMPFIRE_ROOM, x: 50, y: 29 }];
  const nodes = withLaneGuards([...originals, ...roadsideCurios(site, battles, version), ...(cache ? [cache] : []), ...campfire], site, battles, seed);
  const layout = outdoorRouteLayout(nodes, false);
  return { ...layout, guards: layout.nodes.filter(node => node.kind === 'skirmish'), seed, site, battles };
};

void test('every real six-pin King’s Road row has multiple opening battles and a plain direct route', () => {
  const arrangements = new Set<string>();
  for (let i = 0; i < 36; i++) {
    const day = 'opening-road-' + i;
    const rolled = makeRoad(day, i % 3);
    assert.equal(rolled.guards.length, 6);
    assert.equal(new Set(rolled.guards.map(node => node.y)).size, 1, 'same visible row');
    const labels = new Set(rolled.guards.map(node => node.label));
    assert.ok(labels.size >= 3, [...labels].join(', '));
    assert.equal(rolled.guards.find(node => node.room === CAMPFIRE_ROOM)?.label, 'Skirmish');
    assert.ok(rolled.guards.every(node => node.skirmish?.waves.length === 1), 'opening never rolls 5- or 10-wave trials');
    assert.ok(rolled.guards.filter(node => node.label === 'Challenge')
      .every(node => node.skirmish?.trial === 'challenge' && node.skirmish.waves[0]?.heroIds.length === 1));
    arrangements.add(rolled.guards.map(node => node.label).join(','));
    assert.deepEqual(rolled, makeRoad(day, i % 3), 'refresh/replay keeps the exact same fight plans');
  }
  assert.ok(arrangements.size >= 3);
});

void test('new labels really start their corresponding fights; map layout and older runs stay unchanged', () => {
  const day = '2026-12-06';
  const rolled = makeRoad(day);
  const old = makeRoad(day, 0, SIEGE_CLOSE_KNOCKBACK_CONQUEST_VERSION);
  assert.ok(old.guards.every(node => node.label === 'Skirmish'));
  const coords = (nodes: AreaMapNode[]) => nodes.map(node => [node.id, node.x, node.y]);
  assert.deepEqual(coords(rolled.nodes), coords(old.nodes), 'guard types do not move or cut routes');

  const version = VARIED_LANE_FIGHTS_CONQUEST_VERSION;
  const run = createRun(day, undefined, 0, 0, [], undefined, 1, undefined, false, version);
  const base: RunState = { ...run, phase: { kind: 'area-camp', explored: 0 }, area: {
    site: rolled.site, stop: { kind: 'horde', heroIds: [], site: rolled.site },
    battles: rolled.battles, battle: 0, wave: 0, branchRules: STORY_POLISH_CONQUEST_VERSION,
  } };
  const ambush = rolled.guards.find(node => node.label === 'Ambush')!;
  assert.ok(ambush);
  const opened = runReducer(base, { type: 'areaCamp', choice: 'explore', room: ambush.room!, chooseReward: true });
  assert.equal(opened.phase.kind, 'combat');
  if (opened.phase.kind !== 'combat') throw new Error('Expected the rolled guard fight to begin');
  assert.equal(opened.area?.branchCombat?.room, ambush.room);
  assert.deepEqual(opened.phase.combat.heroes.map(hero => hero.heroId).sort(), ['rogue', 'squire']);
  assert.equal(opened.area?.battles[opened.area.battle]?.openingGuard, 'ambush');
  assert.deepEqual(laneGuard(rolled.site, rolled.battles, ambush.battle, ambush.room!, rolled.seed), ambush.skirmish);
});

void test('issued run ID keeps map and fights in sync when signed replay omits local retry number', () => {
  const current = makeRoad('same-run', 7, VARIED_LANE_FIGHTS_CONQUEST_VERSION, 1, 'issued-id');
  const server = makeRoad('same-run', 0, VARIED_LANE_FIGHTS_CONQUEST_VERSION, 1, 'issued-id');
  assert.deepEqual(current.nodes, server.nodes);
  const variants = Array.from({ length: 25 }, (_, n) =>
    makeRoad('same-run', 0, VARIED_LANE_FIGHTS_CONQUEST_VERSION, 1, 'new-issued-id:' + n).guards.map(node => node.label).join(','));
  assert.ok(new Set(variants).size > 3, 'a fresh run ID gets another deterministic arrangement');
});

void test('six-pin later road rows cannot all roll plain fights and retain actual larger trial plans', () => {
  const labels = new Set<string>();
  for (let i = 0; i < 36; i++) {
    const map = makeRoad('later-road-' + i, 0, VARIED_LANE_FIGHTS_CONQUEST_VERSION, 2);
    assert.equal(map.guards.length, 6);
    const row = new Set(map.guards.map(node => node.label));
    assert.ok(row.size > 1, [...row].join(','));
    for (const label of row) labels.add(label);
  }
  assert.deepEqual([...labels].sort(), ['Challenge', 'Gauntlet', 'Siege', 'Skirmish']);
});

