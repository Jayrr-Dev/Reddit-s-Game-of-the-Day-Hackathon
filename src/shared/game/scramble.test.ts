import { test } from 'node:test';
import assert from 'node:assert/strict';
import { endTurn, playCard, startPlayerTurn } from './combat.ts';
import { describeCard, GLOSSARY } from './describe.ts';
import { addStatus } from './combatant.ts';
import { createSandboxWith } from './sandbox.ts';
import type { CombatState } from './types.ts';

// --- FIXTURES ---
/** Sir Brannoc has three moves, so a scramble always has somewhere to go. */
const fight = (): CombatState => ({ ...createSandboxWith(5, ['brannoc'], true), energy: 9 });


// --- ON AN ENEMY ---
void test('Shuffle swaps positions, keeps Hex 2, and no longer applies Scramble', () => {
  const base = fight();
  const knight = { ...base.heroes[0]!, heroId: 'squire' as const, row: 'front' as const, col: 0 };
  const other = { ...knight, uid: knight.uid + 1, row: 'back' as const, col: 2 };
  const state: CombatState = { ...base, heroes: [knight, other], hand: ['scramble'], handImbues: [[]] };
  assert.deepEqual(describeCard('scramble'), ['Shuffle', 'Hex 2']);
  assert.equal(GLOSSARY.Scramble, undefined);
  const result = playCard(state, 0, knight.uid, [knight.uid, other.uid]);
  assert.deepEqual(result.heroes.map(unit => [unit.row, unit.col, unit.statuses.hex]), [['back', 2, 2], ['front', 0, 2]]);
  assert.ok(result.heroes.every(unit => unit.statuses.scramble === 0));
  const solo = playCard({ ...state, heroes: [knight] }, 0, knight.uid);
  assert.notEqual(solo.heroes[0]?.row, knight.row);
  assert.equal(solo.heroes[0]?.statuses.hex, 2);
});

void test('Scramble 1 lasts one turn; Scramble 2 re-rolls the move again for the next one', () => {
  const state = fight();
  const knight = state.heroes[0]!;
  const once = endTurn({ ...state, heroes: [addStatus(knight, 'scramble', 1)] });
  assert.equal(once.heroes[0]!.statuses.scramble, 0);
  const twice = endTurn({ ...state, heroes: [addStatus(knight, 'scramble', 2)] });
  assert.equal(twice.heroes[0]!.statuses.scramble, 1);
});

// --- ON THE VILLAIN ---
void test('A scrambled villain auto-plays one random playable card at turn start', () => {
  // Keep the fixture independent of the rotating all-card sandbox pool.
  const state = { ...fight(), hand: ['backhand', 'darkCloak'] satisfies CombatState['hand'], drawPile: [], discardPile: [] };
  const started = startPlayerTurn({ ...state, player: addStatus(state.player, 'scramble', 1) });
  assert.ok(started.scrambledPlay);
  assert.equal(started.scrambledPlay.turn, started.turn);
  assert.equal(started.hand.length, startPlayerTurn(state).hand.length - 1);
});

void test('No scramble, no auto-play', () => {
  assert.equal(startPlayerTurn(fight()).scrambledPlay, undefined);
});
