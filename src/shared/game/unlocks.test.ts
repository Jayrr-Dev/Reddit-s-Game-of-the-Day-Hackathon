// ===================================================================
// UNLOCKS TESTS
// A replayed run unlocks the heroes it killed, the cards in its deck
// and the maps it visited; admins (null access) see everything.
// ===================================================================

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STARTER_DECK } from './cards.ts';
import { createRun, replayRun } from './run.ts';
import { playBotRun } from './testBot.ts';
import {
  countUnlockedCards,
  EMPTY_UNLOCKS,
  isLineupUnlocked,
  isUnlocks,
  mergeUnlocks,
  replayWithUnlocks,
  unlockedPracticeDeck,
} from './unlocks.ts';

const DAY = '2026-11-26';

void test('a replayed run unlocks its kills, deck cards and maps', () => {
  const { actions } = playBotRun(DAY);
  const { state, unlocks } = replayWithUnlocks(createRun(DAY), actions);
  assert.deepEqual(state, replayRun(DAY, actions));
  assert.equal(new Set(unlocks.killedUnits).size, unlocks.killedUnits.length);
  assert.ok(unlocks.killedUnits.length > 0 && state.stats.heroesSlain > 0);
  assert.ok(unlocks.killedUnits.every((heroId) => unlocks.facedUnits.includes(heroId)));
  assert.ok(state.deck.every((cardId) => unlocks.deckCards.includes(cardId)));
  assert.ok(unlocks.visitedMaps.length > 0);
  assert.ok(isUnlocks(unlocks));
});

void test('a replay names the first logged action the rules reject (where a save diverged)', () => {
  const { actions } = playBotRun(DAY);
  assert.equal(replayWithUnlocks(createRun(DAY), actions).rejected, undefined);
  const stray = { type: 'nextBattleWave' } as const;
  const { rejected } = replayWithUnlocks(createRun(DAY), [...actions.slice(0, 3), stray, ...actions.slice(3)]);
  assert.deepEqual(rejected && { index: rejected.index, type: rejected.type }, { index: 3, type: 'nextBattleWave' });
});

void test('an empty log unlocks nothing', () => {
  const { unlocks } = replayWithUnlocks(createRun(DAY), []);
  assert.deepEqual(unlocks, EMPTY_UNLOCKS);
});

void test('merging keeps every unlock once', () => {
  const a = { ...EMPTY_UNLOCKS, killedUnits: ['archer' as const], visitedMaps: ['Marsh'] };
  const b = { ...EMPTY_UNLOCKS, killedUnits: ['archer' as const, 'priest' as const] };
  assert.deepEqual(mergeUnlocks(a, b).killedUnits, ['archer', 'priest']);
  assert.deepEqual(mergeUnlocks(a, b).visitedMaps, ['Marsh']);
});

void test('a lineup unlocks only when every unit was killed; admins see all', () => {
  const unlocks = { ...EMPTY_UNLOCKS, killedUnits: ['archer' as const] };
  assert.equal(isLineupUnlocked(unlocks, ['archer', 'archer']), true);
  assert.equal(isLineupUnlocked(unlocks, ['archer', 'priest']), false);
  assert.equal(isLineupUnlocked(null, ['priest']), true);
});

void test('practice deck falls back to the starter deck before any run', () => {
  assert.deepEqual(unlockedPracticeDeck(EMPTY_UNLOCKS), [...STARTER_DECK]);
});

void test('a deckset counts each distinct card the player has found once', () => {
  const [first, second] = [...new Set(STARTER_DECK)];
  const deckset = [first!, first!, second!];
  assert.deepEqual(countUnlockedCards({ ...EMPTY_UNLOCKS, deckCards: [first!] }, deckset), { found: 1, total: 2 });
  assert.deepEqual(countUnlockedCards(null, deckset), { found: 2, total: 2 });
});
