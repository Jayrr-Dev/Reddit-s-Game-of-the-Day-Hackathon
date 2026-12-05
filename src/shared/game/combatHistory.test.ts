import assert from 'node:assert/strict';
import { test } from 'node:test';
import { historyThumbnails } from './combatHistory.ts';
import type { CombatHistoryRecord } from './types.ts';

void test('history keeps one entry per play and folds later Hex bursts into the curse that laid them', () => {
  const entries: CombatHistoryRecord[] = [
    { turn: 1, cost: 0, cardId: 'hemorrhage', damage: 0 },
    { turn: 1, event: 'status', subject: 'Squire', status: 'hex', detail: 'Hex +1 (1 total)' },
    { turn: 1, cost: 1, cardId: 'backhand', damage: 6 },
    { turn: 1, event: 'hexDamage', subject: 'Squire', status: 'hex', damage: 4, detail: 'Hex dealt 4 damage' },
    { turn: 1, event: 'death', subject: 'Squire', detail: 'Defeated' },
    { turn: 1, heroId: 'archer', attackName: 'Shot', attackType: 'range', hpLost: 3, guardLost: 0 } as CombatHistoryRecord,
    { turn: 1, event: 'hexDamage', subject: 'Archer', status: 'hex', damage: 18, detail: 'Hex dealt 18 damage' },
    { turn: 1, event: 'hexDamage', subject: 'Villain', status: 'hex', damage: 5, detail: 'Hex dealt 5 damage' },
  ];
  const rows = historyThumbnails(entries);
  assert.deepEqual(rows.map(row => 'cardId' in row ? row.cardId : 'heroId' in row ? row.heroId : 'event'), ['hemorrhage', 'backhand', 'archer']);
  // The 4 landed inside Backhand's play and is already in its 6; the 18 came on the enemy turn.
  assert.deepEqual(rows.map(row => 'damage' in row ? row.damage : undefined), [18, 6, undefined]);
});
