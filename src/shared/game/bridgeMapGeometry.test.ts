import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { AreaMapNode } from './areaMap.ts';
import { bridgeMapNodes } from './bridgeMapGeometry.ts';
import { CAMPFIRE_ROOM } from './restSites.ts';

const node = (id: string, kind: AreaMapNode['kind'], battle: number, room?: number): AreaMapNode =>
  ({ id, label: id, kind, battle, x: 50, y: 50, ...(room === undefined ? {} : { room }) });

void test('a crossing keeps side stops off the river: only the far-bank encounter offers branches', () => {
  const ids = bridgeMapNodes([
    node('battle-0', 'battle', 0), node('battle-1', 'battle', 1),
    node('water-curio', 'curio', 0, 1), node('water-guard', 'skirmish', 0, 1), node('water-house', 'building', 0, 2),
    node('rest', 'curio', 0, CAMPFIRE_ROOM),
    node('bank-curio', 'curio', 1, 1), node('bank-guard', 'skirmish', 1, 1),
  ]).map(n => n.id);
  assert.deepEqual(ids, ['battle-0', 'battle-1', 'rest', 'bank-curio', 'bank-guard']);
});
