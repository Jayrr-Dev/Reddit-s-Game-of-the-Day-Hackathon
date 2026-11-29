import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FROST_TINT_FULL_STACKS, frostTintMatrix, frostTintStrength } from './frostTint.ts';

// --- FROST TINT STRENGTH ---
void test('no Frost means no tint, and the tint deepens with every stack until it caps', () => {
  assert.equal(frostTintStrength(0), 0);
  assert.equal(frostTintStrength(-2), 0);
  const steps = Array.from({ length: FROST_TINT_FULL_STACKS }, (_, i) => frostTintStrength(i + 1));
  steps.reduce((previous, current) => {
    assert.ok(current > previous);
    return current;
  }, 0);
  assert.equal(frostTintStrength(FROST_TINT_FULL_STACKS), 1);
  assert.equal(frostTintStrength(FROST_TINT_FULL_STACKS + 5), 1);
});

// --- FROST TINT MATRIX ---
void test('the colour matrix is the identity at 0 Frost and pushes white toward blue as stacks rise', () => {
  const identity = [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0];
  assert.deepEqual(frostTintMatrix(0), identity);
  // White (1,1,1) through each matrix: blue stays the strongest channel, red falls.
  const whiteOf = (m: readonly number[]) => [0, 1, 2].map((row) => m[row * 5] + m[row * 5 + 1] + m[row * 5 + 2]);
  const [lowR] = whiteOf(frostTintMatrix(1));
  const [fullR, , fullB] = whiteOf(frostTintMatrix(FROST_TINT_FULL_STACKS));
  assert.ok(fullR < lowR && lowR < 1);
  assert.ok(fullB > fullR);
});
