import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { AreaMapNode } from './areaMap.ts';
import { visitKind } from './mapVisitKind.ts';
import { REGIONAL_INN_ROOM } from './mapShops.ts';
import { CAMPFIRE_ROOM } from './restSites.ts';

const restSite: AreaMapNode = { id: 'trail-campfire', label: 'Rest Site', kind: 'curio', battle: 0, room: CAMPFIRE_ROOM, x: 50, y: 29 };

void test('a Rest Site stop is a rest visit', () => {
  assert.equal(visitKind(restSite, []), 'rest');
});

void test('a Skirmish guarding a Rest Site or Inn is a fight, not a rest', () => {
  for (const room of [CAMPFIRE_ROOM, REGIONAL_INN_ROOM])
    assert.equal(visitKind({ ...restSite, id: 'skirmish-0-' + room, label: 'Skirmish', kind: 'skirmish', room }, []), 'fight');
});
