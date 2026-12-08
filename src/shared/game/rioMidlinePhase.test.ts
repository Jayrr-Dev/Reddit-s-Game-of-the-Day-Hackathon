import assert from 'node:assert/strict';
import test from 'node:test';
import { combatRowOf, isAloft } from './battlefield.ts';
import { endTurn, endTurnSteps, plannedHeroMove } from './combat.ts';
import { describeHeroIntent } from './describe.ts';
import { createSandboxWith } from './sandbox.ts';
import { hasRioMidlinePhase, RIO_MIDLINE_GUARD, RIO_TWIN_LIGHTNING, RIO_TWIN_SKIES } from './rioAir.ts';

const training = () => {
  const combat = createSandboxWith(7, ['grandGriffon'], true);
  return { ...combat, player: { ...combat.player, hp: 500, maxHp: 500 } };
};

test('Twin Lightning waits until half health, then Rio repositions before casting and gaining Guard', () => {
  const fresh = training();
  const airborneHighHp = endTurn(endTurn(fresh));
  assert.equal(plannedHeroMove(airborneHighHp.heroes[0]!, airborneHighHp.heroes)?.move.name, 'Heavenly Dive');
  const [rio] = fresh.heroes;
  const atHalf = { ...rio!, hp: Math.floor(rio!.maxHp / 2) };
  const threshold = { ...fresh, heroes: [atHalf] };
  const intent = describeHeroIntent(atHalf, threshold.heroes);
  assert.equal(intent.name, RIO_TWIN_LIGHTNING);
  assert.ok(intent.intents.some(item => item.kind === 'guard' && item.text === String(RIO_MIDLINE_GUARD)));
  const steps = endTurnSteps(threshold);
  const flight = steps.find(beat => beat.rioAirCue?.kind === 'lightning-reposition');
  const cast = steps.find(beat => beat.rioAirCue?.kind === 'lightning-open');
  assert.ok(flight && cast && steps.indexOf(flight) < steps.indexOf(cast));
  assert.equal(combatRowOf(flight.state.heroes[0]!), 'back');
  assert.ok(isAloft(flight.state.heroes[0]!));
  assert.equal(flight.state.heroes[0]!.rioTwinLightning, undefined);
  assert.equal(flight.state.heroes[0]!.guard, 0);
  assert.equal(cast.state.heroes[0]!.guard, RIO_MIDLINE_GUARD);
  assert.equal(cast.state.heroes[0]!.rioTwinLightning?.turns, 3);
  assert.equal(cast.state.player.hp, threshold.player.hp);
  const after = steps.at(-1)!.state;
  assert.equal(after.heroes[0]!.moveIndex, atHalf.moveIndex);
  assert.ok(!endTurnSteps(after).some(beat => beat.rioAirCue?.kind === 'lightning-open'));
});

test('below half the cast gets priority without using up Twin Skies, and signed older runs stay unchanged', () => {
  const original = training();
  const airborne = endTurn(endTurn(original));
  const [rio] = airborne.heroes;
  const low = { ...rio!, hp: Math.floor(rio!.maxHp / 2) - 1 };
  const entered = endTurn({ ...airborne, heroes: [low] });
  assert.equal(plannedHeroMove(entered.heroes[0]!, entered.heroes)?.move.name, RIO_TWIN_SKIES);
  assert.equal(entered.heroes[0]!.rioTwinSkiesUsed, undefined);
  assert.equal(hasRioMidlinePhase({ dailyKey: '2026-12-08', conquestVersion: 193, rankedDaily: true }), false);
  assert.equal(hasRioMidlinePhase({ dailyKey: '2026-12-09', conquestVersion: 192 }), false);
  assert.equal(hasRioMidlinePhase({ dailyKey: '2026-12-09', conquestVersion: 193 }), true);
});
test('half-health flight combo stays aloft through Twin Skies, dives, then eventually recasts without more Guard', () => {
  const ready = training();
  const boss = ready.heroes[0]!;
  let state = { ...ready, heroes: [{ ...boss, hp: Math.floor(boss.maxHp / 2) }] };
  const names = [RIO_TWIN_LIGHTNING, RIO_TWIN_SKIES, 'Heavenly Dive', 'Thunder Talons', 'Heavenly Drive', RIO_TWIN_LIGHTNING];
  for (const [index, name] of names.entries()) {
    assert.equal(plannedHeroMove(state.heroes[0]!, state.heroes)?.move.name, name);
    const beats = endTurnSteps(state);
    state = beats.at(-1)!.state;
    const rio = state.heroes[0]!;
    if (index === 1) assert.ok(isAloft(rio) && rio.rioHalfRotation === 'dive');
    if (index === 2) assert.equal(isAloft(rio), false);
    if (index === 3) assert.equal(rio.rioTwinLightning, undefined);
    if (index === 5) {
      assert.equal(rio.rioTwinLightning?.turns, 3);
      assert.ok(!beats.find(beat => beat.rioAirCue?.kind === 'lightning-open')?.move?.effects.some(effect => effect.kind === 'guard'));
    }
  }
});