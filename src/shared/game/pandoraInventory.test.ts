import test from 'node:test';
import assert from 'node:assert/strict';
import { MYSTERY_BOX_PRICE, nextUnopenedBox, openPandoraBox, openedShopBoxes, quoteShopCheckout, readShopWallet, shopGoldBalance, shopOffers, type ShopWallet } from './ringShop.ts';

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
