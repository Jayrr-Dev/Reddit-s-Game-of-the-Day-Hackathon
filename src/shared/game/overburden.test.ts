import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BATTLE_JEWELRY, victoryDropReceipts, type BattleDrop, type GoldVictory } from './gold.ts';
import { createRun, runReducer, type RunState } from './run.ts';
import { LARGER_BACKPACK_CONQUEST_VERSION, OVERBURDEN_CONQUEST_VERSION } from './conquestAreas.ts';
import { HEX_BOX, SHOP_APPLE } from './items.ts';
import { addRunSpoilsJewelry, runOverburden } from './overburden.ts';

function findDrop(drop: BattleDrop): { id: string; key: string; victory: GoldVictory } {
  const victory: GoldVictory = { stop: 2, encounter: 'horde' };
  for (let i = 0; i < 1000; i++) {
    const key = 'overflow-fixture-' + i;
    const receipt = victoryDropReceipts(key, [victory], true).find(x => x.drop === drop);
    if (receipt) return { id: receipt.id, key, victory };
  }
  throw Error('missing drop fixture ' + drop);
}

function base(key: string, ownedCount = 20): RunState {
  const startingCapacity = { stash: 0, carry: 0, backpack: 0, worldItemBag: { items: [], album: [], belt: [] } };
  const initial = createRun('2026-12-08', undefined, 0, 0, [], undefined, 1, undefined, false, OVERBURDEN_CONQUEST_VERSION,
    undefined, false, 0, [], false, false, key, 0, startingCapacity);
  const gear = Array.from({ length: ownedCount }, (_, i) => ({ id: 'old-' + i, name: 'Old gear', slot: 'ring' as const }));
  return { ...initial, character: { ...initial.character, inventory: gear } };
}

void test('an over-capacity battle item enters the run but is not eligible to leave it; freeing space rescues it', () => {
  const { id, key, victory } = findDrop(SHOP_APPLE);
  const run = { ...base(key), goldVictories: [victory] };
  const loot = runOverburden(run);
  assert.deepEqual(loot.atRisk, ['item:' + SHOP_APPLE]);
  assert.equal(loot.pendingItems[SHOP_APPLE], 1);
  assert.deepEqual(loot.keptItems, []);
  assert.equal(loot.deferredItemIds.has(id), true, 'progress must not grant it early');
  const lighter = runReducer(run, { type: 'discardItem', itemId: 'old-0' });
  assert.deepEqual(runOverburden(lighter).keptItems, [{ id, item: SHOP_APPLE }]);
  assert.deepEqual(runOverburden(lighter).atRisk, []);
  assert.equal(run.character.inventory.length, 20);
  const finished = runReducer(run, { type: 'abandon' });
  assert.deepEqual(runOverburden(finished).keptItems, []);
});

void test('existing World Item stacks do not need another slot, and Hex Box is never withheld by this rule', () => {
  const { id, key, victory } = findDrop(SHOP_APPLE);
  const run = base(key);
  const withApple: RunState = { ...run, goldVictories: [victory], startingCapacity: { ...run.startingCapacity!,
    worldItemBag: { items: [SHOP_APPLE], album: [], belt: [] } } };
  assert.deepEqual(runOverburden(withApple).keptItems, [{ id, item: SHOP_APPLE }]);
  const hex = findDrop(HEX_BOX);
  const withHex = runOverburden({ ...base(hex.key), goldVictories: [hex.victory] });
  assert.equal(withHex.deferredItemIds.has(hex.id), false);
  assert.deepEqual(withHex.atRisk, []);
});

void test('battle jewelry is immediately usable, marked red until equipping frees capacity, and credited once by its receipt', () => {
  const { id, key, victory } = findDrop(BATTLE_JEWELRY);
  const run = base(key);
  const after = { ...run, goldVictories: [victory] };
  const found = addRunSpoilsJewelry(run, after);
  assert.equal(found.runSpoilsJewelry?.length, 1);
  const piece = found.runSpoilsJewelry![0]!;
  const item = found.character.inventory.find(item => item.id === piece.copyId)!;
  assert.ok(item);
  assert.deepEqual(runOverburden(found).atRisk, ['jewelry:' + item.id]);
  assert.deepEqual(runOverburden(found).keptJewelry, []);
  const worn = runReducer(found, { type: 'equipItem', slot: item.slot, itemId: item.id });
  assert.deepEqual(runOverburden(worn).atRisk, []);
  assert.equal(runOverburden(worn).keptJewelry[0]?.id, id);
  const removed = runReducer(found, { type: 'discardItem', itemId: item.id });
  assert.deepEqual(runOverburden(removed).keptJewelry, []);
  assert.equal(addRunSpoilsJewelry(found, found), found);
});

void test('pre-change Campaigns and Daily runs keep their historical payout rules', () => {
  const { key, victory } = findDrop(SHOP_APPLE);
  const run = { ...base(key), goldVictories: [victory] };
  const variants: RunState[] = [{ ...run, conquestVersion: LARGER_BACKPACK_CONQUEST_VERSION }, { ...run, rankedDaily: { deck: ['backhand'] } }];
  for (const copy of variants) {
    assert.equal(runOverburden(copy).deferredItemIds.size, 0);
    assert.deepEqual(runOverburden(copy).pendingItems, {});
  }
});
