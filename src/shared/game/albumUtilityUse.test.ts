import { test } from 'node:test';
import assert from 'node:assert/strict';
import { albumUtilitySlotsFor, consumeAlbumUtilities, availableCarryCards, type CarryCards } from './carryCards.ts';
import { startCombat } from './combat.ts';
import { createRun, runReducer } from './run.ts';

void test('playing or destroying a carried Utility tracks only its exact Hell Coffin copy', () => {
  const deck = ['healingPotion', 'healingPotion', 'healingPotion'] as const;
  const albumUtilitySlots = albumUtilitySlotsFor(deck.slice(0, 1), deck.slice(1));
  assert.deepEqual(albumUtilitySlots, { 1: 0, 2: 1 });
  const run = createRun('album-test');
  if (run.phase.kind !== 'route') throw new Error('Expected route');
  const combat = startCombat({ hp: 25, maxHp: 100, deck: [...deck], heroIds: ['squire'], might: 1, seed: 7, albumUtilitySlots });
  const stop = run.phase.options[0]!;
  const state = { ...run, deck: [...deck], albumUtilitySlots, phase: { kind: 'combat' as const, stop, combat } };
  const starter = runReducer(state, { type: 'playCard', handIndex: combat.copies!.hand.indexOf(0), targetUid: -1 });
  assert.equal(starter.consumedAlbumUtilitySlots, undefined);
  const action = { type: 'playCard' as const, handIndex: combat.copies!.hand.indexOf(2), targetUid: -1 };
  assert.deepEqual(runReducer(state, action).consumedAlbumUtilitySlots, [1]);
  assert.equal(runReducer(state, { ...action, handIndex: 99 }).consumedAlbumUtilitySlots, undefined);
  const destroyed = { ...state, phase: { ...state.phase, combat: { ...combat, copies: { ...combat.copies!, destroyed: [1] } } } };
  assert.deepEqual(runReducer(destroyed, { ...action, handIndex: combat.copies!.hand.indexOf(0) }).consumedAlbumUtilitySlots, [0]);
});

void test('verified consumption preserves unused duplicates and other card types', () => {
  const owned: CarryCards = {
    a: { id: 'a', cardId: 'healingPotion', source: 'pandora' },
    b: { id: 'b', cardId: 'healingPotion', source: 'pandora' },
    c: { id: 'c', cardId: 'backhand', source: 'pandora' },
  };
  const permanent = consumeAlbumUtilities(owned, ['a', 'b', 'c'], [2], true)!;
  assert.deepEqual(availableCarryCards(permanent).map(card => card.id), ['a', 'b']);
  assert.deepEqual(albumUtilitySlotsFor(['backhand'], ['keenEdge', 'backhand'], true), { 1: 0, 2: 1 });
  const after = consumeAlbumUtilities(owned, ['a', 'b', 'c'], [1, 2])!;
  assert.deepEqual(availableCarryCards(after).map(card => card.id), ['a', 'c']);
  assert.equal(consumeAlbumUtilities(after, ['a', 'b', 'c'], [1, 2]), after);
});
