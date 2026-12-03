import assert from 'node:assert/strict';
import test from 'node:test';
import { BATTLE_JEWELRY, creditBattleJewelry, latestVictoryDrop, victoryJewelryDrops } from './battleJewelry.ts';
import { BATTLE_DROP_WEIGHTS, victoryItemDrops, victoryItemReceipts } from './gold.ts';
import { RESPEC_ITEM } from './items.ts';
import { isShopRingId, readShopWallet, shopGoldBalance, type ShopWallet } from './ringShop.ts';

// --- FIXTURES ---
const victories = Array.from({ length: 60 }, (_, stop) => ({ stop, encounter: stop % 2 ? 'horde' : 'elite' } as const));
/** The first run whose battles drop at least one piece of equipment. */
const runWithJewelry = Array.from({ length: 200 }, (_, i) => 'gear-' + i)
  .find(runId => victoryItemDrops(runId, victories).includes(BATTLE_JEWELRY))!;
const emptyWallet = (): ShopWallet => ({ items: {}, boxes: {} });

void test('equipment is a battle drop as common as a Tome of Regret', () => {
  assert.equal(BATTLE_DROP_WEIGHTS[BATTLE_JEWELRY], BATTLE_DROP_WEIGHTS[RESPEC_ITEM]);
  assert.ok(runWithJewelry);
  const drops = victoryItemDrops(runWithJewelry, victories);
  const jewelry = victoryJewelryDrops(runWithJewelry, victories);
  assert.equal(jewelry.length, drops.filter(drop => drop === BATTLE_JEWELRY).length);
  assert.ok(jewelry.every(({ jewelry: id }) => isShopRingId(id)));
  // Equipment is not a bag item: every drop is either an item receipt or a jewelry drop.
  assert.equal(victoryItemReceipts(runWithJewelry, victories).length + jewelry.length, drops.filter(Boolean).length);
});

void test('battle jewelry joins the collection for free, once, and survives a save', () => {
  const [drop] = victoryJewelryDrops(runWithJewelry, victories);
  const credited = creditBattleJewelry(emptyWallet(), [drop!])!;
  assert.equal(credited.items[drop!.jewelry], 0);
  assert.equal(shopGoldBalance(500, credited), 500);
  assert.deepEqual(readShopWallet(JSON.stringify(credited)), credited);
  // Replaying the same run end grants nothing new.
  assert.equal(creditBattleJewelry(credited, [drop!]), undefined);
});

void test('a battle drop of a piece already owned is skipped', () => {
  const [drop] = victoryJewelryDrops(runWithJewelry, victories);
  const owned: ShopWallet = { items: { [drop!.jewelry]: 150 }, boxes: {} };
  assert.equal(creditBattleJewelry(owned, [drop!]), undefined);
});

void test('the Spoils screen shows the same jewelry the server credits', () => {
  const index = victoryItemDrops(runWithJewelry, victories).indexOf(BATTLE_JEWELRY);
  const [first] = victoryJewelryDrops(runWithJewelry, victories);
  assert.deepEqual(latestVictoryDrop(runWithJewelry, victories.slice(0, index + 1)), { jewelry: first!.jewelry });
});
