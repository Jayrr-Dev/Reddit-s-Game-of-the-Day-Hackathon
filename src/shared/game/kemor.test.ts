import assert from 'node:assert/strict';
import { test } from 'node:test';
import { endTurnSteps, plannedHeroMoves, playCard, shotHitChance } from './combat.ts';
import { describeHeroIntent, describeHeroMoveList } from './describe.ts';
import { getHero, unitTypeOf } from './heroes.ts';
import { canReach, legalTargets } from './battlefield.ts';
import { moveFree } from './movement.ts';
import { addStatus, dispelBuffs, takeHit } from './combatant.ts';
import { HELLS_DOMAIN, hasKemorReleasedSun, kemorIdleStance, KEMOR_DEMON_BARRIER, KEMOR_MOVES, KEMOR_NAME, KEMOR_ROTATION_LENGTH, KEMOR_TITLE, nextHellsDomainBurn, queuesEarlyRuthlessSun, RUTHLESS_SUN, ruthlessSunBurn, RUTHLESS_SUN_HOVER_EVASION } from './kemor.ts';
import { createSandboxWith, SANDBOX_SCENARIOS } from './sandbox.ts';

const battle = () => {
  const state = createSandboxWith(19, ['kemor'], true, ['backhand']);
  return { ...state, player: { ...state.player, hp: 200, maxHp: 200 } };
};
const moveIndexOf = (name: string) => Object.values(KEMOR_MOVES).findIndex(move => move === name);
const airborneBeforeBarrier = (unit: ReturnType<typeof battle>['heroes'][number]) =>
  ({ ...unit, row: 'horizon' as const, moveIndex: moveIndexOf(KEMOR_DEMON_BARRIER), statuses: { ...unit.statuses, aloft: 3 } });
void test('Kemor is a named solo Illusion Training boss and does not require admin access', () => {
  const scenario = SANDBOX_SCENARIOS.find(entry => entry.id === 'kemor');
  assert.equal(scenario?.name, KEMOR_NAME + ' · ' + KEMOR_TITLE);
  assert.deepEqual(scenario?.heroIds, ['kemor']);
  assert.equal(scenario?.adminOnly, undefined);
  assert.equal(getHero('kemor').trainingOnly, true);
  assert.equal(unitTypeOf('kemor'), 'demon');
  const state = battle();
  assert.equal(state.heroes[0]?.row, 'front');
  assert.equal(state.heroes[0]?.maxHp, 180);
});

void test('Kemor casts Demon Barrier while Aloft, then queues Ashfall', () => {
  const state = battle();
  const order = describeHeroMoveList('kemor').map(move => move.name);
  assert.deepEqual(order.slice(2, 5), [KEMOR_MOVES.soar, KEMOR_DEMON_BARRIER, KEMOR_MOVES.land]);
  const airborne = airborneBeforeBarrier(state.heroes[0]!);
  assert.equal(plannedHeroMoves(airborne, [airborne])[0]?.move.name, KEMOR_DEMON_BARRIER);
  const next = endTurnSteps({ ...state, heroes: [airborne] }).at(-1)!.state;
  const kemor = next.heroes[0]!;
  assert.equal(kemor.statuses.invincible, 3);
  assert.ok(kemor.statuses.aloft > 0);
  assert.equal(plannedHeroMoves(kemor, next.heroes)[0]?.move.name, KEMOR_MOVES.land);
  const barrier = endTurnSteps({ ...state, heroes: [airborne] });
  const at = barrier.findIndex(beat => beat.move?.name === KEMOR_DEMON_BARRIER);
  assert.equal(barrier[at]?.state.player.hp, barrier[at - 1]?.state.player.hp);
});

