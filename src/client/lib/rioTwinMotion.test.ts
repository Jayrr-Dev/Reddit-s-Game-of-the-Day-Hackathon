import test from 'node:test';
import assert from 'node:assert/strict';
import { rioBoltPath } from './rioTwinMotion.ts';

void test('each Twin Lightning streak is one connected path from the emitting seal to the player', () => {
  const left = rioBoltPath({ x: 300, y: 144 }, { x: 520, y: 342 }, 'left');
  const right = rioBoltPath({ x: 740, y: 144 }, { x: 520, y: 342 }, 'right');
  assert.match(left, /^M 300 144 .* L 520 342$/);
  assert.match(right, /^M 740 144 .* L 520 342$/);
  assert.equal(left.match(/\bM\b/g)?.length, 1);
  assert.equal(right.match(/\bM\b/g)?.length, 1);
});
