import assert from 'node:assert/strict';
import { test } from 'node:test';
import { RIO_THUNDERCRY_HOLDS, RIO_THUNDERCRY_IMPACT_MS, RIO_THUNDERCRY_RELEASE_MS, rioThundercryHold } from './rioThundercryMotion.ts';

test('Thundercry opens the beak before the bolt and lands while the peak pose is on screen', () => {
  const peak = RIO_THUNDERCRY_HOLDS.slice(0, 4).reduce<number>((sum, hold) => sum + hold, 0);
  assert.equal(peak, RIO_THUNDERCRY_RELEASE_MS);
  assert.ok(RIO_THUNDERCRY_IMPACT_MS < peak + RIO_THUNDERCRY_HOLDS[4]);
  assert.equal(rioThundercryHold('prime') + rioThundercryHold('release') + rioThundercryHold('impact'), 575);
});
