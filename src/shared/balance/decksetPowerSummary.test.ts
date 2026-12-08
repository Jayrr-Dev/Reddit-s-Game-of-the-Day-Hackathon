import assert from 'node:assert/strict';
import test from 'node:test';
import { scoreDecksetCard } from './decksetCostCurve.ts';
import { summarizeDecksetPower } from './decksetPowerSummary.ts';

void test('deck power weights each card by play cost and graphs each card relative to 100%', () => {
  const ids = ['boneWard', 'bloodPact', 'backhand'] as const;
  const scores = ids.map(scoreDecksetCard);
  const power = summarizeDecksetPower(ids);
  assert.equal(power.percent, Math.round(100 *
    scores.reduce((sum, score) => sum + score.benefit, 0) /
    scores.reduce((sum, score) => sum + score.cost, 0)));
  assert.deepEqual(power.counts, { below: 1, on: 1, above: 1 });
  assert.deepEqual(power.rows.map(row => row.id), ['bloodPact', 'boneWard', 'backhand']);
  assert.ok(power.scale >= 100 && power.scale >= (power.rows[0]?.percent ?? 0));
});

void test('an empty set is not assigned an artificial power rating', () => {
  assert.equal(summarizeDecksetPower([]).percent, null);
});
