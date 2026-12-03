import assert from 'node:assert/strict';
import test from 'node:test';
import { creditBattleJewelry } from './battleJewelry.ts';
import { equipmentItem } from './equipmentCatalog.ts';
import { canHoldCopies, nextJewelryId } from './jewelryCopies.ts';
import { isShopRingId, quoteShopPurchase, readShopWallet, ringInventory, shopOffers, shopRingIds, type RingPurchases, type ShopWallet } from './ringShop.ts';

// --- FIXTURES ---
const COMMON = 'vr-r001';
const EPIC = 'vr-r057';
const day = '2026-11-27';

void test('Common, Uncommon and Rare jewelry can be owned several times; Epic and Legendary once', () => {
  assert.ok(canHoldCopies(COMMON));
  assert.ok(!canHoldCopies(EPIC));
  assert.equal(nextJewelryId({}, COMMON), COMMON);
  assert.equal(nextJewelryId({ [COMMON]: 30 }, COMMON), COMMON + '#2');
  assert.equal(nextJewelryId({ [COMMON]: 30, [COMMON + '#2']: 0 }, COMMON), COMMON + '#3');
  assert.equal(nextJewelryId({ [EPIC]: 200 }, EPIC), undefined);
});

void test('a copy is valid saved jewelry that reads as its original piece', () => {
  assert.ok(isShopRingId(COMMON + '#2'));
  assert.ok(!isShopRingId(EPIC + '#2'));
  assert.ok(!isShopRingId(COMMON + '#1'));
  assert.equal(equipmentItem(COMMON + '#2')?.id, COMMON);
  assert.deepEqual(shopRingIds([COMMON + '#2', COMMON, 'nope']), [COMMON, COMMON + '#2']);
  const [first, second] = ringInventory(shopRingIds([COMMON, COMMON + '#2']));
  assert.equal(second?.id, COMMON + '#2');
  assert.equal(second?.name, first?.name);
});

void test('the shop sells another copy of an owned Common ring, once per stock', () => {
  const offer = shopOffers(day).find(item => item.slot === 'ring' && canHoldCopies(item.id))!;
  const wallet: ShopWallet = { items: { [offer.id]: 30 }, boxes: {} };
  const quote = quoteShopPurchase(10_000, wallet, offer, day, 'x');
  if (quote.status !== 'buy') throw new Error('Expected a second copy');
  const items: RingPurchases = quote.next.items;
  assert.equal(items[shopRingIds([offer.id + '#2'])[0]!], offer.price);
  const saved = readShopWallet(JSON.stringify(quote.next));
  assert.equal(quoteShopPurchase(10_000, saved, offer, day, 'y').status, 'owned');
});

void test('battle drops add another copy of a Common piece but skip an owned Epic', () => {
  const common = creditBattleJewelry({ items: { [COMMON]: 30 }, boxes: {} }, [{ id: 'run:1', jewelry: COMMON }]);
  assert.equal(common?.items[`${COMMON}#2`], 0);
  assert.deepEqual(readShopWallet(JSON.stringify(common)), common);
  assert.equal(creditBattleJewelry({ items: { [EPIC]: 200 }, boxes: {} }, [{ id: 'run:1', jewelry: EPIC }]), undefined);
});
