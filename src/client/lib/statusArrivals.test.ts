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