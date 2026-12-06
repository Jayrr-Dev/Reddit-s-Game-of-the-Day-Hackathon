// --- RECORDED LOCAL ROUTE BOUNDARIES ---
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { areaBranches, branchMapNodes } from './areaBranches.ts';
import { areaMapNodes } from './areaMap.ts';
import { buildAreaBattles, type AreaSite } from './conquestAreas.ts';
import { createRun, replayRun, runReducer, type RunAction, type RunState } from './run.ts';
import { botAction } from './testBot.ts';
import { restoreLoggedRun, saveLoggedRun } from './runSave.ts';
import { createHeroUnit } from './combat.ts';

/** Creates a fixed post-battle room state for transition checks. */
function camp(village = false): RunState {
  const run = createRun('route-check', undefined, 0, 0, [], undefined, 1, undefined, false, 4, undefined, false, 0, [], true);
  assert.equal(run.phase.kind, 'route');
  const site: AreaSite = { name: village ? 'Village Green' : 'Birch Grove', map: village ? 'Village Green' : 'Elven Forest', kind: 'field', flavour: '' };
  return { ...run, area: { site, stop: { ...run.phase.options[0]!, site }, battles: buildAreaBattles(site, run.dailyKey, 1, 0, 4),
    battle: 0, wave: 4, branchRules: 7 }, phase: { kind: 'area-camp', explored: 0 }, hp: 20 };
}

/** Resolves a controlled winning hit through the existing combat reducer. */
function winSkirmish(run: RunState): RunState {
  assert.equal(run.phase.kind, 'combat');
  const hero = run.phase.combat.heroes[0]!;
  const ready: RunState = { ...run, phase: { ...run.phase, combat: { ...run.phase.combat,
    heroes: [{ ...createHeroUnit('squire', hero.uid, 1), hp: 1, guard: 0, row: 'front', col: 1 }], hand: ['backhand'], energy: 5 } } };
  return runReducer(ready, { type: 'playCard', handIndex: 0, targetUid: hero.uid });
}

void test('the new boundary is recorded only on trusted local travel; old opened areas and ranked inputs stay fixed', () => {
  const old = createRun('boundary', undefined, 0, 0, [], undefined, 1, undefined, false, 4);
  const action: RunAction = { type: 'chooseStop', option: 1, localBranches: true };
  assert.deepEqual(runReducer(old, action), runReducer(old, { type: 'chooseStop', option: 1 }));
  const local = { ...old, localMaps: true as const };
  assert.equal(runReducer(local, action).area?.branchRules, 7);
  const legacyEntered = runReducer(local, { type: 'chooseStop', option: 1 });
  assert.equal(legacyEntered.area?.branchRules, undefined);
  assert.equal(runReducer(legacyEntered, action), legacyEntered);
  assert.equal(local.mapLocation, undefined);
  assert.deepEqual(runReducer(local, action).mapLocation, { stop: 1, option: 1 });
});

void test('each route has at least one real scenario and its payoff stays behind victory', () => {
  const initial = camp();
  const area = initial.area!;
  const branches = areaBranches(area.site, area.battles[0]!, 0, { dailyKey: initial.dailyKey, stop: 1, attempt: 0, version: 7 });
  for (const chosen of branches) {
    assert.ok(chosen.skirmish?.waves.length);
    assert.ok(chosen.skirmish.waves.every(wave => wave.heroIds.length > 0 && wave.name === 'Skirmish'));
    const fighting = runReducer(initial, { type: 'areaCamp', choice: 'explore', room: chosen.room });
    assert.equal(fighting.phase.kind, 'combat');
    assert.equal(fighting.hp, initial.hp);
    assert.deepEqual(fighting.deck, initial.deck);
    const sibling = branches.find(branch => branch.room !== chosen.room)!;
    assert.equal(runReducer(fighting, { type: 'areaCamp', choice: 'explore', room: sibling.room }), fighting);
    const won = winSkirmish(fighting);
    assert.equal(won.phase.kind, 'area-camp');
    assert.ok(won.phase.visited?.includes(chosen.room));
    assert.equal(won.area?.battles.length, area.battles.length);
    assert.equal(won.area?.battle, area.battle);
    assert.equal(runReducer(won, { type: 'areaCamp', choice: 'explore', room: sibling.room }), won);
    assert.equal(runReducer(won, { type: 'areaCamp', choice: 'explore', room: chosen.room }), won);
    assert.equal(won.stats.wavesCleared, initial.stats.wavesCleared + 1);
    assert.ok(chosen.event.heal ? won.hp > initial.hp : won.deck.length === initial.deck.length + 1);
  }
});

void test('village side routes retain every fixed service and include actual skirmish nodes', () => {
  const run = camp(true);
  const area = run.area!;
  const nodes = branchMapNodes(areaMapNodes(area.site, area.battles), area.site, area.battles,
    { dailyKey: run.dailyKey, stop: 1, attempt: 0, version: 7 });
  assert.deepEqual(nodes.filter(node => node.kind === 'building').map(node => node.room), [0, 1, 2]);
  assert.equal(nodes.filter(node => node.kind === 'skirmish').length, 2);
  assert.equal(nodes.filter(node => node.fork !== undefined && node.kind === 'curio').length, 2);
  for (const room of [0, 1, 2]) assert.equal(runReducer(run, { type: 'areaCamp', choice: 'explore', room }).phase.kind, 'area-camp');
});

void test('a resumed local V4 log chooses exactly one real skirmish and restores both in-combat and completed exclusions', () => {
  const day = 'fork-live';
  const initial = createRun(day, undefined, 0, 0, [], undefined, 1, undefined, false, 4, undefined, false, 0, [], true);
  const actions: RunAction[] = [{ type: 'chooseStop', option: 1, localBranches: true }];
  let run = actions.reduce(runReducer, initial);
  /** Records normal game inputs until the next camp. */
  const reachCamp = () => {
    for (let step = 0; step < 300 && run.phase.kind !== 'area-camp' && run.phase.kind !== 'fallen'; step++) {
      const action: RunAction = run.area?.respite ? { type: 'battleRespite', choice: 'rest' } : botAction(run);
      const next = runReducer(run, action);
      assert.notEqual(next, run);
      actions.push(action); run = next;
    }
    assert.equal(run.phase.kind, 'area-camp');
  };
  reachCamp();
  const area = run.area!;
  const branches = areaBranches(area.site, area.battles[0]!, 0, { dailyKey: day, stop: 1, attempt: 0, version: 7 });
  const action: RunAction = { type: 'areaCamp', choice: 'explore', room: branches[0]!.room };
  actions.push(action); run = runReducer(run, action);
  assert.equal(run.phase.kind, 'combat');
  assert.deepEqual(replayRun(day, actions, undefined, 0, 0, [], undefined, 1, undefined, false, 4, undefined, false, 0, [], true), run);
  reachCamp();
  const values = new Map<string, string>();
  const storage = { get length() { return values.size; }, key: (index: number) => [...values.keys()][index] ?? null,
    getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value); } };
  saveLoggedRun({ run, actions, attempt: 0, initialRings: initial.character.ringProgress,
    profile: { id: 'old-local-v4', wins: 0, cardRules: 1, progressionVersion: 2, vigorVersion: 1, conquestVersion: 4 } }, storage);
  const restored = restoreLoggedRun(day, storage, true);
  assert.deepEqual(restored.run, run);
  assert.equal(runReducer(restored.run, { ...action, room: branches[1]!.room }), restored.run);
});
