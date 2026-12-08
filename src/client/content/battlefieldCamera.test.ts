import assert from 'node:assert/strict';
import test from 'node:test';
import { battlefieldZoomFor } from './battlefieldCamera.ts';

void test('the Watchtower starts wide and restores the normal zoom two rows in', () => {
  const zooms = [-1, 0, 1, 2, 3].map(rows => Number(battlefieldZoomFor('Giltgate Watchtower', rows).toFixed(3)));
  assert.deepEqual(zooms, [1, 1.03, 1.255, 1.48, 1.6]);
});

void test('maps without a camera override keep their current behavior', () => {
  for (const map of ["King's Road", 'Giltgate interior', 'Gilded Eclipse', 'constructor']) {
    const zooms = [-3, -1, 0, 1, 2, 4].map(rows => Number(battlefieldZoomFor(map, rows).toFixed(2)));
    assert.deepEqual(zooms, [1, 1.12, 1.24, 1.36, 1.48, 1.6]);
  }
});