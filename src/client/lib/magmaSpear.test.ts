import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MAGMA_SPEAR_FLIGHT_MS, planMagmaSpear } from './magmaSpear.ts';

void test('the magma spear lands its first hit on the flight beat, then pierces each later target after a hit-stop', () => {
  const plan = planMagmaSpear({ x: 0, y: 0 }, [{ x: 100, y: 0 }, { x: 100, y: 200 }], MAGMA_SPEAR_FLIGHT_MS);
  assert.ok(plan);
  assert.equal(plan.hits[0]!.atMs, MAGMA_SPEAR_FLIGHT_MS);
  assert.ok(plan.hits[1]!.atMs > MAGMA_SPEAR_FLIGHT_MS + 200 / (100 / (MAGMA_SPEAR_FLIGHT_MS - 120)));
  // It winds back before the throw, and turns 90 degrees at the first pierce.
  assert.ok(plan.poses[1]!.x < 0);
  assert.deepEqual(plan.poses.slice(2, 4).map(pose => pose.angleDeg), [0, 90]);
  assert.ok(plan.durationMs > plan.hits[1]!.atMs);
});

void test('the magma spear plans nothing without a target', () => {
  assert.equal(planMagmaSpear({ x: 0, y: 0 }, [], 400), null);
});