void test('Dispel removes every Invincible stack as one buff', () => {
  const start = createSandboxWith(19, ['kemor'], true, ['dispel']);
  const afterOpening = endTurnSteps({ ...start, heroes: [airborneBeforeBarrier(start.heroes[0]!)] }).at(-1)!.state;
  const kemor = afterOpening.heroes[0]!;
  assert.equal(kemor.statuses.invincible, 3);
  const target = playCard(afterOpening, 0, kemor.uid).heroes[0]!;
  assert.equal(target.statuses.invincible, 0);
  assert.ok(target.hp < kemor.hp);
  const player = { ...afterOpening.player, statuses: { ...afterOpening.player.statuses, invincible: 3 } };
  const [cleared, , removed] = dispelBuffs(player, 1, afterOpening.rng);
  assert.deepEqual(removed, ['invincible']);
  assert.equal(cleared.statuses.invincible, 0);
});

void test('Kemor swipes, kicks, takes flight, lands, and casts without a passive flight loop', () => {
  let state = battle();
  for (const name of Object.values(KEMOR_MOVES)) {
    const actor = state.heroes[0]!;
    assert.equal(plannedHeroMoves(actor, state.heroes)[0]?.move.name, name);
    const steps = endTurnSteps(state);
    assert.ok(steps.some(step => step.actorUid === actor.uid && step.move?.name === name));
    state = steps.at(-1)!.state;
    assert.equal(state.heroes[0]!.statuses.aloft > 0, name === KEMOR_MOVES.soar || name === KEMOR_MOVES.barrier);
  }
  assert.equal(state.heroes[0]!.moveIndex, KEMOR_ROTATION_LENGTH - 1);
  assert.equal(hasKemorReleasedSun(state.heroes[0]!), false);
});

void test('grounding Kemor before his dive makes him skip it', () => {
  const state = battle();
  const grounded = { ...state.heroes[0]!, moveIndex: moveIndexOf(KEMOR_MOVES.land) };
  assert.equal(plannedHeroMoves(grounded, [grounded])[0]?.move.name, KEMOR_MOVES.palm);
});


void test('Ashfall charges two lanes from the horizon and lands on the frontline', () => {
  const state = battle();
  const base = state.heroes[0]!;
  const airborne = { ...base, row: 'horizon' as const, moveIndex: moveIndexOf(KEMOR_MOVES.land), statuses: { ...base.statuses, aloft: 3 } };
  const start = { ...state, heroes: [airborne] };
  const ashfall = plannedHeroMoves(airborne, start.heroes)[0]?.move;
  assert.equal(ashfall?.name, KEMOR_MOVES.land);
  assert.deepEqual(ashfall?.effects[0], { kind: 'advanceSelf', lines: 2 });
  const steps = endTurnSteps(start);
  const landing = steps.find(step => step.move?.name === KEMOR_MOVES.land && step.attackType === 'melee');
  assert.ok(landing);
  assert.equal(landing.state.heroes[0]?.row, 'front');
  assert.equal(landing.state.heroes[0]?.statuses.aloft, 0);
  assert.ok(landing.state.player.hp < start.player.hp);
});


void test('Kemor holds a different idle stance after the swipe and the dive', () => {
  assert.equal(kemorIdleStance(0), undefined);
  assert.equal(kemorIdleStance(1), 'battleReady');
  assert.equal(kemorIdleStance(2), undefined);
  assert.equal(kemorIdleStance(moveIndexOf(KEMOR_MOVES.land) + 1), 'armsCrossed');
  assert.equal(kemorIdleStance(KEMOR_ROTATION_LENGTH), undefined);
  assert.equal(kemorIdleStance(KEMOR_ROTATION_LENGTH + 1), 'battleReady');
});

