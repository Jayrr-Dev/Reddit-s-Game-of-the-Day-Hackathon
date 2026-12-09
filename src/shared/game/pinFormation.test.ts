import assert from 'node:assert/strict';
import test from 'node:test';
import { endTurnSteps, playCard, startCombat } from './combat.ts';
import { addStatus } from './combatant.ts';
import { move, moveFromCard } from './movement.ts';
import { TYRELL_ID } from './tyrell.ts';
import type { HeroId } from './heroes.ts';

const fight = (heroIds: readonly HeroId[], pinHoldsFormation: boolean) => {
  const state = startCombat({
    hp: 999, maxHp: 999, deck: ['ruin'], heroIds: [...heroIds], might: 1, seed: 7,
    pinHoldsFormation, tyrellSwordsman: true,
  });
  return { ...state, energy: 10, waveArrival: false, heroes: state.heroes.map((unit, col) => ({
    ...unit, row: 'front' as const, col, hp: 500, maxHp: 500,
  })) };
};

void test('Backstep opens distance from pinned Tyrell alongside an unpinned unit', () => {
  const state = fight([TYRELL_ID, 'squire'], true);
  const [tyrell, squire] = state.heroes;
  const before = { ...state, heroes: [addStatus(tyrell!, 'pin', 1), squire!] };
  for (const backstep of [move, moveFromCard]) {
    const moved = backstep(before, 'backStep');
    assert.equal(moved.heroes[0]!.row, 'back');
    assert.equal(moved.heroes[1]!.row, 'back');
    assert.equal(moved.heroes[0]!.statuses.pin, 1);
    const steps = endTurnSteps(moved);
    assert.ok(steps.every(step => step.state.heroes[0]!.row === 'back'));
    assert.equal(steps.at(-1)!.state.heroes[0]!.statuses.pin, 0);
    assert.equal(steps.at(-1)!.state.heroes[1]!.row, 'front');
  }
});

void test('Knockback still moves pinned enemies, and Pin 1 blocks the final auto-advance', () => {
  for (const heroId of ['squire', TYRELL_ID] as const) {
    const state = fight([heroId], true);
    const target = addStatus(state.heroes[0]!, 'pin', 1);
    const pushed = playCard({ ...state, heroes: [target] }, 0, target.uid);
    assert.notEqual(pushed.heroes[0]!.row, target.row, heroId);
    const steps = endTurnSteps(pushed);
    assert.ok(steps.every(step => step.state.heroes[0]!.row === pushed.heroes[0]!.row), heroId);
    assert.equal(steps.at(-1)!.state.heroes[0]!.statuses.pin, 0, heroId);
    const freeToMove = { ...pushed, heroes: [addStatus(pushed.heroes[0]!, 'pin', -1)] };
    assert.notEqual(endTurnSteps(freeToMove).at(-1)!.state.heroes[0]!.row, pushed.heroes[0]!.row, heroId);
  }
});

void test('older rules keep the replay of Pin 1 before the automatic formation step', () => {
  const state = fight(['squire'], false);
  const target = addStatus({ ...state.heroes[0]!, row: 'back' as const }, 'pin', 1);
  const steps = endTurnSteps({ ...state, heroes: [target] });
  assert.equal(steps.at(-1)!.state.heroes[0]!.row, 'front');
});
