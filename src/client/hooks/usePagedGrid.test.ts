import assert from 'node:assert/strict';
import test from 'node:test';
import { gridCapacity } from './usePagedGrid.ts';

void test('gridCapacity counts whole columns and rows of 13:20 cards', () => {
  // 5 columns of 70px (+6 gap) in 374px, each 107.7px tall: 2 rows in 250px.
  assert.equal(gridCapacity(374, 250, 64, 6), 10);
});

void test('gridCapacity always shows at least one card', () => {
  assert.equal(gridCapacity(20, 20, 64, 6), 1);
});
