import assert from 'node:assert/strict';
import { test } from 'node:test';
import { areaMapNodes, encounterNode } from './areaMap.ts';
import { buildAreaBattles, type AreaSite } from './conquestAreas.ts';

// A city with two entry routes: Curio 1 sits above route 0, Curio 2 above route 1.
const CITY: AreaSite = { name: 'Veilcross', map: 'Market Square', kind: 'city', flavour: '', cityBoss: 'twinAxeKnight' };

void test('the player marker sits on the entry route actually taken, not the first one', () => {
  const battles = buildAreaBattles(CITY, 'route-check', 14, 0, 5);
  const nodes = areaMapNodes(CITY, battles, true);
  assert.equal(encounterNode(nodes, 0, 1)?.approach, 1, 'route 1 marks its own entry fight');
  assert.equal(encounterNode(nodes, 0, 0)?.approach, 0);
  assert.equal(encounterNode(nodes, 1, 1)?.id, 'battle-1', 'the boss has no route');
});
