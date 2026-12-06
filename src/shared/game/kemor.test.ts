import assert from 'node:assert/strict';
import { test } from 'node:test';
import { endTurnSteps, plannedHeroMoves } from './combat.ts';
import { getHero } from './heroes.ts';
import { KEMOR_MOVES, KEMOR_NAME, KEMOR_SUN_REVEAL_INDEX, KEMOR_TITLE } from './kemor.ts';
import { createSandboxWith, SANDBOX_SCENARIOS } from './sandbox.ts';

const battle = () => {
  const state = createSandboxWith(19, ['kemor'], true, ['backhand']);
  return { ...state, player: { ...state.player, hp: 200, maxHp: 200 } };
};
void test('Kemor is a named solo Illusion Training boss and does not require admin access', () => {
  const scenario = SANDBOX_SCENARIOS.find(entry => entry.id === 'kemor');
  assert.equal(scenario?.name, KEMOR_NAME + ' · ' + KEMOR_TITLE);
  assert.deepEqual(scenario?.heroIds, ['kemor']);
  assert.equal(scenario?.adminOnly, undefined);
  assert.equal(getHero('kemor').trainingOnly, true);
  const state = battle();
  assert.equal(state.heroes[0]?.row, 'front');
  assert.equal(state.heroes[0]?.maxHp, 180);
});

void test('Kemor punches, kicks, takes flight, lands, and casts without a passive flight loop', () => {
  let state = battle();
  for (const name of Object.values(KEMOR_MOVES)) {
    const actor = state.heroes[0]!;
    assert.equal(plannedHeroMoves(actor, state.heroes)[0]?.move.name, name);
    const steps = endTurnSteps(state);
    assert.ok(steps.some(step => step.actorUid === actor.uid && step.move?.name === name));
    state = steps.at(-1)!.state;
    assert.equal(state.heroes[0]!.statuses.aloft > 0, name === KEMOR_MOVES.soar);
  }
  assert.equal(state.heroes[0]!.moveIndex, KEMOR_SUN_REVEAL_INDEX);
});

void test('grounding Kemor before his dive makes him skip it', () => {
  const state = battle();
  const grounded = { ...state.heroes[0]!, moveIndex: 3 };
  assert.equal(plannedHeroMoves(grounded, [grounded])[0]?.move.name, KEMOR_MOVES.palm);
});
