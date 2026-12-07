import assert from 'node:assert/strict';
import test from 'node:test';
import { momentumGainOf } from './momentumImpact.ts';

void test('Momentum activating from none shows its bonus at its tier', () => {
  assert.deepEqual(momentumGainOf(1, 1.5), { percent: 50, tier: 1 });
});

void test('Momentum rising to a higher level shows the new total at the higher tier', () => {
  assert.deepEqual(momentumGainOf(1.5, 1.75), { percent: 75, tier: 2 });
  assert.deepEqual(momentumGainOf(1.5, 2), { percent: 100, tier: 3 });
});

void test('Momentum held, spent or lowered shows nothing', () => {
  assert.equal(momentumGainOf(1.5, 1.5), undefined);
  assert.equal(momentumGainOf(1.5, 1), undefined);
});
