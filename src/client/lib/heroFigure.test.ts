import { test } from 'node:test';
import assert from 'node:assert/strict';
import { idleSwayScaleOf } from './heroFigure.ts';

void test('idle sway uses the visible silhouette when narrower than the drawing frame', () => {
  assert.equal(idleSwayScaleOf(3, { width: 55, height: 100 }), 0.45);
  assert.equal(idleSwayScaleOf(1), 0.45);
  assert.ok(idleSwayScaleOf(3, { width: 75, height: 100 }) > 0.45);
  assert.ok(idleSwayScaleOf(3, { width: 75, height: 100 }) < 1);
});

void test('broad silhouettes retain full sway even in a narrow drawing frame', () => {
  assert.equal(idleSwayScaleOf(1, { width: 90, height: 75 }), 1);
  assert.equal(idleSwayScaleOf(1.5), 1);
  assert.equal(idleSwayScaleOf(3), 1);
});
