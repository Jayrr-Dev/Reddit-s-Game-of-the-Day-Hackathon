import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isItemBag, isWorldKey, ITEMS, itemQuantity, RESPEC_ITEM, spendItem, startingBag } from './items.ts';

void test('a new player starts with three Tomes of Regret and each respec spends one', () => {
  const bag = startingBag();
  assert.equal(itemQuantity(bag, RESPEC_ITEM), 3);
  assert.ok(isItemBag(bag));
  const after = spendItem(bag, RESPEC_ITEM);
  assert.equal(after && itemQuantity(after, RESPEC_ITEM), 2);
  assert.equal(spendItem({ [RESPEC_ITEM]: 0 }, RESPEC_ITEM), null);
});

void test('future keys are stable world item IDs that start at zero and are not granted', () => {
  const keys = ITEMS.filter(item => isWorldKey(item.id));
  assert.equal(keys.length, 4);
  assert.equal(new Set(keys.map(item => item.id)).size, keys.length);
  for (const key of keys) assert.equal(itemQuantity(startingBag(), key.id), 0);
});

void test('saved bags reject unknown items and bad counts', () => {
  assert.equal(isItemBag({ 'gold-bar': 2 }), false);
  assert.equal(isItemBag({ [RESPEC_ITEM]: -1 }), false);
  assert.equal(isItemBag({ [RESPEC_ITEM]: 1.5 }), false);
});
