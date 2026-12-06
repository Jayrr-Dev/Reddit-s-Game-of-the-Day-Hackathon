import assert from 'node:assert/strict';
import { test } from 'node:test';
import { NO_STATUSES } from '../../shared/game/combatant.ts';
import { gainedStatusIds } from './statusArrivals.ts';

void test('status arrivals show fresh buffs and debuffs, not refreshes or removals', () => {
  const before = { ...NO_STATUSES, armor: 2, frost: 1 };
  const after = { ...before, armor: 3, frost: 0, momentum: 1, hex: 2 };
  assert.deepEqual(new Set(gainedStatusIds(before, after)), new Set(['momentum', 'hex']));
  assert.deepEqual(gainedStatusIds(after, after), []);
  assert.deepEqual(gainedStatusIds({ ...after, momentum: 0 }, after), ['momentum']);
});

void test('a ward refresh announces Protection even when its tier is unchanged', () => {
  const before = { ...NO_STATUSES, protection: 1, armor: 3 };
  assert.deepEqual(gainedStatusIds(before, before, false, true), ['protection']);
  assert.deepEqual(gainedStatusIds(before, before), []);
  assert.deepEqual(gainedStatusIds(before, { ...before, protection: 0 }, false, true), []);
});

void test('Whiteout replays the Frost arrival without reannouncing other status stacks', () => {
  const before = { ...NO_STATUSES, frost: 5, armor: 2 };
  assert.deepEqual(gainedStatusIds(before, { ...before, frost: 9, armor: 3 }, true), ['frost']);
  assert.deepEqual(gainedStatusIds(before, before, true), ['frost']);
  assert.deepEqual(gainedStatusIds(before, before), []);
  assert.deepEqual(gainedStatusIds(before, { ...before, frost: 0 }, true), []);
  assert.deepEqual(gainedStatusIds(NO_STATUSES, before, true).filter(id => id === 'frost'), ['frost']);
});