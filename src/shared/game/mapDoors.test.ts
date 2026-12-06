import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { AreaTerrain } from './areaMap.ts';
import { nextFightOpensFromStop } from './mapDoors.ts';

void test('no area but a village gets a separate "Next battle" door beside its next Encounter', () => {
  const terrains: AreaTerrain[] = ['road', 'city', 'citadel', 'tunnels', 'bridge', 'woods', 'peak'];
  for (const terrain of terrains) assert.equal(nextFightOpensFromStop(terrain, 'next', true), true, terrain);
  assert.equal(nextFightOpensFromStop('village', 'next', true), false);
  assert.equal(nextFightOpensFromStop('bridge', 'exit', true), false);
});