void test('Ruthless Sun starts at half HP, trades Aloft for Hover at range, and fires once after three held forms', () => {
  const setup = battle();
  const original = setup.heroes[0]!;
  const base = { ...original, hp: 91, row: 'horizon' as const, statuses: { ...original.statuses, aloft: 3 } };
  assert.notEqual(plannedHeroMoves(base, [base])[0]?.move.name, RUTHLESS_SUN);
  assert.equal(canReach(base, 'melee'), false);
  let state = { ...setup, heroes: [{ ...base, hp: 90 }] as typeof setup.heroes };
  for (const stage of [1, 2, 3, 4] as const) {
    const steps = endTurnSteps(state);
    const cast = steps.filter(step => step.move?.name === RUTHLESS_SUN);
    assert.equal(cast.length, 1);
    assert.equal(cast[0]!.attackType, null);
    state = steps.at(-1)!.state;
    const actor = state.heroes[0]!;
    assert.equal(actor.ruthlessSun, stage === 4 ? 3 : stage === 1 ? 1 : 2);
    assert.equal(actor.ruthlessSunTurns, Math.min(stage, 3));
    assert.equal(actor.ruthlessSunPower, Math.min(stage, 3));
    assert.equal(hasKemorReleasedSun(actor), stage === 4);
    assert.equal(actor.statuses.aloft, 0);
    assert.equal(actor.statuses.invincible, stage === 4 ? 0 : 5 - stage);
    assert.equal(actor.moveIndex, original.moveIndex);
    const at = steps.indexOf(cast[0]!);
    assert.equal(steps[at - 1]!.state.player.hp - cast[0]!.state.player.hp, stage === 4 ? ruthlessSunBurn(3) : 0);
    if (stage <= 3) {
      if (stage === 1) {
        assert.notEqual(actor.row, 'front');
        assert.deepEqual(legalTargets([actor], 'front', 'melee', 1, 2), []);
        assert.equal(canReach(actor, 'melee'), false);
        state = moveFree(state, 'charge');
        if (state.heroes[0]!.row !== 'front') {
          assert.equal(canReach(state.heroes[0]!, 'melee'), false);
          state = moveFree(state, 'charge');
        }
      }
      const near = state.heroes[0]!;
      assert.equal(near.row, 'front');
      assert.deepEqual(legalTargets([near], 'front', 'melee').map(unit => unit.uid), [near.uid]);
      assert.equal(shotHitChance('magic', near, false), 1 - RUTHLESS_SUN_HOVER_EVASION);
      let target = near;
      for (let hit = 0; hit < 5 - stage; hit++) target = takeHit(target, 4, 'melee');
      assert.equal(target.hp, actor.hp);
      assert.equal(target.statuses.invincible, 0);
      assert.equal(takeHit(target, 4, 'melee').hp, actor.hp - 4);
      state = { ...state, heroes: [{ ...target, hp: stage === 1 ? 97 : actor.hp }] };
    }
  }
  const after = endTurnSteps(state);
  assert.equal(after.some(step => step.move?.name === RUTHLESS_SUN), false);
  assert.equal(after.at(-1)?.state.heroes[0]?.statuses.invincible, 0);
  assert.equal(hasKemorReleasedSun(after.at(-1)!.state.heroes[0]!), true);
});

void test('after surviving the first Sun, Kemor can throw again once per regular rotation', () => {
  const setup = battle();
  const base = { ...setup.heroes[0]!, moveIndex: KEMOR_ROTATION_LENGTH - 1 };
  assert.notEqual(plannedHeroMoves(base, [base])[0]?.move.name, RUTHLESS_SUN);
  const actor = addStatus({ ...base, hp: 80, ruthlessSun: 4 as const, ruthlessSunWardRemaining: 0 }, 'invincible', 2);
  const state = { ...setup, heroes: [actor] };
  assert.equal(describeHeroIntent(actor, state.heroes).moves[0]?.intents[0]?.text, '24');
  const cast = endTurnSteps(state);
  const hit = cast.findIndex(step => step.move?.name === RUTHLESS_SUN);
  assert.ok(hit > 0);
  assert.equal(cast.filter(step => step.move?.name === RUTHLESS_SUN).length, 1);
  assert.equal(cast[hit - 1]!.state.player.hp - cast[hit]!.state.player.hp, 24);
  const after = cast.at(-1)!.state;
  const resumed = after.heroes[0]!;
  assert.equal(resumed.moveIndex, KEMOR_ROTATION_LENGTH);
  assert.equal(resumed.statuses.invincible, 6); // Four from the cast plus two already active.
  const hitAgainstShield = takeHit(resumed, 10, 'melee');
  assert.equal(hitAgainstShield.hp, resumed.hp);
  assert.equal(hitAgainstShield.statuses.invincible, 5);
  const nextTurn = endTurnSteps({ ...after, heroes: [hitAgainstShield] }).at(-1)!.state;
  assert.equal(nextTurn.heroes[0]!.statuses.invincible, 5);
  assert.equal(plannedHeroMoves(resumed, after.heroes)[0]?.move.name, KEMOR_MOVES.swipe);
});

