import assert from 'node:assert/strict';
import { test } from 'node:test';
import { finishPlayerTurn, playCard, startCombat, startPlayerTurn } from './combat.ts';
import type { CardId } from './cards.ts';
import type { CombatState } from './types.ts';

// --- FIXTURES ---
/** A Squire fight with the given hand and Energy. */
const fight = (hand: CardId[], energy: number): CombatState => {
  const state = startCombat({ hp: 100, maxHp: 100, deck: [], heroIds: ['squire'], might: 1, seed: 6 });
  return { ...state, hand, energy, heroes: state.heroes.map(unit => ({ ...unit, row: 'front' as const, hp: 500, maxHp: 500 })) };
};
/** Advances the player clock without enemy damage in the fixture. */
const nextTurn = (state: CombatState) => startPlayerTurn(finishPlayerTurn(state));

// --- ENERGY REFUNDS ---
void test('Mana Well pays its Energy next turn only when this turn ends at 0 Energy', () => {
  const baseline = nextTurn(fight([], 0)).energy;
  assert.equal(nextTurn(playCard(fight(['darkSurge'], 1), 0, -1)).energy, baseline + 2);
  assert.equal(nextTurn(playCard(fight(['darkSurge'], 2), 0, -1)).energy, nextTurn(fight([], 1)).energy);
});

void test('Unweave refunds 3 Energy only when it is played at 0 Energy', () => {
  const empty = fight(['unweave'], 0);
  assert.equal(playCard(empty, 0, empty.heroes[0]!.uid).energy, 3);
  const spare = fight(['unweave'], 2);
  assert.equal(playCard(spare, 0, spare.heroes[0]!.uid).energy, 2);
});

