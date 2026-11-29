// ===================================================================
// CARD RELEASES TESTS
// The release list must cover every card once, and the "New cards"
// test deck must hold exactly the newest cards from it.
// ===================================================================

import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  CARD_RELEASE_ORDER,
  isReleaseOrderComplete,
  newestCardIds,
} from './cardReleases.ts';
import { cardsOfRarity, isCardInPlay } from './cards.ts';
import { NEW_CARDS_COUNT, sandboxDeckCards } from './sandboxDecks.ts';

// --- TESTS ---
void test('every card is in the release order exactly once', () => {
  assert.ok(
    isReleaseOrderComplete(),
    'append each new card id to CARD_RELEASE_ORDER'
  );
});

void test('newest cards come from the end of the release order, newest first', () => {
  assert.deepEqual(newestCardIds(2), [
    CARD_RELEASE_ORDER.at(-1),
    CARD_RELEASE_ORDER.at(-2),
  ]);
});

void test('New cards deck holds the 10 newest cards, two copies each', () => {
  const cards = sandboxDeckCards('newCards');
  const newest = newestCardIds(NEW_CARDS_COUNT);
  assert.equal(new Set(cards).size, 10);
  assert.deepEqual(new Set(cards), new Set(newest));
  assert.equal(cards.length, 20);
});

void test('a retired card leaves the pool and New cards fills its slot', () => {
  assert.equal(isCardInPlay('killingSpree'), false);
  assert.ok(!cardsOfRarity('rare').includes('killingSpree'));
  assert.ok(!sandboxDeckCards('all').includes('killingSpree'));
  // Use a window that still reaches the retired card as new releases arrive.
  const count = CARD_RELEASE_ORDER.length - CARD_RELEASE_ORDER.indexOf('killingSpree');
  const replacement = CARD_RELEASE_ORDER.slice(0, -count).filter(isCardInPlay).at(-1);
  const newest = newestCardIds(count);
  assert.equal(newest.length, count);
  assert.ok(!newest.includes('killingSpree'));
  assert.equal(newest.at(-1), replacement);
});
