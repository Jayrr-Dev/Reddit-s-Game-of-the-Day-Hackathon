import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drawCards, endTurn, fatigueAt, startPlayerTurn } from './combat.ts';
import { addStatus, applyDrawFatigue, cleanseOne, endOfTurnUpkeep } from './combatant.ts';
import { pullHero, pushHero } from './battlefield.ts';
import { getCard } from './cards.ts';
import { fatigueName } from './describe.ts';
import { createSandboxWith } from './sandbox.ts';
import { canMove, movementBlockReason, movementCost, offeredMovement } from './movement.ts';
import type { CombatState } from './types.ts';

// --- FIXTURES ---
const fight = () => createSandboxWith(7, ['squire', 'squire'], true);
const pinVillain = (state: CombatState, turns: number): CombatState => ({
  ...state, player: addStatus(state.player, 'pin', turns), energy: 9,
});

// --- PIN ---
void test('Pin stops the villain from moving until it wears off', () => {
  const state = fight();
  const offered = offeredMovement(state);
  assert.ok(offered);
  const pinned = pinVillain(state, 1);
  assert.equal(canMove(pinned, offered), false);
  assert.match(movementBlockReason(pinned, offered) ?? '', /Pinned/);
  // Pin 1 = 1 turn: gone after the villain's own upkeep.
  assert.equal(endOfTurnUpkeep(pinned.player).statuses.pin, 0);
});

void test('Pin adds to its existing duration', () => {
  const twice = addStatus(addStatus(fight().player, 'pin', 2), 'pin', 1);
  assert.equal(twice.statuses.pin, 3);
});

void test('A pinned hero can still be moved by Pull and Knockback (Pin only stops its own movement)', () => {
  const state = fight();
  const hero = state.heroes[0]!;
  const pinned = state.heroes.map((unit) => (unit.uid === hero.uid ? addStatus(unit, 'pin', 1) : unit));
  const pushed = pushHero(pinned, hero.uid, 1).find((u) => u.uid === hero.uid)?.row;
  assert.equal(pushed, pushHero(state.heroes, hero.uid, 1).find((u) => u.uid === hero.uid)?.row);
  assert.notEqual(pushed, hero.row);
  const back = pushHero(pinned, hero.uid, 1);
  assert.equal(pullHero(back, hero.uid, 1).find((u) => u.uid === hero.uid)?.row, hero.row);
});

// --- FATIGUE ---
void test('Fatigue 1 reduces the next opening draw by one without changing card costs', () => {
  const state = fight();
  const marked = { ...state, player: applyDrawFatigue(state.player, 1) };
  assert.deepEqual(drawCards(marked, 1).hand, drawCards(state, 1).hand, 'not charged during the current turn');
  const opening = { hand: [], drawPile: [...state.hand, ...state.drawPile, ...state.hand] };
  const normal = startPlayerTurn({ ...state, ...opening });
  const tired = startPlayerTurn({ ...marked, ...opening });
  assert.equal(tired.hand.length, normal.hand.length - 1);
  assert.equal(tired.player.statuses.fatigue, 0);
  assert.ok(tired.hand.every((_, slot) => fatigueAt(tired, slot) === 0));
  assert.equal(startPlayerTurn({ ...state, player: applyDrawFatigue(state.player, 99) }).hand.length, state.hand.length);
});

void test('Fatigue 2 This turn prevents two future draws and expires before the next turn', () => {
  const state = fight();
  const marked = { ...state, player: applyDrawFatigue(state.player, 2, true) };
  assert.deepEqual(marked.hand, state.hand);
  const first = drawCards(marked, 1);
  assert.deepEqual(first.hand, state.hand);
  assert.equal(first.player.fatigueDrawLoss, 1);
  const second = drawCards(first, 2);
  assert.deepEqual(second.hand, drawCards(state, 1).hand);
  assert.equal(second.player.fatigueDrawLoss, 0);
  assert.deepEqual(startPlayerTurn(first).hand, startPlayerTurn(state).hand);
  assert.equal(cleanseOne(marked.player, marked.rng)[0].fatigueDrawLoss, 0);
  assert.equal(endOfTurnUpkeep(marked.player).fatigueDrawLoss, 0);
});

// --- WHO LAYS THEM ---
void test("Sir Brannoc's Gatebreaker pins you; the Priest's Smite fatigues you", () => {
  const knight = endTurn(endTurn(createSandboxWith(3, ['brannoc'], true)));
  assert.equal(knight.player.statuses.pin, 1);
  const priest = endTurn(createSandboxWith(3, ['priest'], true));
  const unstressed = endTurn({ ...createSandboxWith(3, ['priest'], true), waveArrival: true });
  assert.equal(priest.hand.length, unstressed.hand.length - 1);
  assert.ok(priest.hand.every((_, slot) => fatigueAt(priest, slot) === 0));
});

// --- FATIGUE ALL ---
void test('Fatigue 1 ALL raises every card in the next hand by 1', () => {
  const state = fight();
  const tired = startPlayerTurn({ ...state, player: addStatus(state.player, 'fatigueAll', 1) });
  assert.ok(tired.hand.length > 0);
  assert.ok(tired.hand.every((_, index) => fatigueAt(tired, index) === 1));
  assert.equal(tired.player.statuses.fatigueAll, 0);
});

void test('Fatigue 1 ALL Movement raises only Movement cards, Charge and Back Step', () => {
  const state = fight();
  const player = { ...addStatus(state.player, 'fatigueAll', 1), fatigueAllType: 'movement' as const };
  const tired = startPlayerTurn({ ...state, hand: [], handImbues: [], drawPile: ['chargeForward', 'backhand', 'retreat', 'backhand', 'backhand'], discardPile: [], player });
  assert.deepEqual(tired.hand.map((_, index) => fatigueAt(tired, index)), tired.hand.map((id) => (getCard(id).type === 'movement' ? 1 : 0)));
  assert.equal(tired.movementFatigue, 1);
  const offered = offeredMovement(tired);
  assert.ok(offered);
  assert.equal(movementCost(tired, offered), movementCost({ ...tired, movementFatigue: 0 }, offered) + 1);
  assert.equal(fatigueName({ amount: 1, all: true, cardType: 'movement' }), 'Fatigue 1 ALL Movement');
});
