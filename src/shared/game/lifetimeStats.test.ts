import assert from 'node:assert/strict';
import test from 'node:test';
import { addStoryRunToLifetimeStats, countsForLifetimeStats, isLifetimeStats } from './lifetimeStats.ts';
import { createRun, runReducer, type RunStats } from './run.ts';
import { startCombat } from './combat.ts';

void test('Story lifetime stats count genuine endings, not abandonment or a run in progress', () => {
  const base = createRun('2026-12-01');
  assert.equal(countsForLifetimeStats(base), false);
  assert.equal(countsForLifetimeStats(runReducer(base, { type: 'abandon' })), false);
  assert.equal(countsForLifetimeStats({ phase: { kind: 'conquered' } }), true);
  const combat = startCombat({ hp: 1, maxHp: 1, deck: base.deck, heroIds: ['squire'], seed: 0, might: 1 });
  assert.equal(countsForLifetimeStats({ phase: { kind: 'fallen', battlefield: { stop: { kind: 'horde', heroIds: ['squire'] }, combat } } }), true);
});

void test('Story totals only summarize credited finishes and label the first tracked day', () => {
  const stats: RunStats = { wavesCleared: 10, heroesSlain: 30, regionsConquered: 1, turns: 42 };
  const first = addStoryRunToLifetimeStats(undefined, stats, '2026-12-01');
  const second = addStoryRunToLifetimeStats(first, { wavesCleared: 0, heroesSlain: 8, regionsConquered: 0, turns: 12 }, '2026-12-02');
  assert.deepEqual(second, { storyRunsCompleted: 2, enemiesKilled: 38, wavesCleared: 10, regionsConquered: 1, trackedSince: '2026-12-01' });
  assert.ok(isLifetimeStats(JSON.parse(JSON.stringify(second))));
  assert.equal(isLifetimeStats({ ...second, enemiesKilled: -1 }), false);
  assert.equal(isLifetimeStats({ ...second, trackedSince: 'recently' }), false);
});
