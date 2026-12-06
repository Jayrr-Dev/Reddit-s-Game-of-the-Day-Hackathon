import assert from 'node:assert/strict';
import { test } from 'node:test';
import { progressionFromWins } from './character.ts';
import { createRun, profileLevelSync, runReducer } from './run.ts';

// --- HELPERS ---
/** A fresh scaled-XP Story run whose profile started at the given totals. */
const runAt = (wins: number, bonusXp = 0) =>
  createRun('2026-12-06', undefined, 0, wins, [], undefined, undefined, undefined, false, undefined, 0, false, bonusXp);

void test('a saved run catches up to the profile level earned elsewhere', () => {
  const run = runAt(3);
  const profile = { wins: 40, xpStartWins: 0, bonusXp: 900 };
  const action = profileLevelSync(run, profile);
  assert.ok(action);
  const synced = runReducer(run, action);
  assert.deepEqual({ level: synced.character.level, xp: synced.character.xp }, progressionFromWins(40, false, 0, 900));
});

void test('a profile behind the run never lowers the run level', () => {
  const run = runAt(40);
  assert.equal(profileLevelSync(run, { wins: 3, xpStartWins: 0, bonusXp: 0 }), undefined);
  assert.equal(runReducer(run, { type: 'syncLevel', wins: 3, xpStartWins: 0, bonusXp: 0 }), run);
});

void test('old fixed-curve runs keep their own level', () => {
  const legacy = createRun('2026-12-06', undefined, 0, 3, [], undefined, undefined, undefined, true);
  assert.equal(profileLevelSync(legacy, { wins: 40, xpStartWins: 0, bonusXp: 0 }), undefined);
});
