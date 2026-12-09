import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HEAL_FILL_MS, HEAL_PREVIEW_MS, nextHealFill } from './playerHealth.ts';

const initial = { hp: 36, maxHp: 66, fromHp: 36, startedAt: 0, serial: 0 };

void test('a second heal preserves the prior red edge, including during its fill', () => {
  const first = nextHealFill(initial, 48, 66, 100);
  assert.equal(first.fromHp, 36);
  assert.equal(nextHealFill(first, 56, 66, 200).fromHp, 36);
  assert.equal(nextHealFill(first, 56, 66, 100 + HEAL_PREVIEW_MS + HEAL_FILL_MS / 2).fromHp, 42);
  assert.equal(nextHealFill(first, 56, 66, 100 + HEAL_PREVIEW_MS + HEAL_FILL_MS).fromHp, 48);
});

void test('damage or capacity changes end the heal preview immediately', () => {
  const first = nextHealFill(initial, 48, 66, 100);
  assert.equal(nextHealFill(first, 42, 66, 200).fromHp, 42);
  assert.equal(nextHealFill(first, 56, 72, 200).fromHp, 56);
  assert.equal(nextHealFill(first, 48, 66, 200), first);
});
