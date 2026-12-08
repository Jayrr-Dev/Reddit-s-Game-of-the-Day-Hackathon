import assert from 'node:assert/strict';
import test from 'node:test';
import { addStatus } from './combatant.ts';
import { heavyOf, forcedDistance, pullHero } from './battlefield.ts';
import { endTurn, endTurnSteps, passivesOf, plannedHeroMove, startCombat } from './combat.ts';
import { describeHeroMoveList } from './describe.ts';
import { RIO_AIR_CONQUEST_VERSION, RIO_AIR_ENDLESS_VERSION, RIO_TWIN_LIGHTNING, RIO_TWIN_SKIES, hasRioAirKit } from './rioAir.ts';
import { isConquestVersion } from './conquestAreas.ts';
import { isEndlessBattleVersion } from './endless.ts';
import { createSandboxWith } from './sandbox.ts';

const fight = (rioAirKit = true, rioAloftLightning = false) => startCombat({ hp: 500, maxHp: 500, seed: 9, deck: ['backhand'], heroIds: ['grandGriffon'], might: 1, rioAirKit, rioAloftLightning });

void test('Twin Skies is one airborne action below half HP with two independently timed charges, then the old dive remains available', () => {
  const fresh = fight();
  const [rio] = fresh.heroes;
  const exactHalf = { ...rio!, moveIndex: 2, hp: rio!.maxHp / 2, statuses: { ...rio!.statuses, aloft: 3 } };
  assert.equal(plannedHeroMove(exactHalf, [exactHalf])?.move.name, 'Heavenly Dive');
  const hurt = { ...exactHalf, hp: exactHalf.hp - 1 };
  const start = { ...fresh, heroes: [hurt] };
  assert.equal(plannedHeroMove(hurt, [hurt])?.move.name, RIO_TWIN_SKIES);
  const steps = endTurnSteps(start);
  assert.deepEqual(steps.flatMap(({ rioAirCue }) => rioAirCue ? [rioAirCue] : []), [
    { kind: 'skies-open' }, { kind: 'charge', side: 'left' }, { kind: 'charge', side: 'right' },
  ]);
  assert.deepEqual(steps.filter(step => step.rioAttackHit).map(step => step.state.player.hp), [478, 456]);
  assert.equal(steps.at(-1)?.state.heroes[0]?.rioTwinSkiesUsed, true);
  assert.equal(steps.at(-1)?.state.heroes[0]?.statuses.aloft, 0);
  const airborneAgain = { ...hurt, rioTwinSkiesUsed: true as const };
  assert.equal(plannedHeroMove(airborneAgain, [airborneAgain])?.move.name, 'Heavenly Dive');
});

void test('Twin Lightning opens two circles, stays through takeoff and fires left-right for each attack', () => {
  const opening = endTurn(fight());
  assert.equal(plannedHeroMove(opening.heroes[0]!, opening.heroes)?.move.name, RIO_TWIN_LIGHTNING);
  const prepare = endTurnSteps(opening);
  assert.equal(prepare.find(step => step.rioAirCue?.kind === 'lightning-open')?.move?.name, RIO_TWIN_LIGHTNING);
  const armed = prepare.at(-1)!.state;
  assert.equal(armed.heroes[0]?.rioTwinLightning?.turns, 2);
  const [caster] = armed.heroes;
  const takeoff = endTurn({ ...armed, heroes: [{ ...caster!, moveIndex: 1 }] });
  assert.ok(takeoff.heroes[0]!.statuses.aloft > 0);
  assert.equal(takeoff.heroes[0]?.rioTwinLightning?.turns, 2);
  const dive = endTurnSteps(takeoff);
  assert.deepEqual(dive.flatMap(step => step.rioAirCue?.kind === 'bolt' ? [step.rioAirCue.side] : []), ['left']);
  assert.equal(dive.find(step => step.rioAirCue?.kind === 'bolt')?.state.player.statuses.shock, 4);
  const grounded = dive.at(-1)!.state;
  assert.equal(grounded.heroes[0]?.rioTwinLightning?.turns, 1);
  const [unit] = grounded.heroes;
  const triple = endTurnSteps({ ...grounded, heroes: [{ ...unit!, moveIndex: 0 }] });
  assert.deepEqual(triple.flatMap(step => step.rioAirCue?.kind === 'bolt' ? [step.rioAirCue.side] : []), ['left', 'right', 'left']);
  for (let index = 1; index < triple.length; index++) {
    if (triple[index]?.rioAirCue?.kind !== 'bolt') continue;
    // No flat bolt damage, but ordinary Shock can discharge when stacks are applied.
    const expected = addStatus(triple[index - 1]!.state.player, 'shock', 4);
    assert.equal(triple[index]!.state.player.damageTaken, expected.damageTaken);
    assert.equal(triple[index]!.state.player.statuses.shock, expected.statuses.shock);
  }
  assert.equal(triple.at(-1)?.state.heroes[0]?.rioTwinLightning, undefined);
});

