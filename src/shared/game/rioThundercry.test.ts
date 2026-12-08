import assert from 'node:assert/strict';
import test from 'node:test';
import { endTurnSteps, plannedHeroMove } from './combat.ts';
import { isConquestVersion } from './conquestAreas.ts';
import { describeHeroIntent, describeHeroMoveList } from './describe.ts';
import { isEndlessBattleVersion } from './endless.ts';
import { move } from './movement.ts';
import { RIO_THUNDERCRY, RIO_THUNDERCRY_CONQUEST_VERSION, RIO_THUNDERCRY_ENDLESS_VERSION, hasRioThundercry } from './rioThundercry.ts';
import { createSandboxWith } from './sandbox.ts';

const rio = () => createSandboxWith(5, ['grandGriffon'], true);

void test('grounded Rio forecasts Thundercry for the player in Midline, then resolves a lightning magic hit and consumes the slot', () => {
  const opening = rio();
  assert.equal(plannedHeroMove(opening.heroes[0]!, opening.heroes, opening.fieldObjects, opening)?.move.name, 'Triple Slice');
  const moved = move({ ...opening, energy: 9 }, 'backStep');
  assert.equal(moved.travelRows, -1);
  const [boss] = moved.heroes;
  assert.equal(describeHeroIntent(boss!, moved.heroes, 0, moved.player, moved.fieldObjects, moved).name, RIO_THUNDERCRY);
  const steps = endTurnSteps(moved);
  const hit = steps.find(step => step.move?.name === RIO_THUNDERCRY)!;
  assert.equal(hit.attackType, 'magic');
  assert.equal(hit.move?.element, 'lightning');
  assert.equal(moved.player.hp - hit.state.player.hp, 12);
  assert.equal(hit.state.player.statuses.shock, 5);
  assert.equal(hit.state.heroes[0]?.guard, 6, 'Lightning Aspect sees the direct magic hit');
  const next = steps.at(-1)!.state;
  assert.equal(plannedHeroMove(next.heroes[0]!, next.heroes, next.fieldObjects, next)?.move.name, 'Heavenly Drive');
});

void test('Thundercry does not replace the airborne kit, soundless blocked attacks, or other player lanes', () => {
  const fight = rio();
  const [boss] = fight.heroes;
  assert.notEqual(plannedHeroMove(boss!, fight.heroes, [], { ...fight, travelRows: -2 })?.move.name, RIO_THUNDERCRY);
  const fly = { ...boss!, moveIndex: 2, statuses: { ...boss!.statuses, aloft: 3 } };
  assert.equal(plannedHeroMove(fly, [fly], [], { ...fight, travelRows: -1 })?.move.name, 'Twin Lightning');
  const shielded = { ...fight, travelRows: -1, player: { ...fight.player, statuses: { ...fight.player.statuses, invincible: 1 } } };
  const stopped = endTurnSteps(shielded).find(step => step.move?.name === RIO_THUNDERCRY)!.state;
  assert.equal(stopped.player.hp, fight.player.hp);
  assert.equal(stopped.player.statuses.shock, 0);
  assert.equal(stopped.heroes[0]?.guard, 0);
});

void test('Thundercry is inspectable and does not change issued older rules', () => {
  assert.ok(describeHeroMoveList('grandGriffon').some(move => move.name === RIO_THUNDERCRY));
  assert.ok(isConquestVersion(RIO_THUNDERCRY_CONQUEST_VERSION - 1));
  assert.ok(isConquestVersion(RIO_THUNDERCRY_CONQUEST_VERSION));
  assert.ok(isEndlessBattleVersion(RIO_THUNDERCRY_ENDLESS_VERSION - 1));
  assert.ok(isEndlessBattleVersion(RIO_THUNDERCRY_ENDLESS_VERSION));
  assert.equal(hasRioThundercry({ dailyKey: '2026-12-08', conquestVersion: RIO_THUNDERCRY_CONQUEST_VERSION, rankedDaily: true }), false);
  assert.equal(hasRioThundercry({ dailyKey: '2026-12-09', conquestVersion: RIO_THUNDERCRY_CONQUEST_VERSION, rankedDaily: true }), true);
});
