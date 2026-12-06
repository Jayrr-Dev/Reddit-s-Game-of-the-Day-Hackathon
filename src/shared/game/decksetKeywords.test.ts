import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decksetKeywordsOf } from './decksetKeywords.ts';
import { sandboxDeckCards } from './sandboxDecks.ts';

void test('deckset badges are the deduplicated union of keywords from the assigned cards', () => {
  const hunter = decksetKeywordsOf(sandboxDeckCards('archerSet'));
  assert.ok(hunter.includes('Piercing'));
  assert.ok(hunter.includes('Backstep'));
  assert.ok(hunter.includes('Hone'));
  assert.ok(!hunter.includes('Rampage'));
  assert.ok(!hunter.includes('Damage'));
  assert.deepEqual(decksetKeywordsOf(['spiteBolt', 'spiteBolt']), ['Backstep']);
  assert.deepEqual(decksetKeywordsOf([]), []);
});
