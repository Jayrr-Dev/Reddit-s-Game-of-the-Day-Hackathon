import assert from 'node:assert/strict';
import test from 'node:test';
import { endTurn, endTurnSteps, heroAttackOf, plannedHeroMove, playCard, playCardSteps, skipWait, targetsFor, waitLandingTargets, waitTargetsFor } from './combat.ts';
import { rioIntactSeals, rioSealUid, hasRioWatchtowerKit } from './rioAir.ts';
import { describeHeroIntent } from './describe.ts';
import { createSandboxWith } from './sandbox.ts';
import { move } from './movement.ts';
import { isRunAction } from './run.ts';

const charged = () => {
  const fight = createSandboxWith(7, ['grandGriffon'], true);
  const start = { ...fight, player: { ...fight.player, hp: 600, maxHp: 600 },
    heroes: fight.heroes.map(unit => ({ ...unit, hp: Math.floor(unit.maxHp / 2), rioMidlinePhase: undefined })) };
  return { ...endTurn(endTurn(endTurn(start))), energy: 8 };
};

test('an aimed ranged shot spends the card and shatters only its selected Twin Lightning seal', () => {
  const state = { ...charged(), hand: ['spiteBolt', 'backhand', 'skyAnchor'] as const };
  const next = { ...state, hand: [...state.hand] };
  const owner = next.heroes[0]!;
  const left = rioSealUid(owner.uid, 'left');
  const right = rioSealUid(owner.uid, 'right');
  assert.deepEqual(rioIntactSeals(owner), ['left', 'right']);
  assert.deepEqual(targetsFor(next, 'spiteBolt', 0).slice(-2).map(unit => unit.uid), [left, right]);
  assert.ok(!targetsFor(next, 'backhand').some(unit => unit.uid === left));
  assert.equal(playCard(next, 1, left), next);
  assert.equal(playCard(next, 0, left + 100), next);
  assert.equal(playCard(next, 0, left, [left, right]), next);
  assert.ok(isRunAction({ type: 'playCard', handIndex: 0, targetUid: left }));
  assert.ok(playCardSteps(next, 0, left).some(beat => rioIntactSeals(beat.heroes[0]!).length === 1));
  const result = playCard(next, 0, left);
  assert.equal(result.heroes[0]!.hp, owner.hp);
  const beforeText = describeHeroIntent(owner, next.heroes).intents.map(intent => intent.label);
  const afterText = describeHeroIntent(result.heroes[0]!, result.heroes).intents.map(intent => intent.label);
  assert.ok(![...beforeText, ...afterText].some(label => label.includes('Twin Lightning')));
  assert.equal(result.player.hp, next.player.hp);
  assert.equal(result.slain, next.slain);
  assert.deepEqual(result.hand, ['backhand', 'skyAnchor']);
  assert.deepEqual(rioIntactSeals(result.heroes[0]!), ['right']);
  const repeated = { ...result, hand: ['spiteBolt' as const] };
  assert.equal(playCard(repeated, 0, left), repeated);
  const turns = endTurnSteps(result);
  assert.deepEqual(turns.flatMap(step => step.rioAirCue?.kind === 'bolt' ? [step.rioAirCue.side] : []), ['right']);
  assert.deepEqual(rioIntactSeals(turns.at(-1)!.state.heroes[0]!), ['right'], 'firing does not consume a seal');
  const both = playCard(repeated, 0, right);
  assert.deepEqual(rioIntactSeals(both.heroes[0]!), []);
  assert.ok(!endTurnSteps(both).some(step => step.rioAirCue?.kind === 'bolt'));
});

test('Arcane Bolt locks onto a seal and shatters it only after Channel 1', () => {
  const state = { ...charged(), hand: ['arcaneBolt' as const] };
  const rio = state.heroes[0]!;
  const left = rioSealUid(rio.uid, 'left');
  const right = rioSealUid(rio.uid, 'right');
  assert.deepEqual(targetsFor(state, 'arcaneBolt', 0).slice(-2).map(unit => unit.uid), [left, right]);
  const queued = playCard(state, 0, left);
  const spell = queued.pendingWaitPlays![0]!;
  assert.equal(spell.resolvesOnTurn, state.turn + 1);
  assert.deepEqual(rioIntactSeals(queued.heroes[0]!), ['left', 'right']);
  assert.deepEqual(waitLandingTargets(queued, spell), [left]);
  const resolved = endTurn(queued);
  assert.deepEqual(rioIntactSeals(resolved.heroes[0]!), ['right']);
  assert.equal(resolved.heroes[0]!.hp, rio.hp);
  assert.equal(resolved.slain, state.slain);
  assert.ok(waitTargetsFor(queued, spell).some(unit => unit.uid === right));
  assert.deepEqual(rioIntactSeals(skipWait(queued, spell.id, right).heroes[0]!), ['left']);
  const gone = { ...queued, heroes: queued.heroes.map(unit => ({ ...unit, rioTwinLightning: undefined })) };
  assert.deepEqual(waitLandingTargets(gone, spell), []);
  assert.equal(endTurn(gone).heroes[0]!.hp, rio.hp, 'an expired seal does not redirect damage to Rio');
});

