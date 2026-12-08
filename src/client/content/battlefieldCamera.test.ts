import assert from 'node:assert/strict';
import test from 'node:test';
import { battlefieldZoomFor } from './battlefieldCamera.ts';

void test('the Watchtower retains its wide opening and half of each normal forward zoom delta', () => {
  const zooms = [-1, 0, 1, 2, 3].map(rows => Number(battlefieldZoomFor('Giltgate Watchtower', rows).toFixed(4)));
  assert.deepEqual(zooms, [1, 1.03, 1.1425, 1.255, 1.315]);
});

void test('ordinary maps cut forward zoom in half and retain backward zoom', () => {
  for (const map of ["King's Road", 'Giltgate interior', 'Gilded Eclipse', 'constructor']) {
    const zooms = [-3, -1, 0, 1, 2, 4].map(rows => Number(battlefieldZoomFor(map, rows).toFixed(2)));
    assert.deepEqual(zooms, [1, 1.12, 1.24, 1.3, 1.36, 1.42]);
  }
});