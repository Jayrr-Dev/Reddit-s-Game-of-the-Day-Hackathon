import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FORTUNE_REWARDS, fortuneHealthAfter, resolveFortuneSpin } from './fortuneRewards.ts';

void test('the wheel and matched slot symbols grant the same five prize categories', () => {
  for (const [index, reward] of FORTUNE_REWARDS.entries()) {
    if (reward.kind === 'hazard') continue;
    assert.equal(resolveFortuneSpin('wheel', [index]), reward);
    assert.equal(resolveFortuneSpin('reels', [index, 9, index]), reward);
  }
});

void test('a pair of fangs bites only at the slots and cannot take health below zero', () => {
  assert.equal(resolveFortuneSpin('wheel', [5]), undefined);
  assert.equal(resolveFortuneSpin('reels', [5, 2, 3]), undefined);
  const hazard = resolveFortuneSpin('reels', [2, 5, 5]);
  assert.equal(fortuneHealthAfter(66, hazard), 58);
  assert.equal(fortuneHealthAfter(3, hazard), 0);
});
