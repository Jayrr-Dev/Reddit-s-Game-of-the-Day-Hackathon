import assert from 'node:assert/strict';
import { test } from 'node:test';
import { RESPEC_ITEM, startingBag, TOME_STOCK_PRICE } from './items.ts';
import { metatronPrice } from './carryCards.ts';
import { creditTome, metatronGoldSpent, pandoraStock, quoteShopPurchase, readShopWallet, shopGoldBalance } from './ringShop.ts';
import { hashSeed } from './rng.ts';
import { rollBlacksmithStock, rollRoamingSlothStock, rollSinCurioStock, SIN_CURIO_SCENES } from './sinCurios.ts';

const merchants = SIN_CURIO_SCENES.filter(name => name !== 'wrath');

void test('every run shop can stock exactly one Tome without changing its shelf size', () => {
  const rolls = Array.from({ length: 100 }, (_, i) => hashSeed('tome-shop-test:' + i));
  const stockers = [
    ...merchants.map(name => (seed: number) => rollSinCurioStock(name, 400, seed, true, true, [], { tomes: true })),
    (seed: number) => rollBlacksmithStock(seed, () => true, true),
    (seed: number) => rollRoamingSlothStock(400, seed, [], { tomes: true }),
  ];
  for (const getStock of stockers) {
    let found = 0;
    const size = getStock(rolls[0]!).length;
    for (const seed of rolls) {
      const stock = getStock(seed);
      assert.equal(stock.length, size);
      assert.deepEqual(getStock(seed), stock);
      const tomes = stock.filter(offer => offer.id === RESPEC_ITEM);
      assert.ok(tomes.length <= 1);
      if (tomes.length) {
        assert.equal(tomes[0]?.kind, 'world');
        assert.equal(tomes[0]?.price, TOME_STOCK_PRICE);
        found++;
      }
    }
    assert.ok(found > 0);
    assert.equal(found === rolls.length, getStock === stockers[merchants.indexOf('envy')]);
  }
});

void test('Metatron charges for one Tome per refresh, saves the receipt, and credits a stack', () => {
  const wallet = readShopWallet();
  const stock = Array.from({ length: 100 }, (_, i) => '2026-12-03T07.' + i)
    .find(key => pandoraStock(key, wallet, true).offers.some(offer => offer.slot === 'world'))!;
  assert.ok(stock);
  const { offers } = pandoraStock(stock, wallet, true);
  assert.equal(offers.length, 5);
  assert.ok(offers.some(offer => offer.slot === 'box' && offer.price === 0));
  const offer = offers.find(entry => entry.slot === 'world')!;
  assert.equal(quoteShopPurchase(metatronPrice(TOME_STOCK_PRICE) - 1, wallet, offer, stock, 'first').status, 'short');
  const purchase = quoteShopPurchase(250, wallet, offer, stock, 'first');
  assert.equal(purchase.status, 'buy');
  if (purchase.status !== 'buy') return;
  const saved = readShopWallet(JSON.stringify(purchase.next));
  assert.equal(shopGoldBalance(250, saved), 250 - metatronPrice(TOME_STOCK_PRICE));
  assert.equal(metatronGoldSpent(saved), metatronPrice(TOME_STOCK_PRICE));
  assert.equal(quoteShopPurchase(250, saved, offer, stock, 'retry').status, 'owned');
  assert.equal(creditTome(startingBag())[RESPEC_ITEM], 4);
});

void test('Pandora can grant a Tome on a free opening and never reopens that stock', () => {
  const stock = '2026-12-03T07.0';
  const wallet = readShopWallet();
  const box = pandoraStock(stock, wallet, true).offers.find(offer => offer.slot === 'box')!;
  const found = Array.from({ length: 200 }, (_, i) => quoteShopPurchase(0, wallet, box, stock, 'tome-drop:' + i))
    .find(result => result.status === 'buy' && 'reward' in result && result.reward?.kind === 'world');
  assert.ok(found && found.status === 'buy' && 'reward' in found && found.reward?.kind === 'world');
  assert.equal(found.reward.item, RESPEC_ITEM);
  const saved = readShopWallet(JSON.stringify(found.next));
  assert.equal(shopGoldBalance(250, saved), 250);
  assert.equal(metatronGoldSpent(saved), 0);
  assert.equal(quoteShopPurchase(250, saved, box, stock, 'retry').status, 'owned');
});
