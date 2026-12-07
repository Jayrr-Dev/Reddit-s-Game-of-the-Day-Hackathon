import test from 'node:test';
import assert from 'node:assert/strict';
import { canOpenHexBox, createRun } from './run.ts';
import { availableCarryCards } from './carryCards.ts';
import { playCard, startCombat, startPlayerTurn } from './combat.ts';
import { getCard, isCardInPlay, cardsOfRarity } from './cards.ts';
import { sandboxDeckCards } from './sandboxDecks.ts';
import { REALM_APPLE, SHOP_APPLE } from './items.ts';
import { APPLE_QUEST_COUNT, APPLE_QUEST_SPEND, completeMetatronAppleQuest, metatronGoldSpent, readShopWallet, rollMetatronAppleQuest, type ShopWallet } from './ringShop.ts';

void test('Metatron only rolls after the qualifying paid purchase, at one in four odds', () => {
  const day = '2026-12-03:mystery-box-5';
  const events: ShopWallet['events'] = Object.fromEntries(Array.from({ length: 9 }, (_, index) => [
    '2026-11-' + String(index + 10) + ':mystery-box-5', { kind: 'gold', change: -60 },
  ]));
  const old: ShopWallet = { items: {}, boxes: {}, events: { ...events, [day]: { kind: 'gold', change: 180 } } };
  const free: ShopWallet = { ...old, freeBoxes: { [day]: true } };
  assert.equal(metatronGoldSpent(old), APPLE_QUEST_SPEND);
  assert.equal(metatronGoldSpent(free), APPLE_QUEST_SPEND - 100);
  let hits = 0;
  for (let roll = 0; roll < 1000; roll++) {
    const seed = 'purchase-' + roll;
    if (rollMetatronAppleQuest(old, 100, seed).appleQuest === 'offered') hits++;
    assert.equal(rollMetatronAppleQuest(free, 100, seed).appleQuest, undefined);
    assert.equal(rollMetatronAppleQuest(old, 0, seed).appleQuest, undefined);
  }
  assert.ok(hits >= 200 && hits <= 300);
});

void test('the 33-Apples quest grants one hidden, single-play Utility card to the Hell Coffin', () => {
  const wallet = readShopWallet(JSON.stringify({ items: {}, boxes: {}, appleQuest: 'offered' }));
  assert.equal(wallet.appleQuest, 'offered');
  assert.equal(completeMetatronAppleQuest(wallet, { [SHOP_APPLE]: 32, [REALM_APPLE]: 10 }, 'offered'), undefined);
  assert.deepEqual(availableCarryCards(wallet.carry), []);
  const result = completeMetatronAppleQuest(wallet, { [SHOP_APPLE]: APPLE_QUEST_COUNT + 2, [REALM_APPLE]: 10 }, 'offered')!;
  assert.equal(result.items[SHOP_APPLE], 2);
  assert.equal(result.items[REALM_APPLE], 10);
  const restored = readShopWallet(JSON.stringify(result.wallet));
  assert.equal(restored.appleQuest, 'first-completed');
  assert.equal(completeMetatronAppleQuest(restored, { [SHOP_APPLE]: 99 }, 'offered'), undefined);
  assert.equal(rollMetatronAppleQuest(restored, 100, 'later').appleQuest, 'first-completed');
  assert.deepEqual(availableCarryCards(restored.carry).map(card => card.cardId), ['goldenApple']);
  assert.equal(getCard(result.cardId).type, 'utility');
  assert.equal(getCard(result.cardId).rarity, 'legendary');
  assert.equal(getCard(result.cardId).uses, 1);
  assert.equal(getCard(result.cardId).lastingTurns, 20);
  assert.equal(isCardInPlay(result.cardId), false);
});

void test('the Realm quest requires the first hand-in, new paid purchases, and 16 Realm Apples', () => {
  const events: ShopWallet['events'] = Object.fromEntries(Array.from({ length: 20 }, (_, i) => [
    '2026-12-' + String(i + 1).padStart(2, '0') + ':mystery-box-5', { kind: 'gold', change: -60 },
  ]));
  const start: ShopWallet = { items: {}, boxes: {}, appleQuest: 'first-completed', events };
  assert.equal(rollMetatronAppleQuest(start, 0, 'free').appleQuest, 'first-completed');
  const rolls = Array.from({ length: 1000 }, (_, i) => rollMetatronAppleQuest(start, 100, 'realm-' + i));
  assert.ok(rolls.filter(wallet => wallet.appleQuest === 'realm').length > 200);
  const offered = rolls.find(wallet => wallet.appleQuest === 'realm')!;
  const bag = { [REALM_APPLE]: 16, [SHOP_APPLE]: 33 };
  assert.equal(completeMetatronAppleQuest(offered, bag, 'offered'), undefined);
  assert.equal(completeMetatronAppleQuest(offered, { ...bag, [REALM_APPLE]: 15 }, 'realm'), undefined);
  const trade = completeMetatronAppleQuest(offered, bag, 'realm')!;
  assert.equal(trade.cardId, 'enchantedGoldenApple');
  assert.equal(trade.items[REALM_APPLE], 0);
  assert.equal(trade.items[SHOP_APPLE], 33);
  assert.equal(trade.wallet.appleQuest, 'completed');
  assert.equal(completeMetatronAppleQuest(trade.wallet, bag, 'realm'), undefined);
  assert.ok(sandboxDeckCards('metatronAppleTest').includes('goldenApple'));
  assert.ok(sandboxDeckCards('metatronAppleTest').includes('enchantedGoldenApple'));
  assert.ok(!sandboxDeckCards('legendaryPlaytest').includes('enchantedGoldenApple'));
});

void test('Enchanted Golden Apple heals 25% and refreshes rank IV for four turns', () => {
  const fight = startCombat({ hp: 25, maxHp: 100, deck: ['enchantedGoldenApple'], heroIds: ['squire'], seed: 7, might: 1 });
  const eaten = playCard(fight, 0, -1);
  assert.equal(eaten.player.hp, 50);
  assert.equal(eaten.player.statuses.protection, 4);
  assert.equal(eaten.lastingPlays?.[0]?.expiresOnTurn, eaten.turn + 4);
  assert.equal(startPlayerTurn(eaten).player.hp, 75);
});

void test('Golden Apple rewards cannot drop normally or be copied back to the Hell Coffin through the Hex Box', () => {
  const run = createRun('quest-only-apple');
  const deck = ['backhand', 'goldenApple', 'enchantedGoldenApple'] as const;
  for (const id of deck.slice(1)) {
    assert.equal(isCardInPlay(id), false);
    assert.equal(cardsOfRarity('legendary').includes(id), false);
  }
  const state = { ...run, deck: [...deck] };
  assert.equal(canOpenHexBox(state, 0), true);
  assert.equal(canOpenHexBox(state, 1), false);
  assert.equal(canOpenHexBox(state, 2), false);
});

void test('Golden Apple heals and protects at cast and on subsequent Lasting turns', () => {
  const fight = startCombat({ hp: 50, maxHp: 100, deck: ['goldenApple'], heroIds: ['squire'], seed: 7, might: 1 });
  const eaten = playCard(fight, 0, -1);
  assert.equal(eaten.player.hp, 55);
  assert.equal(eaten.player.statuses.protection, 1);
  assert.equal(eaten.lastingPlays?.[0]?.expiresOnTurn, eaten.turn + 20);
  assert.ok(!eaten.hand.includes('goldenApple'));
  const next = startPlayerTurn(eaten);
  assert.equal(next.player.hp, 60);
  assert.equal(next.player.statuses.protection, 1);
});