void test('Ruthless Sun does not weaken its ward when only one stack is broken', () => {
  const state = battle();
  const hero = { ...state.heroes[0]!, hp: 80, ruthlessSun: 1 as const,
    ruthlessSunTurns: 1, ruthlessSunWardSize: 4, statuses: { ...state.heroes[0]!.statuses, invincible: 3 } };
  const charged = endTurnSteps({ ...state, heroes: [hero] }).at(-1)!.state.heroes[0]!;
  assert.equal(charged.ruthlessSunWardSize, 4);
  assert.equal(charged.statuses.invincible, 7);
});

void test('each Sun form adds to unspent charges and throwing does not remove them', () => {
  const setup = battle();
  const advance = (state: typeof setup) => endTurnSteps(state).at(-1)!.state;
  const barrier = advance({ ...setup, heroes: [airborneBeforeBarrier(setup.heroes[0]!)] });
  const boss = { ...barrier.heroes[0]!, hp: 90 };
  assert.equal(boss.statuses.invincible, 3);
  let state = advance({ ...barrier, heroes: [boss] });
  assert.equal(state.heroes[0]!.statuses.invincible, 7);
  const blocked = addStatus(takeHit(state.heroes[0]!, 10, 'melee'), 'invincible', 2);
  assert.equal(blocked.ruthlessSunWardRemaining, 3);
  assert.equal(blocked.statuses.invincible, 8);
  state = advance({ ...state, heroes: [blocked] });
  assert.equal(state.heroes[0]!.statuses.invincible, 12);
  state = advance(state);
  assert.equal(state.heroes[0]!.statuses.invincible, 16);
  state = advance(state);
  assert.equal(state.heroes[0]!.ruthlessSun, 3);
  assert.equal(state.heroes[0]!.statuses.invincible, 16);
  state = advance(state);
  assert.equal(state.heroes[0]!.statuses.invincible, 16);
  assert.equal(state.heroes[0]!.ruthlessSunWardRemaining, 0);
});

void test('Ruthless Sun releases at its current power at or below 20% HP', () => {
  const setup = battle();
  const original = setup.heroes[0]!;
  for (const [held, hp, burn] of [[0, 36, 6], [1, 36, 6], [2, 35, 12], [3, 36, 24], [4, 37, 24]] as const) {
    const unit = { ...original, hp, ...(held === 0 ? {} : { ruthlessSun: held === 1 ? 1 as const : 2 as const, ruthlessSunTurns: held }) };
    const steps = endTurnSteps({ ...setup, heroes: [unit] });
    const casts = steps.filter(step => step.move?.name === RUTHLESS_SUN);
    assert.equal(casts.length, 1);
    assert.equal(casts[0]!.attackType, null);
    assert.deepEqual(casts[0]!.move?.effects.map(effect => effect.kind), ['ruthlessSun', 'burn']);
    const beforeCast = steps[steps.indexOf(casts[0]!) - 1]!.state.player;
    assert.equal(beforeCast.hp - casts[0]!.state.player.hp, burn);
    assert.equal(casts[0]!.state.player.statuses.burn - beforeCast.statuses.burn, burn);
    assert.equal(steps.at(-1)!.state.heroes[0]!.ruthlessSun, 3);
  }
});

