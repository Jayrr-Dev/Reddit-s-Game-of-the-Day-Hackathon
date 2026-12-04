import assert from 'node:assert/strict';
import { test } from 'node:test';
import { orderDevEventsByRarity } from './devEventOrder.ts';

void test('Dev Events put Legendary first and preserve editorial order within each tier', () => {
  const rows = [
    { id: 'common', rarity: 'Common' },
    { id: 'legendary-first', rarity: 'Legendary' },
    { id: 'rare', rarity: 'Rare' },
    { id: 'legendary-second', rarity: 'Legendary' },
    { id: 'uncommon', rarity: 'Uncommon' },
    { id: 'epic', rarity: 'Epic' },
  ] as const;
  assert.deepEqual(orderDevEventsByRarity(rows).map(row => row.id),
    ['legendary-first', 'legendary-second', 'epic', 'rare', 'uncommon', 'common']);
  assert.equal(rows[0].id, 'common');
});
