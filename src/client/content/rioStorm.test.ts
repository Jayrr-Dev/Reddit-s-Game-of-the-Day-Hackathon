import assert from 'node:assert/strict';
import test from 'node:test';
import { rioStormActive } from './rioStorm.ts';

test('Rio starts a persistent atmosphere-only storm at half HP, clearing on exit or defeat', () => {
  assert.equal(rioStormActive(false, 101, 200), false);
  assert.equal(rioStormActive(false, 100, 200), true);
  assert.equal(rioStormActive(false, 50, 101), true);
  assert.equal(rioStormActive(false, 51, 101), false);
  assert.equal(rioStormActive(true, 110, 200), true);
  assert.equal(rioStormActive(true, 0, 200), false);
  assert.equal(rioStormActive(false, 0, 200), false);
});
