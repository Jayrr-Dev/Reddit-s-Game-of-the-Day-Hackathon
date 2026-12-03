import assert from 'node:assert/strict';
import test from 'node:test';
import { NO_RARITY_MISSES, risingRarityOdds } from './eventRarity.ts';
import { drawPandoraJewelry, PANDORA_JEWELRY_ODDS, quoteShopPurchase, readShopWallet, shopOffers, shopRarity, type ShopWallet } from './ringShop.ts';
import { hashSeed } from './rng.ts';

// --- FIXTURES ---
const day = '2026-11-27';
const box = shopOffers(day, true)[4]!;
/** Opens one Pandora's Box with plenty of Gold and returns the purchase. */
const open = (wallet: ShopWallet, entropy: string) => {
  const quote = quoteShopPurchase(10_000, wallet, box, day, entropy);
  if (quote.status !== 'buy' || !('reward' in quote)) throw new Error('Expected a box opening');
  return quote;
};

void test('Pandora jewelry rarity starts at its base odds', () => {
  assert.deepEqual(risingRarityOdds(NO_RARITY_MISSES, PANDORA_JEWELRY_ODDS), PANDORA_JEWELRY_ODDS);
});

void test('each box without a rarity raises it, and getting that rarity resets it', () => {
  assert.equal(box.slot, 'box');
  const opened = Array.from({ length: 80 }, (_, i) => open({ items: {}, boxes: {} }, 'rise-' + i));
  const miss = opened.find(quote => quote.reward?.kind !== 'jewelry')!;
  assert.deepEqual(miss.next.pandoraMisses, { rare: 1, epic: 1, legendary: 1 });
  const common = opened.find(quote => quote.reward?.kind === 'jewelry' && quote.reward.rarity === 'Common')!;
  assert.deepEqual(common.next.pandoraMisses, { rare: 1, epic: 1, legendary: 1 });
  const rare = Array.from({ length: 400 }, (_, i) => open({ items: {}, boxes: {}, pandoraMisses: { rare: 4, epic: 2, legendary: 3 } }, 'reset-' + i))
    .find(quote => quote.reward?.kind === 'jewelry' && quote.reward.rarity === 'Rare')!;
  assert.deepEqual(rare.next.pandoraMisses, { rare: 0, epic: 3, legendary: 4 });
  // The counters survive a save.
  assert.deepEqual(readShopWallet(JSON.stringify(rare.next)).pandoraMisses, rare.next.pandoraMisses);
});

void test('a long Legendary drought makes Legendary jewelry much more likely', () => {
  const legendaryShare = (legendary: number) => Array.from({ length: 2000 }, (_, i) =>
    drawPandoraJewelry(hashSeed('s' + i), hashSeed('t' + i), hashSeed('r' + i), { rare: 0, epic: 0, legendary }))
    .filter(id => shopRarity(id) === 'Legendary').length;
  assert.ok(legendaryShare(40) > 5 * legendaryShare(0));
});
