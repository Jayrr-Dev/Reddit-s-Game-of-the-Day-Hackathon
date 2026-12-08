import assert from 'node:assert/strict';
import test from 'node:test';
import { endTurn, endTurnSteps, plannedHeroMove, playCard, playCardSteps, targetsFor } from './combat.ts';
import { rioIntactSeals, rioSealUid, hasRioWatchtowerKit } from './rioAir.ts';
import { describeHeroIntent } from './describe.ts';
import { createSandboxWith } from './sandbox.ts';
import { isRunAction } from './run.ts';

const charged = () => {
  const fight = createSandboxWith(7, ['grandGriffon'], true);
  const start = { ...fight, player: { ...fight.player, hp: 600, maxHp: 600 },
    heroes: fight.heroes.map(unit => ({ ...unit, hp: Math.floor(unit.maxHp / 2) })) };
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
  for (const id of ['backhand', 'skyAnchor'] as const) assert.ok(!targetsFor(next, id).some(unit => unit.uid === left));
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