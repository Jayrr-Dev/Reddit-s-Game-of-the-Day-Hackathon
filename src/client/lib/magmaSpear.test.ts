import assert from 'node:assert/strict';
import { test } from 'node:test';
import { planMagmaSpear } from './magmaSpear.ts';

void test('the magma spear reaches the first target on the flight beat, then flies straight on to each pierced target', () => {
  const plan = planMagmaSpear({ x: 0, y: 0 }, [{ x: 100, y: 0 }, { x: 100, y: 200 }], 400);
  assert.ok(plan);
  assert.deepEqual(plan.hits.map(hit => hit.atMs), [400, 1200]);
  assert.deepEqual(plan.waypoints.map(point => point.angleDeg), [0, 90, 90, 90]);
  assert.ok(plan.durationMs > 1200);
});

void test('the magma spear plans nothing without a target', () => {
  assert.equal(planMagmaSpear({ x: 0, y: 0 }, [], 400), null);
});
