import assert from 'node:assert/strict';
import { test } from 'node:test';
import { burnVisualTier, BURN_RIM } from './burnVisual.ts';

void test('Burn visual tiers step up at 10, 20 and 30 stacks', () => {
  assert.deepEqual([0, 1, 9, 10, 19, 20, 29, 30, 50].map(burnVisualTier), [0, 0, 0, 1, 1, 2, 2, 3, 3]);
  assert.ok(BURN_RIM.every((rim, i) => i === 0 || rim.spread > BURN_RIM[i - 1]!.spread));
});
