import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { AreaMapNode } from './areaMap.ts';
import { pinsClash, spacePins } from './pinSpacing.ts';
import { OUTDOOR_AREA_EXIT } from './roadsideCurios.ts';

const pin = (id: string, x: number, y: number): AreaMapNode => ({ id, label: id, kind: 'curio', battle: 0, x, y });

void test('a stop under the Exit door moves clear of it', () => {
  const [curio] = spacePins([pin('curio', 50, 12)], [OUTDOOR_AREA_EXIT]);
  assert.ok(!pinsClash(curio!, OUTDOOR_AREA_EXIT));
});

void test('a service pin squeezed between two stops finds a free height instead of bouncing', () => {
  const spaced = spacePins([pin('fork', 78, 16), pin('below', 76, 30), pin('smith', 76, 17)]);
  for (const [i, a] of spaced.entries()) for (const b of spaced.slice(i + 1)) assert.ok(!pinsClash(a, b), a.id + ' / ' + b.id);
  assert.deepEqual(spaced.slice(0, 2), [pin('fork', 78, 16), pin('below', 76, 30)], 'earlier pins stay put');
});
