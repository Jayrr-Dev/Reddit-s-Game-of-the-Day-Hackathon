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
import { ALL_CARD_IDS, isCardId } from './cards.ts';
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

void test('New holds exactly 20 cards, newest first, with no duplicates', () => {
  const cards = sandboxDeckCards('newCards');
  const newest = newestCardIds(NEW_CARDS_COUNT);
  assert.equal(cards.length, 20);
  assert.equal(new Set(cards).size, 20);
  assert.deepEqual(cards, newest);
});

void test('removed cards are not accepted as catalog or save IDs', () => {
  assert.equal(isCardId('killingSpree'), false);
  assert.ok(!ALL_CARD_IDS.some((id: string) => id === 'killingSpree'));
});
