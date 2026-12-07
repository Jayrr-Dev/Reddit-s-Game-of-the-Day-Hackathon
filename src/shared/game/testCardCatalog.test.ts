// ===================================================================
// TEST CARD CATALOG TESTS
// Every picker card lands on exactly one deck shelf, recent changes
// come first, and deck shelves are split by rarity.
// ===================================================================

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ALL_CARD_IDS, getCard } from './cards.ts';
import { previewCardIds } from './cardReleases.ts';
import { NEW_CARDS_COUNT } from './sandboxDecks.ts';
import { RECENT_SHELF_ID, TEST_CARD_RARITIES, testCardShelves } from './testCardCatalog.ts';

// --- TESTS ---
void test('recently changed cards come first, in change order', () => {
  const [first] = testCardShelves(ALL_CARD_IDS);
  assert.equal(first?.id, RECENT_SHELF_ID);
  assert.deepEqual(first?.bands[0]?.cards, previewCardIds(NEW_CARDS_COUNT));
});

void test('every card sits on exactly one deck shelf', () => {
  const deckCards = testCardShelves(ALL_CARD_IDS)
    .filter(shelf => shelf.id !== RECENT_SHELF_ID)
    .flatMap(shelf => shelf.bands.flatMap(band => band.cards));
  assert.equal(deckCards.length, ALL_CARD_IDS.length);
  assert.equal(new Set(deckCards).size, ALL_CARD_IDS.length);
});

void test('deck shelves split by rarity, rarest last, names in order', () => {
  for (const shelf of testCardShelves(ALL_CARD_IDS).slice(1)) {
    const order = shelf.bands.map(band => TEST_CARD_RARITIES.indexOf(band.rarity ?? 'basic'));
    assert.deepEqual(order, [...order].sort((a, b) => a - b), shelf.id);
    for (const band of shelf.bands) {
      assert.ok(band.cards.every(id => getCard(id).rarity === band.rarity), shelf.id);
      const names = band.cards.map(id => getCard(id).name);
      assert.deepEqual(names, [...names].sort((a, b) => a.localeCompare(b)), shelf.id);
    }
  }
});

void test('shelves only hold the cards asked for and drop empty shelves', () => {
  const shelves = testCardShelves(['backhand']);
  assert.ok(shelves.every(shelf => shelf.bands.every(band => band.cards.every(id => id === 'backhand'))));
  assert.ok(shelves.every(shelf => shelf.bands.length > 0));
});
