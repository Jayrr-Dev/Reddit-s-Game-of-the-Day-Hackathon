import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHeroUnit } from './combat.ts';
import { LATEST_CONQUEST_VERSION, type ConquestVersion } from './conquestAreas.ts';
import { createRun, runReducer, type RunState } from './run.ts';
import { rewardSeedKey, RUN_REWARD_SEEDS_CONQUEST_VERSION } from './runRewardSeeds.ts';

// --- FIXTURES ---
/** Every Story run on the playtest post shares this day key; only the run id differs. */
const POST_DAY = 'shared-post-day';
const RUN_IDS = ['run-a', 'run-b', 'run-c', 'run-d', 'run-e', 'run-f'];

/** A fresh Story run issued with its own server run id, the way the client builds it. */
const storyRun = (runId: string, version: ConquestVersion = LATEST_CONQUEST_VERSION): RunState =>
  createRun(POST_DAY, undefined, 0, 0, [], undefined, 1, undefined, false, version, 0, false, 0, [], false, false, runId);

/** Win every wave of the running battle with one controlled hit each. */
function winBattle(run: RunState): RunState {
  let next = run;
  for (let guard = 0; guard < 20 && next.phase.kind === 'combat'; guard++) {
    const combat = next.phase.combat;
    const last = combat.heroes[0]!;
    const target = { ...createHeroUnit('squire', last.uid, 1), hp: 1, guard: 0, row: 'front' as const, col: 1 };
    next = runReducer({ ...next, phase: { ...next.phase, combat: { ...combat, heroes: [target], energy: 5, hand: ['backhand'], waveArrival: false } } },
      { type: 'playCard', handIndex: 0, targetUid: target.uid });
    if (next.area?.respite) next = runReducer(next, { type: 'battleRespite', choice: 'rest' });
    if (next.area?.wavePending) next = runReducer(next, { type: 'nextBattleWave' });
  }
  return next;
}

/** The Spoils of War offer after the first fight of a run. */
function firstSpoils(runId: string, version?: ConquestVersion): string {
  const won = winBattle(runReducer(storyRun(runId, version), { type: 'chooseStop', option: 0 }));
  assert.equal(won.phase.kind, 'reward');
  return won.phase.offers.join(',');
}

// --- TESTS ---
void test('new Story runs on the same post roll their own Spoils of War', () => {
  const offers = new Set(RUN_IDS.map(id => firstSpoils(id)));
  assert.ok(offers.size > 1, 'every run got the same first Spoils: ' + [...offers].join(' | '));
});

void test('the same run replays the same Spoils, so the server agrees with the client', () => {
  assert.equal(firstSpoils('run-a'), firstSpoils('run-a'));
});

void test('runs issued before the fix keep their original reward seeds', () => {
  const before = (RUN_REWARD_SEEDS_CONQUEST_VERSION - 1) as ConquestVersion;
  assert.equal(rewardSeedKey(storyRun('run-a', before)), POST_DAY);
  assert.equal(new Set(RUN_IDS.map(id => firstSpoils(id, before))).size, 1);
});

void test('Curios and other run rewards seed from the run, not the shared post day', () => {
  assert.notEqual(rewardSeedKey(storyRun('run-a')), rewardSeedKey(storyRun('run-b')));
  const local = { ...storyRun('run-a') };
  delete local.hellGiftKey;
  assert.notEqual(rewardSeedKey(local), rewardSeedKey({ ...local, attempt: 1 }), 'local runs without an id still differ per attempt');
});
