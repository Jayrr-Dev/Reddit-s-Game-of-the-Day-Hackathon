import assert from 'node:assert/strict';
import test from 'node:test';
import { effectTierOf, fireballScaleOf, magicImpactScaleOf } from './effectScale.ts';

test('combat visuals grow at five, ten and twenty', () => {
  assert.deepEqual([0, 1, 4, 5, 9, 10, 19, 20, 100].map(effectTierOf),
    [0, 0, 0, 1, 1, 2, 2, 3, 3]);
  for (const scaleOf of [magicImpactScaleOf, fireballScaleOf]) {
    const sizes = [4, 5, 10, 20].map(scaleOf);
    assert.ok(sizes.slice(1).every((size, i) => size > sizes[i]!));
  }
});