test('instant single-target Magic can break seals while random and area Magic cannot', () => {
  const start = charged();
  const rio = start.heroes[0]!;
  const left = rioSealUid(rio.uid, 'left');
  const instant = { ...start, hand: ['repulse' as const] };
  assert.ok(targetsFor(instant, 'repulse', 0).some(unit => unit.uid === left));
  assert.deepEqual(rioIntactSeals(playCard(instant, 0, left).heroes[0]!), ['right']);
  for (const id of ['arcaneCascade', 'crimsonExplosion', 'chaosBolt'] as const) {
    const state = { ...start, hand: [id] };
    assert.ok(!targetsFor(state, id, 0).some(unit => unit.uid === left));
    assert.equal(playCard(state, 0, left), state);
  }
});

test('old saved flight rules keep visual-only seals', () => {
  assert.equal(hasRioWatchtowerKit({ dailyKey: '2026-12-09', conquestVersion: 190 }), false);
  assert.equal(hasRioWatchtowerKit({ dailyKey: '2026-12-08', conquestVersion: 191, rankedDaily: true }), false);
  assert.equal(hasRioWatchtowerKit({ dailyKey: '2026-12-09', conquestVersion: 191, rankedDaily: true }), true);
});
test('current Crossed Talon previews and resolves four strikes; older fights keep six', () => {
  const ready = charged();
  const seed = { ...ready, heroes: ready.heroes.map(unit => ({ ...unit, row: 'front' as const,
    moveIndex: 6, rioTwinLightning: undefined, statuses: { ...unit.statuses, aloft: 0 } })) };
  for (const [enabled, hits] of [[true, 4], [false, 6]] as const) {
    const state = enabled ? seed : { ...seed, heroes: seed.heroes.map(unit => {
      const { rioWatchtowerKit: _current, ...old } = unit;
      return old;
    }) };
    const move = plannedHeroMove(state.heroes[0]!, state.heroes)?.move;
    assert.equal(move?.name, 'Crossed Talon');
    const attack = move?.effects.find(effect => effect.kind === 'attack');
    assert.equal(attack?.hits, hits);
    assert.equal(seed.player.hp - endTurn(state).player.hp, 3 * hits);
  }
});
test('area and random arrows damage Rio without touching either summoned seal', () => {
  const start = charged();
  const owner = start.heroes[0]!;
  const left = rioSealUid(owner.uid, 'left');
  for (const card of ['arrowRain', 'volley'] as const) {
    const state = { ...start, hand: [card] };
    assert.ok(!targetsFor(state, card, 0).some(unit => unit.uid === left));
    assert.equal(playCard(state, 0, left), state, 'area cards cannot explicitly choose a seal either');
    const after = playCard(state, 0, owner.uid);
    assert.notEqual(after, state);
    assert.ok(after.heroes[0]!.hp < owner.hp);
    assert.deepEqual(rioIntactSeals(after.heroes[0]!), ['left', 'right']);
  }
});
test('current Heavenly Dive cuts the damage but still scales with distance', () => {
  let active = charged();
  for (const [afterCharge, expected, legacy] of [[0, 71, 102], [1, 60, 85], [2, 48, 68], [3, 36, 51]]) {
    if (afterCharge) active = move(active, 'charge');
    const rio = active.heroes[0]!;
    const dive = plannedHeroMove(rio, active.heroes)?.move;
    assert.equal(dive?.name, 'Heavenly Dive');
    const strike = dive?.effects.find(effect => effect.kind === 'attack');
    assert.ok(strike);
    assert.equal(heroAttackOf(rio, strike).perHit, expected);
    const { rioReducedDive: _current, ...old } = rio;
    assert.equal(heroAttackOf(old, strike).perHit, legacy);
  }
});
test('Target 2 makes deliberate picks including seals, unlike random and area targeting', () => {
  const start = charged();
  const rio = start.heroes[0]!;
  const left = rioSealUid(rio.uid, 'left');
  const right = rioSealUid(rio.uid, 'right');
  const fork = { ...start, hand: ['forkedBolt' as const] };
  assert.ok(targetsFor(fork, 'forkedBolt', 0).some(unit => unit.uid === left));
  assert.equal(playCard(fork, 0, left), fork, 'must choose both targets');
  const both = playCard(fork, 0, left, [left, right]);
  assert.deepEqual(rioIntactSeals(both.heroes[0]!), []);
  assert.equal(both.heroes[0]!.hp, rio.hp);
  assert.equal(both.player.hp, fork.player.hp);
  assert.equal(both.hand.length, 0);
  for (const order of [[left, rio.uid], [rio.uid, left]]) {
    const mixed = playCard(fork, 0, order[0]!, order);
    assert.deepEqual(rioIntactSeals(mixed.heroes[0]!), ['right']);
    assert.equal(mixed.hand.length, 0);
  }
  const scatter = { ...start, hand: ['scatterShot' as const] };
  const mixed = playCard(scatter, 0, right, [right, rio.uid, left]);
  assert.deepEqual(rioIntactSeals(mixed.heroes[0]!), []);
});