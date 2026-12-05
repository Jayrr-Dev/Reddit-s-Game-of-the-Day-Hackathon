import assert from 'node:assert/strict';
import { test } from 'node:test';
import { planMagmaSpear } from './magmaSpear.ts';

void test('the magma spear reaches the nearest target on the flight beat and pierces later ones at the same speed', () => {
  const plan = planMagmaSpear({ x: 0, y: 0 }, [{ x: 300, y: 0 }, { x: 100, y: 0 }], 400);
  assert.ok(plan);
  assert.deepEqual(plan.hits.map(hit => hit.atMs), [400, 1200]);
  assert.equal(plan.angleDeg, 0);
  assert.ok(plan.durationMs > 1200);
});

void test('the magma spear plans nothing without a target', () => {
  assert.equal(planMagmaSpear({ x: 0, y: 0 }, [], 400), null);
});
