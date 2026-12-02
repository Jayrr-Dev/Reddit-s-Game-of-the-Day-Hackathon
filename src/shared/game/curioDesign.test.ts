import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CURIO_DESIGNS, curioDesigns } from './curioDesign.ts';

void test('curio art is unique per area until the pool is used and includes the cave', () => {
  const ids = CURIO_DESIGNS.map((_, index) => 'curio-' + index);
  const first = curioDesigns('river', ids);
  assert.deepEqual(new Set(first.values()), new Set(CURIO_DESIGNS));
  assert.ok([...first.values()].includes('cave'));
  assert.deepEqual(curioDesigns('river', [...ids].reverse()), first);
  assert.notDeepEqual(curioDesigns('grove', ids), first);
});
