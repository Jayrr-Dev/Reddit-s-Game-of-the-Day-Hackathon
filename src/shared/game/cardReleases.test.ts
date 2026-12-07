// ===================================================================
// CARD RELEASES TESTS
// The release list must cover every card once, and the "New cards"
// test deck combines reworks and recent releases without duplicate copies.
// ===================================================================

import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  CARD_RELEASE_ORDER,
  CARD_REWORK_ORDER,
  isReleaseOrderComplete,
  newestCardIds,
} from './cardReleases.ts';
import { ALL_CARD_IDS, isCardId, isCardInPlay } from './cards.ts';
import { NEW_CARDS_COUNT, sandboxDeckCards } from './sandboxDecks.ts';

// --- TESTS ---
void test('every card is in the release order exactly once', () => {
  assert.ok(
    isReleaseOrderComplete(),
    'append each new card id to CARD_RELEASE_ORDER'
  );
});

void test('newest cards come from the end of the release order, newest first', () => {
  const inPlay = CARD_RELEASE_ORDER.filter(isCardInPlay);
  assert.deepEqual(newestCardIds(2), [inPlay.at(-1), inPlay.at(-2)]);
  assert.ok(CARD_RELEASE_ORDER.includes('blackNote') && !newestCardIds(CARD_RELEASE_ORDER.length).includes('blackNote'));
});

void test('New includes the newest 20 releases and puts active reworks first without duplicates', () => {
  const cards = sandboxDeckCards('newCards');
  const newest = newestCardIds(NEW_CARDS_COUNT);
  assert.equal(newest.length, 20);
  assert.equal(new Set(cards).size, cards.length);
  assert.deepEqual(cards.slice(0, CARD_REWORK_ORDER.length), [...CARD_REWORK_ORDER]);
  assert.ok(newest.every(id => cards.includes(id)));
  assert.ok(!cards.includes('rimePrism'));
  assert.deepEqual(cards.slice(0, 39), ['cleave', 'feintAndSlip', 'forceReap', 'consumeCurses', 'rimeRam', 'rimeFamiliar', 'wintersGrasp', 'avalancheBell', 'finalMatch', 'hollowEdge', 'thinEdge', 'furnaceGust', 'cinderWard', 'looseSpark', 'wraithFlamelance', 'furnacePsalm', 'funeralStar', 'hearthThief', 'kickTheBrazier', 'emberParry', 'rainOfCoals', 'overdrawHeart', 'legionStamp', 'eclipseReliquary', 'scourgeFiligree', 'wardweave', 'crookedSight', 'malaiseSpore', 'ashwakeCompass', 'echoEdge', 'breachRune', 'lungeSigil', 'crownOfCinders', 'returnToTheWound', 'hammerGrip', 'regenerateFlesh', 'mendingWax', 'witherTheRoots', 'thunderheadArrow']);
});

void test('removed cards are not accepted as catalog or save IDs', () => {
  assert.equal(isCardId('killingSpree'), false);
  assert.ok(!ALL_CARD_IDS.some((id: string) => id === 'killingSpree'));
});
