import test from 'node:test';
import assert from 'node:assert/strict';
import { withFoundBoxReceipt } from './ringShop.ts';
import { victoryItemDrops } from './gold.ts';
import { PANDORA_BOX_ITEM } from './items.ts';
import { boxPriceForStock, MYSTERY_BOX_PRICE, nextUnopenedBox, openPandoraBox, openedShopBoxes, quoteShopCheckout, readShopWallet, shopGoldBalance, shopOffers, type ShopWallet } from './ringShop.ts';

const stock = '2026-12-05T12.0';
const box = shopOffers(stock, false, true).find(offer => offer.slot === 'box')!;
const empty: ShopWallet = { items: {}, boxes: {} };

void test('buying a Pandora box only charges for it; opening from the Inventory settles the same receipt', () => {
  const bought = quoteShopCheckout(500, empty, box, stock);
  assert.equal(bought.status, 'buy');
  assert.ok('boxItem' in bought && bought.boxItem);
  const wallet = readShopWallet(JSON.stringify(bought.next));
  assert.equal(shopGoldBalance(500, wallet), 500 - MYSTERY_BOX_PRICE);
  assert.deepEqual(openedShopBoxes(stock, wallet), [box.id]);
  assert.equal(quoteShopCheckout(500, wallet, box, stock).status, 'owned');

  const receipt = nextUnopenedBox(wallet)!;
  for (let roll = 0; roll < 40; roll++) {
    const opened = openPandoraBox(wallet, receipt, 'roll-' + roll, 1, 500)!;
    const saved = readShopWallet(JSON.stringify(opened.next));
    assert.equal(nextUnopenedBox(saved), undefined);
    assert.ok(saved.pandoraMisses);
    // Only a Gold outcome moves the balance after the box was paid for.
    const goldChange = opened.reward.kind === 'gold' ? opened.reward.change : 0;
    assert.equal(shopGoldBalance(500, saved), 500 - MYSTERY_BOX_PRICE + goldChange);
  }
  assert.equal(openPandoraBox(empty, receipt, 'x'), undefined);
});

void test('a free daily box is stored free and stays free once opened', () => {
  const free = { ...box, price: 0 };
  const bought = quoteShopCheckout(0, empty, free, stock);
  assert.equal(bought.status, 'buy');
  const opened = openPandoraBox(bought.next, nextUnopenedBox(bought.next)!, 'free', 1, 0)!;
  assert.equal(opened.next.freeBoxes?.[stock + ':' + box.id], true);
});

void test('a box found in the world opens free under its own receipt and survives a wallet reload', () => {
  const first = withFoundBoxReceipt(empty);
  const opened = openPandoraBox(first.wallet, first.receipt, 'found', 1, 200)!;
  const saved = readShopWallet(JSON.stringify(opened.next));
  assert.equal(saved.freeBoxes?.[first.receipt], true);
  // Only a Gold outcome moves the balance: nothing was paid for a found box.
  assert.equal(shopGoldBalance(200, saved), 200 + (opened.reward.kind === 'gold' ? opened.reward.change : 0));
  assert.notEqual(withFoundBoxReceipt(saved).receipt, first.receipt);
});

void test("Pandora's Box drops from battles only in runs that opted in", () => {
  const victories = Array.from({ length: 400 }, (_, stop) => ({ stop, encounter: 'horde' as const }));
  assert.ok(!victoryItemDrops('run', victories).includes(PANDORA_BOX_ITEM));
  assert.ok(victoryItemDrops('run', victories, true).includes(PANDORA_BOX_ITEM));
});

void test("Metatron's box markup applies from the cutover stock and never reprices older receipts", () => {
  assert.equal(boxPriceForStock(stock), MYSTERY_BOX_PRICE);
  const later = '2026-12-08T09.0';
  assert.equal(boxPriceForStock(later), 150);
  const laterBox = shopOffers(later, false, true).find(offer => offer.slot === 'box')!;
  assert.equal(laterBox.price, 150);
  const bought = quoteShopCheckout(500, empty, laterBox, later);
  if (bought.status !== 'buy') throw new Error('Expected box purchase');
  const wallet = readShopWallet(JSON.stringify(bought.next));
  assert.equal(shopGoldBalance(500, wallet), 350);
  const opened = openPandoraBox(wallet, nextUnopenedBox(wallet)!, 'later', 1, 500)!;
  const saved = readShopWallet(JSON.stringify(opened.next));
  assert.equal(shopGoldBalance(500, saved), 350 + (opened.reward.kind === 'gold' ? opened.reward.change : 0));
});