void test('Ashfall scales from the takeoff lane and shows the same damage in its intent', () => {
  const state = battle();
  const base = state.heroes[0]!;
  for (const [row, expected] of [['back', 22], ['horizon', 27]] as const) {
    const boss = { ...base, row, moveIndex: moveIndexOf(KEMOR_MOVES.land), statuses: { ...base.statuses, aloft: 3 } };
    const active = { ...state, heroes: [boss] };
    const plan = plannedHeroMoves(boss, active.heroes)[0]?.move;
    assert.equal(plan?.name, KEMOR_MOVES.land);
    assert.equal(plan?.effects.find(effect => effect.kind === 'attack')?.amount, expected);
    const steps = endTurnSteps(active);
    const at = steps.findIndex(step => step.move?.name === KEMOR_MOVES.land && step.attackType === 'melee');
    assert.ok(at > 0);
    assert.equal(steps[at - 1]!.state.player.hp - steps[at]!.state.player.hp, expected);
  }
});

void test('the held Sun uses the normal Burn icon with the visible tier amount', () => {
  const state = battle();
  const unit = state.heroes[0]!;
  for (const [tier, expected] of [[1, '6'], [2, '12'], [3, '24']] as const) {
    const held = { ...unit, hp: 80, ruthlessSun: tier === 1 ? 1 as const : 2 as const, ruthlessSunPower: tier, ruthlessSunTurns: tier };
    const chip = describeHeroIntent(held, [held], 0, state.player).moves[0]?.intents[0];
    assert.equal(chip?.kind, 'burn');
    assert.equal(chip?.showValue, true);
    assert.equal(chip?.text, expected);
  }
});

void test('crossing 20% HP queues Ruthless Sun until End Turn', () => {
  const state = battle();
  const boss = { ...state.heroes[0]!, row: 'front' as const, col: 0, hp: 37, ruthlessSun: 1 as const, ruthlessSunTurns: 1, ruthlessSunPower: 1 as const };
  const hand = { ...state, hand: ['backhand' as const], heroes: [boss], energy: 5 };
  const afterHit = playCard(hand, 0, boss.uid);
  assert.ok(queuesEarlyRuthlessSun(afterHit.heroes[0]!));
  assert.equal(afterHit.heroes[0]!.ruthlessSun, 1);
  assert.equal(afterHit.player.hp, hand.player.hp);
  assert.equal(afterHit.player.statuses.burn, 0);
  assert.ok(endTurnSteps(afterHit).some(beat => beat.move?.name === RUTHLESS_SUN && beat.state.player.statuses.burn > 0));
});

void test("Hell's Domain applies Burn 1, 2, 3 and 4 once per enemy turn, even while Aloft", () => {
  let state = battle();
  for (const amount of [1, 2, 3, 4]) {
    assert.equal(nextHellsDomainBurn(state.heroes[0]!.hellsDomainBurn), amount);
    const beats = endTurnSteps(state);
    const pulses = beats.filter(beat => beat.move?.name === HELLS_DOMAIN);
    assert.equal(pulses.length, 1);
    const pulse = pulses[0]!;
    const before = beats[beats.indexOf(pulse) - 1]!.state;
    assert.equal(pulse.state.player.statuses.burn - before.player.statuses.burn, amount);
    assert.equal(pulse.state.heroes[0]!.hellsDomainBurn, amount);
    assert.equal(pulse.state.heroes[0]!.statuses.burn, before.heroes[0]!.statuses.burn);
    assert.equal(pulse.state.heroes[0]!.hp, before.heroes[0]!.hp);
    state = beats.at(-1)!.state;
  }
});
