import assert from 'node:assert/strict';
import test from 'node:test';
import { xpFillSegments } from './xpFill.ts';

const goal = () => 100;

void test('fills the old level to full, then the new level to its banked XP', () => {
  assert.deepEqual(xpFillSegments({ level: 3, xp: 60 }, { level: 4, xp: 25 }, goal), [
    { level: 3, from: .6, to: 1 },
    { level: 4, from: 0, to: .25 },
  ]);
});

void test('runs a full empty-to-full pass for every level skipped over', () => {
  assert.deepEqual(xpFillSegments({ level: 1, xp: 90 }, { level: 4, xp: 10 }, goal).map(s => s.level), [1, 2, 3, 4]);
});

void test('shows the cap as a full bar', () => {
  assert.deepEqual(xpFillSegments({ level: 9, xp: 50 }, { level: 10, xp: 0 }, level => level >= 10 ? 0 : 100).at(-1),
    { level: 10, from: 0, to: 1 });
});
