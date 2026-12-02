import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CURIO_DESIGNS, INDOOR_CURIO_POOLS, REGIONAL_CURIO_POOLS, curioDesigns, curioSetting } from './curioDesign.ts';
import { CAMPAIGN_REGION_NAMES } from './regionBalance.ts';

void test('curio art is unique per area until the pool is used and includes the cave', () => {
  const ids = CURIO_DESIGNS.map((_, index) => 'curio-' + index);
  const first = curioDesigns('river', ids);
  assert.deepEqual(new Set(first.values()), new Set(CURIO_DESIGNS));
  assert.ok([...first.values()].includes('cave'));
  assert.deepEqual(curioDesigns('river', [...ids].reverse()), first);
  assert.notDeepEqual(curioDesigns('grove', ids), first);
});

void test('castle and building interiors draw from separate furniture pools', () => {

  for (const [setting, pool] of Object.entries(INDOOR_CURIO_POOLS)) {
    const ids = pool.map((_, index) => 'curio-' + index);
    const actual = curioDesigns('indoors', ids, setting as keyof typeof INDOOR_CURIO_POOLS, 2);
    assert.deepEqual(new Set(actual.values()), new Set(pool));
    assert.deepEqual(actual, curioDesigns('indoors', [...ids].reverse(), setting as keyof typeof INDOOR_CURIO_POOLS, 8));
  }
  assert.equal(curioSetting('Royal Court'), 'castle');
  assert.equal(curioSetting('Castle Gates'), 'castle');
  assert.equal(curioSetting('Cathedral Nave'), 'building');
  assert.equal(curioSetting('Dwarf Forge Hall'), 'building');
  for (const map of ['City Square', 'Fallen City', 'Elven Forest', 'Cave', 'Ancient Ruins']) {
    assert.equal(curioSetting(map), 'outdoor');
  }
});

void test('all nine campaign regions have unique signatures and retain the outdoor variety', () => {
  assert.equal(Object.keys(REGIONAL_CURIO_POOLS).length, CAMPAIGN_REGION_NAMES.length);
  assert.equal(new Set(Object.values(REGIONAL_CURIO_POOLS).flat()).size, 27);
  for (const [region, signatures] of Object.entries(REGIONAL_CURIO_POOLS)) {
    const wholePool = [...signatures, ...CURIO_DESIGNS];
    const ids = wholePool.map((_, i) => String(i).padStart(2, '0'));
    const actual = curioDesigns('regional check', ids, 'outdoor', Number(region));
    assert.ok(signatures.some(design => design === actual.get('00')));
    assert.deepEqual(new Set(actual.values()), new Set(wholePool));
  }
  assert.deepEqual(curioDesigns('fallback', ['a'], 'outdoor', 100), curioDesigns('fallback', ['a']));
});
