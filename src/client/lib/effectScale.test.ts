import assert from 'node:assert/strict';
import test from 'node:test';
import { effectTierOf, fireballPowerOf, fireballScaleOf, magicImpactScaleOf } from './effectScale.ts';

void test('combat visuals grow at five, ten and twenty', () => {
  assert.deepEqual([0, 1, 4, 5, 9, 10, 19, 20, 100].map(effectTierOf),
    [0, 0, 0, 1, 1, 2, 2, 3, 3]);
  for (const scaleOf of [magicImpactScaleOf, fireballScaleOf]) {
    const sizes = [4, 5, 10, 20].map(scaleOf);
    assert.ok(sizes.slice(1).every((size, i) => size > sizes[i]!));
  }
});

void test('meteors favor Burn and raw damage, with a capped max-HP contribution', () => {
  assert.equal(fireballPowerOf(3, 5, 23, 100), 9.5);
  assert.equal(fireballPowerOf(18, 20, 2, 100), 15.5);
  assert.equal(fireballPowerOf(18, 18, 4, 100), 4);
  assert.equal(fireballPowerOf(0, 0, 0, 100), 0);
  const boss = fireballPowerOf(0, 15, 15, 600);
  const squire = fireballPowerOf(0, 15, 15, 30);
  assert.ok(boss > 11 && squire > boss && squire < 19);
  assert.ok(fireballScaleOf(9) > fireballScaleOf(5));
  assert.ok(fireballScaleOf(20) > 2 * fireballScaleOf(3));
  assert.equal(fireballScaleOf(40), fireballScaleOf(100));
});
