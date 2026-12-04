import assert from 'node:assert/strict';
import { test } from 'node:test';
import { magicTakenFactor } from './arcaneCharge.ts';
import { finishPlayerTurn, playCard, startCombat, startPlayerTurn } from './combat.ts';
import type { CardId } from './cards.ts';
import type { CombatState } from './types.ts';

// --- FIXTURES ---
/** A Squire fight with the given hand; `arcane` turns on the Conquest v65 Arcane Charge rule. */
const fight = (hand: CardId[], energy: number, arcane = true): CombatState => {
  const state = startCombat({ hp: 100, maxHp: 100, deck: [], heroIds: ['squire'], might: 1, seed: 6, arcaneCharge: arcane });
  return { ...state, hand, energy, heroes: state.heroes.map(unit => ({ ...unit, row: 'front' as const, hp: 500, maxHp: 500 })) };
};
/** Advances the player clock without enemy damage in the fixture. */
const nextTurn = (state: CombatState) => startPlayerTurn(finishPlayerTurn(state));

// --- ARCANE CHARGE ---
void test('a landed Magic spell charges its target by cost plus Wait, and each stack adds 20% Magic damage', () => {
  const lance = fight(['soulLance'], 10);
  const charged = playCard(lance, 0, lance.heroes[0]!.uid);
  assert.equal(charged.heroes[0]!.statuses.arcane, 3);
  assert.equal(magicTakenFactor(charged.heroes[0]!, 'magic'), 1.6);
  assert.equal(magicTakenFactor(charged.heroes[0]!, 'melee'), 1);
  const sealed = fight(['starLance'], 10);
  const released = nextTurn(playCard(sealed, 0, sealed.heroes[0]!.uid));
  assert.equal(released.heroes[0]!.statuses.arcane, 5, 'Star Lance: 4 Energy + Wait 1');
});

void test('runs issued before Arcane Charge never charge enemies', () => {
  const old = fight(['soulLance'], 10, false);
  assert.equal(playCard(old, 0, old.heroes[0]!.uid).heroes[0]!.statuses.arcane, 0);
});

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

// --- ENERGY-SCALED GUARD ---
void test('Soul Lance grants 3 Guard per Energy spent this turn, itself included', () => {
  const alone = fight(['soulLance'], 10);
  assert.equal(playCard(alone, 0, alone.heroes[0]!.uid).player.guard, 9);
  const afterSurge = playCard(fight(['darkSurge', 'soulLance'], 10), 0, -1);
  assert.equal(playCard(afterSurge, 0, afterSurge.heroes[0]!.uid).player.guard, 12);
});
