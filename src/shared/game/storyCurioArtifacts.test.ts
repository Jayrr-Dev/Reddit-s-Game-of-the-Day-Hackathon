import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { CURIO_ARTIFACTS_CONQUEST_VERSION, DIRECT_LANE_CONQUEST_VERSION, type ConquestVersion } from './conquestAreas.ts';
import { STOPS_PER_REGION } from './rules.ts';
import { createRun, runReducer, type RunState } from './run.ts';
import { STORY_CURIO_ARTIFACT_IDS, runCurioArtifacts } from './storyCurioArtifacts.ts';
import { STORY_CURIO_RELICS } from './storyCurioRelics.ts';
import { STORY_CURIOS, storyCurioChoices } from './storyCurios.ts';
import { snapshotStoryCurioFight } from './storyCurioTimedModifiers.ts';

// --- FIXTURES ---
const BRAZIER = 'plan-dominion-escarpment-the-fourth-glove';
const HAIL_DOOR = 'rare-glacier-march-the-hail-door';

/** A run standing in front of one Curio, in the given region. */
function atEvent(id: string, version: ConquestVersion, region = 2): RunState {
  const base = createRun('curio-artifact-test:' + id, undefined, 0, 0, [], undefined, 1, undefined, false, version);
  return { ...base, stop: region * STOPS_PER_REGION + 1, deck: [], hp: base.maxHp, storyCurioGold: 100,
    curioEventsSeen: [id], phase: { kind: 'area-camp', explored: 1, storyCurio: { id } } };
}

// --- AUDIT ---
void test('no event choice hands out a bare whole-run boost; big ones are named artifacts', () => {
  for (const event of STORY_CURIOS) {
    for (const choice of storyCurioChoices(event, CURIO_ARTIFACTS_CONQUEST_VERSION)) {
      const effect: { kind: string; duration?: { kind: string } } = choice.effect;
      assert.notEqual(effect.duration?.kind, 'run', event.title + ': ' + choice.label);
    }
  }
});

void test('every Curio artifact and Curio relic has card art', () => {
  for (const id of [...STORY_CURIO_ARTIFACT_IDS, ...Object.keys(STORY_CURIO_RELICS)]) {
    assert.ok(existsSync(new URL('../../client/assets/curio-artifacts/' + id + '.svg', import.meta.url)), id);
  }
});

// --- BEHAVIOUR ---
void test('a big event boost arrives as a named artifact that lasts the whole run', () => {
  const next = runReducer(atEvent(BRAZIER, CURIO_ARTIFACTS_CONQUEST_VERSION), { type: 'storyCurioChoice', choice: 1 });
  assert.deepEqual(next.storyCurioArtifacts, ['quenchedBrazier']);
  assert.ok(next.phase.kind === 'area-camp' && next.phase.storyCurio?.result?.artifact === 'quenchedBrazier');
  assert.deepEqual(runCurioArtifacts(next).map(item => item.name), ['Quenched Brazier']);
  const laterRegion = { ...next, stop: 6 * STOPS_PER_REGION + 1 };
  const modifiers = snapshotStoryCurioFight(laterRegion.storyCurioModifiers, 6).modifiers;
  assert.deepEqual(modifiers.map(modifier => modifier.stat === 'guardGained' && modifier.percent), [20]);
});

void test('a modest event boost ends when the run leaves its region', () => {
  const next = runReducer(atEvent(HAIL_DOOR, CURIO_ARTIFACTS_CONQUEST_VERSION, 2), { type: 'storyCurioChoice', choice: 1 });
  assert.equal(next.storyCurioArtifacts, undefined);
  assert.equal(snapshotStoryCurioFight(next.storyCurioModifiers, 2).modifiers.length, 1);
  assert.equal(snapshotStoryCurioFight(next.storyCurioModifiers, 3).modifiers.length, 0);
});

void test('runs issued before v89 keep the whole-run boost they were promised', () => {
  const next = runReducer(atEvent(HAIL_DOOR, DIRECT_LANE_CONQUEST_VERSION, 2), { type: 'storyCurioChoice', choice: 1 });
  assert.equal(snapshotStoryCurioFight(next.storyCurioModifiers, 3).modifiers.length, 1);
});
