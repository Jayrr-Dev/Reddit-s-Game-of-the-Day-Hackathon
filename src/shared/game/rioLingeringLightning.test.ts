import assert from 'node:assert/strict';
import test from 'node:test';
import { battleDistanceOf, pullHero } from './battlefield.ts';
import { endTurn, endTurnSteps, plannedHeroMove } from './combat.ts';
import { isConquestVersion } from './conquestAreas.ts';
import { describeHeroMoveList } from './describe.ts';
import { isEndlessBattleVersion } from './endless.ts';
import { RIO_LINGERING_LIGHTNING_CONQUEST_VERSION, RIO_LINGERING_LIGHTNING_ENDLESS_VERSION, RIO_TWIN_LIGHTNING, hasLingeringRioLightning } from './rioAir.ts';
import { createSandboxWith } from './sandbox.ts';
import type { TurnStep } from './combat.ts';

const training = () => {
  const fight = createSandboxWith(5, ['grandGriffon'], true);
  return { ...fight, heroes: fight.heroes.map(unit => ({ ...unit, rioMidlinePhase: undefined })), player: { ...fight.player, hp: 500, maxHp: 500 } };
};
const boltsOf = (steps: TurnStep[]) => steps.flatMap(step => step.rioAirCue?.kind === 'bolt' ? [step.rioAirCue.side] : []);

void test('Twin Lightning lasts a full three enemy turns after casting, including after the normal dive lands', () => {
  const start = training();
  assert.equal(start.heroes[0]?.rioLingeringLightning, true);
  const airborne = endTurn(endTurn(start));
  assert.equal(plannedHeroMove(airborne.heroes[0]!, airborne.heroes)?.move.name, RIO_TWIN_LIGHTNING);
  const cast = endTurn(airborne);
  assert.equal(cast.heroes[0]?.rioTwinLightning?.turns, 3);
  const dive = endTurnSteps(cast);
  assert.deepEqual(boltsOf(dive), ['left']);
  const landed = dive.at(-1)!.state;
  assert.equal(landed.heroes[0]?.statuses.aloft, 0);
  assert.equal(landed.heroes[0]?.rioTwinLightning?.turns, 2);
  const next = endTurnSteps(landed);
  assert.deepEqual(boltsOf(next), ['left', 'right', 'left']);
  const third = next.at(-1)!.state;
  assert.equal(third.heroes[0]?.rioTwinLightning?.turns, 1);
  // Smite detonates an affliction but is not an eligible hit. The turn still counts.
  const expiry = endTurnSteps(third);
  assert.deepEqual(boltsOf(expiry), []);
  assert.equal(expiry.at(-1)?.state.heroes[0]?.rioTwinLightning, undefined);
});

void test('grounded forced landing preserves an existing pair but cannot cast or refresh it', () => {
  const fight = endTurn(endTurn(endTurn(training())));
  const pulled = pullHero(fight.heroes, fight.heroes[0]!.uid, battleDistanceOf(fight.heroes[0]!), true)[0]!;
  assert.equal(pulled.statuses.aloft, 0);
  assert.equal(pulled.rioTwinLightning?.turns, 3);
  const recovery = endTurnSteps({ ...fight, heroes: [{ ...pulled, stunTurns: 1 }] });
  assert.ok(!recovery.some(step => step.rioAirCue?.kind === 'lightning-open'));
  assert.deepEqual(boltsOf(recovery), []);
  assert.equal(recovery.at(-1)?.state.heroes[0]?.rioTwinLightning?.turns, 2);
});

void test('three-turn tooltip and current rules are version-pinned without altering today’s Daily', () => {
  const move = describeHeroMoveList('grandGriffon').find(item => item.name === RIO_TWIN_LIGHTNING)!;
  assert.ok(move.intents.some(intent => intent.text === '3' && intent.label.includes('after landing')));
  assert.ok(isConquestVersion(RIO_LINGERING_LIGHTNING_CONQUEST_VERSION - 1));
  assert.ok(isConquestVersion(RIO_LINGERING_LIGHTNING_CONQUEST_VERSION));
  assert.ok(isEndlessBattleVersion(RIO_LINGERING_LIGHTNING_ENDLESS_VERSION - 1));
  assert.ok(isEndlessBattleVersion(RIO_LINGERING_LIGHTNING_ENDLESS_VERSION));
  assert.equal(hasLingeringRioLightning({ dailyKey: '2026-12-08', conquestVersion: RIO_LINGERING_LIGHTNING_CONQUEST_VERSION - 1 }), false);
  assert.equal(hasLingeringRioLightning({ dailyKey: '2026-12-08', conquestVersion: RIO_LINGERING_LIGHTNING_CONQUEST_VERSION, rankedDaily: true }), false);
  assert.equal(hasLingeringRioLightning({ dailyKey: '2026-12-09', conquestVersion: RIO_LINGERING_LIGHTNING_CONQUEST_VERSION, rankedDaily: true }), true);
});
