import test from 'node:test';
import assert from 'node:assert/strict';
import { rioBoltPath } from './rioTwinMotion.ts';
import { rioLightningAnchorPair } from './rioTwinMotion.ts';

void test('each Twin Lightning streak is one connected path from the emitting seal to the player', () => {
  const left = rioBoltPath({ x: 300, y: 144 }, { x: 520, y: 342 }, 'left');
  const right = rioBoltPath({ x: 740, y: 144 }, { x: 520, y: 342 }, 'right');
  assert.match(left, /^M 300 144 .* L 520 342$/);
  assert.match(right, /^M 740 144 .* L 520 342$/);
  assert.equal(left.match(/\bM\b/g)?.length, 1);
  assert.equal(right.match(/\bM\b/g)?.length, 1);
});

void test('Twin Lightning gives narrow and wide arena seals separate fixed anchors', () => {
  const pair = rioLightningAnchorPair(.50, .135);
  assert.equal(Number(pair.left.toFixed(2)), .33);
  assert.equal(Number(pair.right.toFixed(2)), .67);
  for (const proposedX of [0, .2, .5, .8, 1]) {
    for (const proposedSpread of [.135, .18, .24]) {
      const { left, right } = rioLightningAnchorPair(proposedX, proposedSpread);
      assert.ok(left >= .12 - Number.EPSILON && right <= .88 + Number.EPSILON);
      assert.ok(right - left >= .34 - Number.EPSILON);
      // At the ring's maximum relative width there is room between both hit targets.
      assert.ok(right - left - .176 > .16);
    }
  }
});
