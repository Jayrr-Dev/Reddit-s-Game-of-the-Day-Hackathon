import assert from 'node:assert/strict';
import { test } from 'node:test';
import { crimsonGroundPoint } from './crimsonExplosion.ts';

const field = { left: 100, top: 60, width: 760, height: 500 };

void test('Crimson Explosion lands at the grounded feet of a single off-center enemy', () => {
  assert.deepEqual(crimsonGroundPoint(field, [{ left: 615, width: 70, bottom: 220 }]), { x: 650, y: 220 });
});

void test('Crimson Explosion centers its impact across the occupied lanes and ranks', () => {
  const enemy = (x: number, y: number) => ({ left: x - 20, width: 40, bottom: y });
  const targets = [enemy(320, 215), enemy(480, 215), enemy(480, 295)];
  assert.deepEqual(crimsonGroundPoint(field, targets), { x: 400, y: 255 });
  assert.deepEqual(crimsonGroundPoint(field, [...targets].reverse()), { x: 400, y: 255 });
});

void test('Crimson Explosion bounds partial offscreen formations and still has an empty-field fallback', () => {
  assert.deepEqual(crimsonGroundPoint(field, [{ left: 50, width: 30, bottom: 500 }]), { x: 100, y: 500 });
  assert.deepEqual(crimsonGroundPoint(field, []), { x: 480, y: 370 });
});
