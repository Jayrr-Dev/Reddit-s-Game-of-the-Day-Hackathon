// --- LOCAL FORK REGRESSIONS ---
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { areaBranches, branchClosed, branchMapNodes, type AreaBranchSeed } from './areaBranches.ts';
import { areaMapNodes, areaVisitCount } from './areaMap.ts';
import { areaRoomEvent, buildAreaBattles, conquestStops, LOCAL_BRANCH_CONQUEST_VERSION, type AreaSite, type ConquestVersion } from './conquestAreas.ts';
import { createRun, replayRun, runReducer, type RunAction, type RunState } from './run.ts';
import { restoreLoggedRun, saveLoggedRun } from './runSave.ts';
import { STOPS_PER_REGION } from './rules.ts';
import { botAction } from './testBot.ts';

const SITE: AreaSite = { name: 'Birch Grove', map: 'Elven Forest', kind: 'field', flavour: '' };
const SEED: AreaBranchSeed = { dailyKey: 'fork-regression', stop: 1, attempt: 0, version: LOCAL_BRANCH_CONQUEST_VERSION };

/** Builds a post-battle fixture without changing combat or progression rules. */
function camp(site = SITE, version: ConquestVersion = LOCAL_BRANCH_CONQUEST_VERSION, stop = 1): RunState {
  const run = createRun(SEED.dailyKey, undefined, 0, 0, [], undefined, 1, undefined, false, version);
  const options = conquestStops(SEED.dailyKey, stop, undefined, version);
  const destination = { ...options[0]!, site };
  return { ...run, stop, hp: 20, area: { site, stop: destination,
    battles: buildAreaBattles(site, SEED.dailyKey, stop, 0, version), battle: 0, wave: 0 }, phase: { kind: 'area-camp', explored: 0 } };
}

/** Returns a memory-backed save store to exercise real log restoration. */
function store() {
  const values = new Map<string, string>();
  return { get length() { return values.size; }, key: (index: number) => [...values.keys()][index] ?? null,
    getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value); } };
}

void test('every eligible general area has a distinct reward fork and varied deterministic layouts', () => {
  const signatures = new Set<string>();
  for (const site of [SITE, { ...SITE, kind: 'depths' as const, map: 'Dungeon' }, { ...SITE, map: 'Road' }]) {
    const positions = new Set<string>();
    for (let seed = 0; seed < 20; seed++) {
      const context = { ...SEED, dailyKey: 'layout-' + seed };
      const battles = buildAreaBattles(site, context.dailyKey, 1, 0, 6);
      for (const [index, battle] of battles.entries()) {
        const branches = areaBranches(site, battle, index, context);
        assert.equal(branches.length, 2);
        assert.equal(new Set(branches.map(branch => branch.room)).size, 2);
        assert.equal(branches.filter(branch => branch.event.heal).length, 1);
        assert.equal(branches.filter(branch => branch.event.reward).length, 1);
      }
      const nodes = branchMapNodes(areaMapNodes(site, battles), site, battles, context);
      positions.add(JSON.stringify(nodes.filter(node => node.fork !== undefined).map(node => [node.x, node.y])));
      assert.deepEqual(nodes, branchMapNodes(areaMapNodes(site, battles), site, battles, JSON.parse(JSON.stringify(context))));
      signatures.add(JSON.stringify(nodes));
    }
    assert.ok(positions.size > 1, site.map + ' should vary its fork positions across seeds');
  }
  assert.ok(signatures.size > 8);
});

void test('either chosen sibling closes the other in the reducer, including unindexed and reloaded inputs', () => {
  const run = camp();
  const branches = areaBranches(SITE, run.area!.battles[0]!, 0, SEED);
  for (const chosen of branches) {
    const sibling = branches.find(branch => branch.room !== chosen.room)!;
    const action: RunAction = { type: 'areaCamp', choice: 'explore', room: chosen.room };
    const next = runReducer(run, action);
    assert.notEqual(next, run);
    assert.equal(next.phase.kind, 'area-camp');
    assert.ok(branchClosed(branches, sibling.room, next.phase.visited ?? []));
    assert.equal(runReducer(next, { ...action, room: sibling.room }), next);
    assert.equal(runReducer(next, action), next);
    const restored: RunState = JSON.parse(JSON.stringify(next));
    assert.equal(runReducer(restored, { ...action, room: sibling.room }), restored);
    assert.deepEqual([action, { ...action, room: sibling.room }].reduce(runReducer, run), next);
    let implicit = next;
    for (let visit = 0; visit < 5; visit++) implicit = runReducer(implicit, { type: 'areaCamp', choice: 'explore' });
    assert.equal(implicit.phase.kind, 'area-camp');
    assert.ok(!implicit.phase.visited?.includes(sibling.room));
  }
});

