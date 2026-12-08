import assert from 'node:assert/strict';
import test from 'node:test';
import { endTurn, endTurnSteps, playCard, plannedHeroMove, targetsFor } from './combat.ts';
import { hasRioSkiesSeals, rioSealUid, rioIntactSeals, RIO_TWIN_SKIES } from './rioAir.ts';
import { createSandboxWith } from './sandbox.ts';

const setup = () => {
  const fight = createSandboxWith(7, ['grandGriffon'], true);
  return { ...fight, player: { ...fight.player, hp: 2000, maxHp: 2000 },
    heroes: fight.heroes.map(unit => ({ ...unit, hp: Math.floor(unit.maxHp / 2) })) };
};

test('Twin Skies leaves its own pair for three full enemy turns without firing from its initial charges', () => {
  const before = endTurn(setup());
  const steps = endTurnSteps(before);
  const cast = steps.at(-1)!.state;
  assert.equal(plannedHeroMove(before.heroes[0]!, before.heroes)?.move.name, RIO_TWIN_SKIES);
  assert.equal(cast.heroes[0]!.rioSkiesCast?.turns, 3);
  assert.equal(cast.heroes[0]!.rioTwinLightning?.turns, 2);
  assert.ok(steps.some(step => step.rioAirCue?.kind === 'bolt' && !step.rioAirCue.pair));
  assert.ok(!steps.some(step => step.rioAirCue?.kind === 'bolt' && step.rioAirCue.pair === 'skies'));
  const dive = endTurnSteps(cast);
  assert.ok(dive.some(step => step.rioAirCue?.kind === 'bolt' && step.rioAirCue.pair === 'skies'));
  assert.equal(dive.at(-1)!.state.heroes[0]!.rioSkiesCast?.turns, 2);
  const third = endTurn(dive.at(-1)!.state);
  assert.equal(third.heroes[0]!.rioSkiesCast?.turns, 1);
  assert.equal(third.heroes[0]!.rioTwinLightning, undefined);
  assert.equal(endTurn(third).heroes[0]!.rioSkiesCast, undefined);
});

test('a direct shot breaks only the chosen small seal, and it takes no HP from Rio', () => {
  const fight = { ...endTurn(endTurn(setup())), hand: ['spiteBolt' as const] };
  const [rio] = fight.heroes;
  const leftSmall = rioSealUid(rio!.uid, 'left', 'skies');
  const leftBig = rioSealUid(rio!.uid, 'left');
  const targets = targetsFor(fight, 'spiteBolt').map(target => target.uid);
  assert.notEqual(leftSmall, leftBig);
  assert.ok(targets.includes(leftSmall) && targets.includes(leftBig));
  const shot = playCard(fight, 0, leftSmall);
  assert.deepEqual(rioIntactSeals(shot.heroes[0]!, 'skies'), ['right']);
  assert.deepEqual(rioIntactSeals(shot.heroes[0]!), ['left', 'right']);
  assert.equal(shot.heroes[0]!.hp, rio!.hp);
});

test('small seal bolts alternate and apply Shock 2 per landed hit', () => {
  const cast = endTurn(endTurn(setup()));
  const rio = cast.heroes[0]!;
  const state = { ...cast, player: { ...cast.player, statuses: { ...cast.player.statuses, shock: 0 } },
    heroes: [{ ...rio, rioTwinLightning: undefined, rioSkiesCast: { turns: 2, castTurn: cast.turn - 1 },
      rioHalfRotation: 'skies' as const }] };
  const bolts = endTurnSteps(state).filter(step => step.rioAirCue?.kind === 'bolt');
  assert.deepEqual(bolts.map(step => step.rioAirCue), [{ kind: 'bolt', pair: 'skies', side: 'left' }, { kind: 'bolt', pair: 'skies', side: 'right' }]);
  assert.deepEqual(bolts.map(step => step.state.player.statuses.shock), [2, 2], 'each charge consumes the previous Shock, then the next bolt reapplies 2');
});

test('old combat versions do not gain Twin Skies seals', () => {
  assert.equal(hasRioSkiesSeals({ dailyKey: '2026-12-09', conquestVersion: 193 }), false);
  assert.equal(hasRioSkiesSeals({ dailyKey: '2026-12-08', conquestVersion: 194, rankedDaily: true }), false);
  assert.equal(hasRioSkiesSeals({ dailyKey: '2026-12-09', conquestVersion: 194, rankedDaily: true }), true);
  const fight = setup();
  const old = { ...fight, heroes: fight.heroes.map(unit => ({ ...unit, rioSkiesSeals: undefined })) };
  assert.equal(endTurn(endTurn(old)).heroes[0]!.rioSkiesCast, undefined);
});
