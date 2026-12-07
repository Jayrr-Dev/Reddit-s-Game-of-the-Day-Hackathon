import assert from 'node:assert/strict';
import test from 'node:test';
import { FULL_RARITY_LEVEL, metatronRarityOdds } from './metatronRarity.ts';
import { shopOffers, type ShopOffer } from './ringShop.ts';

// --- HELPERS ---
const RARITY_RANK = { Common: 0, Uncommon: 1, Rare: 2, Epic: 3, Legendary: 4 } as const;
/** Sum of rarity ranks over many hourly stocks, so higher means rarer stock overall. */
const stockRarityScore = (level: number) => Array.from({ length: 400 }, (_, i) =>
  new Date(Date.UTC(2026, 11, 1, i)).toISOString().slice(0, 13) + '.0')
  .flatMap(stock => shopOffers(stock, false, false, level))
  .reduce((sum, offer: ShopOffer) => sum + RARITY_RANK[offer.rarity], 0);

// --- TESTS ---
void test('level 1 keeps the original Metatron odds and stock', () => {
  assert.deepEqual(metatronRarityOdds(1), { fourthRare: 40, fifthLegendary: 18, fifthEpic: 15, fifthRare: 32, amuletLegendary: 10, amuletEpic: 30 });
  assert.deepEqual(shopOffers('2026-12-07T10.0'), shopOffers('2026-12-07T10.0', false, false, 1));
});

void test('rare odds climb with level and stop at the full rarity level', () => {
  const low = metatronRarityOdds(1);
  const mid = metatronRarityOdds(25);
  const top = metatronRarityOdds(FULL_RARITY_LEVEL);
  assert.ok(mid.fifthLegendary > low.fifthLegendary && top.fifthLegendary > mid.fifthLegendary);
  assert.ok(top.fourthRare > low.fourthRare);
  assert.deepEqual(metatronRarityOdds(FULL_RARITY_LEVEL + 40), top);
  assert.ok(top.fifthLegendary + top.fifthEpic + top.fifthRare <= 100);
});

void test('higher-level players see rarer Metatron stock', () => {
  assert.ok(stockRarityScore(FULL_RARITY_LEVEL) > stockRarityScore(1));
});
