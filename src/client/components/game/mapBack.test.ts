import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mapBackStep } from './mapBack.ts';

void test('the map back arrow climbs area, region, world, then main menu without looping', () => {
  assert.deepEqual(mapBackStep('area'), { to: 'region', label: 'Back to region' });
  assert.deepEqual(mapBackStep('region'), { to: 'world', label: 'Back to world map' });
  assert.deepEqual(mapBackStep('world'), { to: 'main-menu', label: 'Back to main menu' });
});