void test('old saves and ranked generation stay gated; real saved logs retain their issued version', () => {
  for (const version of [4, 5, 6] as const) {
    const initial = createRun(SEED.dailyKey, undefined, 0, 0, [], undefined, 1, undefined, false, version);
    const actions: RunAction[] = [{ type: 'chooseStop', option: 0 }];
    const run = actions.reduce(runReducer, initial);
    const storage = store();
    saveLoggedRun({ run, actions, attempt: 0, initialRings: initial.character.ringProgress }, storage);
    const restored = restoreLoggedRun(SEED.dailyKey, storage);
    assert.equal(restored.run.conquestVersion, version);
    assert.deepEqual(restored.run, replayRun(SEED.dailyKey, actions, initial.character.ringProgress, 0, 0, [], undefined, 1, undefined, false, version));
    const battle = camp().area!.battles[0]!;
    assert.equal(areaBranches(SITE, battle, 0, { ...SEED, version }).length, version === 6 ? 2 : 0);
  }
  assert.equal(createRun('unversioned').conquestVersion, undefined);
});

void test('a real new local run reaches a fork, saves the choice, and replays identically after reload', () => {
  const day = 'fork-live';
  const initial = createRun(day, undefined, 0, 0, [], undefined, 1, undefined, false, 6);
  const actions: RunAction[] = [{ type: 'chooseStop', option: 1 }];
  let run = actions.reduce(runReducer, initial);
  for (let step = 0; step < 200 && run.phase.kind !== 'area-camp' && run.phase.kind !== 'fallen'; step++) {
    const action: RunAction = run.area?.respite ? { type: 'battleRespite', choice: 'rest' } : botAction(run);
    const next = runReducer(run, action);
    assert.notEqual(next, run);
    actions.push(action);
    run = next;
  }
  assert.equal(run.phase.kind, 'area-camp');
  const area = run.area!;
  const context = { dailyKey: day, attempt: run.attempt, stop: run.stop, version: run.conquestVersion };
  const branches = areaBranches(area.site, area.battles[area.battle]!, area.battle, context);
  assert.equal(branches.length, 2);
  const choice: RunAction = { type: 'areaCamp', choice: 'explore', room: branches[0]!.room };
  actions.push(choice);
  run = runReducer(run, choice);
  const storage = store();
  saveLoggedRun({ run, actions, attempt: 0, initialRings: initial.character.ringProgress,
    profile: { id: 'local-test-v6', wins: 0, cardRules: 1, progressionVersion: 2, vigorVersion: 1, conquestVersion: 6 } }, storage);
  const restored = restoreLoggedRun(day, storage);
  assert.deepEqual(restored.run, run);
  assert.deepEqual(restored.actions, actions);
  assert.deepEqual(replayRun(day, actions, initial.character.ringProgress, 0, 0, [], undefined, 1, undefined, false, 6), run);
  assert.equal(runReducer(restored.run, { type: 'areaCamp', choice: 'explore', room: branches[1]!.room }), restored.run);
});

void test('fixed bosses, capitals, secrets, village specialties, encounters and story routes stay unchanged', () => {
  const sites: AreaSite[] = [
    { ...SITE, kind: 'city', cityBoss: 'twinAxeKnight' }, { ...SITE, kind: 'capital' }, { ...SITE, kind: 'secret', secretBoss: 'greed' },
    { ...SITE, kind: 'dragon', dragon: 'tempestWyrm' }, { ...SITE, map: 'Village Green' },
  ];
  for (const site of sites) {
    const battles = buildAreaBattles(site, SEED.dailyKey, 1, 0, 5);
    const nodes = areaMapNodes(site, battles, true);
    assert.deepEqual(branchMapNodes(nodes, site, battles, SEED), nodes);
    assert.deepEqual(buildAreaBattles(site, SEED.dailyKey, 1, 0, 6), battles);
  }
  for (let stop = 1; stop <= 8; stop++) assert.deepEqual(conquestStops(SEED.dailyKey, stop, undefined, 6), conquestStops(SEED.dailyKey, stop, undefined, 5));
});

void test('secret events and story clue slots are never replaced or closed by a fork', () => {
  const site: AreaSite = { ...SITE, kind: 'depths', map: 'Dungeon' };
  for (const stop of [1, STOPS_PER_REGION * 2 + 1, STOPS_PER_REGION * 5 + 1]) {
    const run = camp(site, 6, stop);
    const battle = run.area!.battles[0]!;
    const count = areaVisitCount(site, battle);
    const branches = areaBranches(site, battle, 0, { ...SEED, stop });
    for (let room = 0; room < count; room++) {
      const original = areaRoomEvent(SEED.dailyKey, stop, site, 0, { ...battle, rooms: count }, room, true);
      if (!original.secret && !(room === 0 && stop !== 1)) continue;
      assert.ok(!branches.some(branch => branch.room === room));
      const chosen = runReducer(run, { type: 'areaCamp', choice: 'explore', room: branches[0]!.room });
      const fixed = runReducer(chosen, { type: 'areaCamp', choice: 'explore', room });
      assert.notEqual(fixed, chosen);
      assert.equal(fixed.phase.kind, 'area-camp');
      const legacy = runReducer({ ...run, conquestVersion: 5 }, { type: 'areaCamp', choice: 'explore', room });
      assert.equal(legacy.phase.kind, 'area-camp');
      assert.equal(fixed.phase.event?.title, legacy.phase.event?.title);
    }
  }
});
