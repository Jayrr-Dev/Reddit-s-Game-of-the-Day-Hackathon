import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rioAttackDepth, rioCelSoleOffset } from './rioAttackDepth.ts';

void test('Rio actions have distinct tells and impacts, and bookend transform at neutral', () => {
  for (const [pose, name, end, contactMs, peak] of [
    ['attack', 'Triple Slice', 452, 160, 1.129],
    ['attack', 'Crossed Talon', 452, 160, 1.185],
    ['talons', 'Thunder Talons', 560, 432, 1.041],
    ['smite', 'Smite', 535, 225, 1.165],
  ] as const) {
    const curve = rioAttackDepth(pose, name, end);
    assert.deepEqual(curve[0], { ms: 0, scale: 1, pitch: 0, yaw: 0 });
    assert.deepEqual(curve.at(-1), { ms: end, scale: 1, pitch: 0, yaw: 0 });
    assert.equal(curve.find(frame => frame.ms === contactMs)?.scale, peak);
    if (pose === 'talons') assert.ok(curve.every(frame => frame.scale >= 1 && frame.pitch >= 0));
    else assert.ok(curve.some(frame => frame.scale < 1));
    assert.ok(curve.every((frame, index) => !index || frame.ms > curve[index - 1]!.ms));
  }
});

void test('depth staging keeps the original Thunder Talons contacts on the planted sole line', () => {
  for (const contact of [2, 4, 6]) assert.ok(Math.abs(rioCelSoleOffset('talons', contact)) <= 100 / 512);
  assert.equal(rioCelSoleOffset('attack', 2), (501 - 478) / 512 * 100);
  assert.equal(rioCelSoleOffset('smite', 3, 1.42), (501 - 376) / 512 * 1.42 * 100);
});