void test('Twin Lightning does not fire for an attack stopped by Invincible, even when the attack has three hits', () => {
  const initial = fight();
  const [rio] = initial.heroes;
  const shielded = { ...initial, turn: 4, player: { ...initial.player, statuses: { ...initial.player.statuses, invincible: 1 } },
    heroes: [{ ...rio!, rioTwinLightningUsed: true as const, rioTwinLightning: { turns: 2, castTurn: 2 } }] };
  const steps = endTurnSteps(shielded);
  assert.equal(steps.filter(step => step.rioAttackHit).length, 3);
  assert.equal(steps.some(step => step.rioAirCue?.kind === 'bolt'), false);
  assert.equal(steps.at(-1)?.state.player.statuses.shock, 0);
});

void test('a landed hit that only removes Guard still fires one bolt', () => {
  const initial = fight();
  const [rio] = initial.heroes;
  const guarded = { ...initial, turn: 4, player: { ...initial.player, guard: 100, statuses: { ...initial.player.statuses, brace: 2 } },
    heroes: [{ ...rio!, rioTwinLightningUsed: true as const, rioTwinLightning: { turns: 2, castTurn: 2 } }] };
  const steps = endTurnSteps(guarded);
  const hit = steps.find(step => step.rioAttackHit);
  assert.equal(hit?.state.player.hp, initial.player.hp);
  assert.equal(hit?.state.player.guard, 94);
  assert.equal(steps.filter(step => step.rioAirCue?.kind === 'bolt').length, 3);
});

void test('Heavy 1 and new attacks are available in Training, not retroactive for issued old saves or Daily', () => {
  const oldRio = fight(false).heroes[0]!;
  const modernRio = createSandboxWith(5, ['grandGriffon']).heroes[0]!;
  assert.equal(heavyOf(oldRio), 0);
  assert.equal(heavyOf(modernRio), 1);
  assert.equal(forcedDistance(modernRio, 2), 1);
  assert.ok(passivesOf(modernRio).includes('heavy'));
  assert.equal(describeHeroMoveList('grandGriffon').filter(move => move.name === RIO_TWIN_SKIES || move.name === RIO_TWIN_LIGHTNING).length, 2);
  assert.ok(isConquestVersion(RIO_AIR_CONQUEST_VERSION - 1));
  assert.ok(isConquestVersion(RIO_AIR_CONQUEST_VERSION));
  assert.ok(isEndlessBattleVersion(RIO_AIR_ENDLESS_VERSION - 1));
  assert.ok(isEndlessBattleVersion(RIO_AIR_ENDLESS_VERSION));
  assert.equal(hasRioAirKit({ dailyKey: '2026-12-08', conquestVersion: RIO_AIR_CONQUEST_VERSION - 1 }), false);
  assert.equal(hasRioAirKit({ dailyKey: '2026-12-08', conquestVersion: RIO_AIR_CONQUEST_VERSION, rankedDaily: true }), false);
  assert.equal(hasRioAirKit({ dailyKey: '2026-12-09', rankedDaily: true }), true);
});

void test('current Twin Lightning is cast airborne and fires before Heavenly Dive lands', () => {
  const opening = fight(true, true);
  const grounded = endTurn(opening);
  assert.equal(plannedHeroMove(grounded.heroes[0]!, grounded.heroes)?.move.name, 'Heavenly Drive');
  assert.equal(grounded.heroes[0]?.rioTwinLightning, undefined);
  const ascent = endTurn(grounded);
  assert.ok(ascent.heroes[0]!.statuses.aloft > 0);
  const casting = endTurnSteps(ascent);
  const opened = casting.find(beat => beat.rioAirCue?.kind === 'lightning-open');
  assert.ok(opened?.state.heroes[0]!.statuses.aloft);
  const charged = casting.at(-1)!.state;
  assert.equal(plannedHeroMove(charged.heroes[0]!, charged.heroes)?.move.name, 'Heavenly Dive');
  const tumbling = endTurnSteps(charged);
  const bolt = tumbling.find(step => step.rioAirCue?.kind === 'bolt');
  assert.ok(bolt?.state.heroes[0]!.statuses.aloft);
  assert.equal(bolt?.state.player.statuses.shock, 4);
  const landed = tumbling.at(-1)!.state.heroes[0]!;
  assert.equal(landed.statuses.aloft, 0);
  assert.equal(landed.rioTwinLightning, undefined);
  const pulled = pullHero(charged.heroes, charged.heroes[0]!.uid, 3, true)[0]!;
  assert.equal(pulled.statuses.aloft, 0);
  assert.equal(pulled.rioTwinLightning, undefined);
  const blockedBolt = endTurnSteps({ ...charged, heroes: [{ ...pulled, moveIndex: 0, rioTwinLightning: { turns: 2, castTurn: 2 } }] });
  assert.ok(!blockedBolt.some(step => step.rioAirCue?.kind === 'bolt'));
});

void test('Twin Skies takes precedence when Rio first reaches his air phase below half', () => {
  const fresh = fight(true, true);
  const [rio] = fresh.heroes;
  const airborne = { ...rio!, hp: 20, moveIndex: 2, statuses: { ...rio!.statuses, aloft: 3 } };
  assert.equal(plannedHeroMove(airborne, [airborne])?.move.name, RIO_TWIN_SKIES);
});
