import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { damageFractions, healthImpacts, healthLossSpan } from './healthImpacts.ts';

void test('damage overlays scale with real HP loss per hit, not Guard or overkill', () => {
  assert.deepEqual(damageFractions([0, 10, 40, 2], -25, 100), [0, .1, .15, 0]);
  assert.deepEqual(damageFractions([50, 5], 0, 100), [0, 0]);
  assert.deepEqual(damageFractions([0, 5], -5, 50), [0, .1]);
});

void test('player HP waits for projectile impact and does not move on a fully blocked hit', () => {
  const hp = { hp: 66, maxHp: 66 };
  assert.deepEqual(healthImpacts(hp, { ...hp, hp: 52 }, [{ delay: 350, damage: 14 }]),
    [{ delay: 350, hpChange: -14, maxChange: 0 }]);
  assert.deepEqual(healthImpacts(hp, hp, [{ delay: 350, damage: 0 }]), []);
});

void test('staggered hits drain one per blow, limited to real HP even on overkill', () => {
  const before = { hp: 12, maxHp: 66 };
  const after = { hp: 0, maxHp: 66 };
  assert.deepEqual(healthImpacts(before, after, [{ delay: 0, damage: 0 }, { delay: 160, damage: 7 }, { delay: 320, damage: 30 }]),
    [{ delay: 160, hpChange: -7, maxChange: 0 }, { delay: 320, hpChange: -5, maxChange: 0 }]);
});

void test('heals and max HP changes stay exact, even without a damage pop', () => {
  assert.deepEqual(healthImpacts({ hp: 15, maxHp: 66 }, { hp: 30, maxHp: 81 }, []),
    [{ delay: 0, hpChange: 15, maxChange: 15 }]);
});

void test('Shock highlights only the HP lost after the triggering damage', () => {
  assert.deepEqual(healthLossSpan({ hp: 80, maxHp: 100 }, { hp: 50, maxHp: 100 }, 20, 10),
    { start: 50, end: 70 });
  assert.deepEqual(healthLossSpan({ hp: 20, maxHp: 100 }, { hp: 0, maxHp: 100 }, 40, 10),
    { start: 0, end: 10 });
});

void test('Hex highlights its own part of a mixed hit, never neighboring damage', () => {
  const before = { hp: 90, maxHp: 100 };
  const after = { hp: 40, maxHp: 100 };
  assert.deepEqual(healthLossSpan(before, after, 15, 30), { start: 45, end: 60 });
});

void test('Bleed bursts at the HP it removes after the triggering hit', () => {
  const before = { hp: 52, maxHp: 100 };
  assert.deepEqual(healthLossSpan(before, { ...before, hp: 30 }, 12, 10), { start: 30, end: 42 });
  assert.deepEqual(healthLossSpan(before, { ...before, hp: 42 }, 0, 10), { start: 42, end: 42 });
});

void test('Immortal practice shows a strike without marking HP lost', () => {
  const hp = { hp: 50, maxHp: 100 };
  assert.deepEqual(healthLossSpan(hp, hp, 12, 8), { start: 50, end: 50 });
});
