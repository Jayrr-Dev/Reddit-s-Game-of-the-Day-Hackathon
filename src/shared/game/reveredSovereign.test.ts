import assert from 'node:assert/strict';
import test from 'node:test';
import { endTurn, passivesOf, plannedHeroMoves, startCombat, withReveredSovereignActions } from './combat.ts';
import { buildAreaBattles, conquestStops, isConquestVersion, LATEST_CONQUEST_VERSION } from './conquestAreas.ts';
import { describeHeroIntent, PASSIVE_INFO } from './describe.ts';
import { REVERED_SOVEREIGN_CONQUEST_VERSION, ARTURUS_ROYAL_GUARD, hasReveredSovereign } from './reveredSovereign.ts';
import { createSandboxWith } from './sandbox.ts';

void test('the King’s companions act twice only every third turn, in preview and execution', () => {
  let state = startCombat({ heroIds: ARTURUS_ROYAL_GUARD, hp: 1000, maxHp: 1000, deck: ['backhand'], seed: 71, might: 1, reveredSovereign: true });
  assert.equal(state.turn, 1);
  const originalKing = state.heroes.find(unit => unit.heroId === 'holyKing')!;
  assert.ok(passivesOf(originalKing).includes('reveredSovereign'));
  assert.equal(PASSIVE_INFO.reveredSovereign.flavor, 'Great Leaders can command people to act.');
  for (let round = 1; round <= 6; round++) {
    assert.equal(state.turn, round);
    const after = endTurn(state);
    for (const unit of state.heroes) {
      const wanted = unit.heroId !== 'holyKing' && round % 3 === 0 ? 2 : 1;
      assert.equal(plannedHeroMoves(unit, state.heroes, state.fieldObjects, state).length, wanted, `${unit.heroId} turn ${round} planned`);
      assert.equal(describeHeroIntent(unit, state.heroes, 0, state.player, state.fieldObjects, state).moves.length, wanted);
      assert.equal(after.heroes.find(next => next.uid === unit.uid)!.moveIndex - unit.moveIndex, wanted, `${unit.heroId} turn ${round} executed`);
    }
    state = after;
  }
});

void test('Revered Sovereign does not stack, bypass stun, or persist after the King dies', () => {
  const base = startCombat({ heroIds: ARTURUS_ROYAL_GUARD, hp: 1000, maxHp: 1000, deck: ['backhand'], seed: 71, might: 1, reveredSovereign: true });
  const king = base.heroes.find(unit => unit.heroId === 'holyKing')!;
  const ally = base.heroes.find(unit => unit.heroId === 'archer')!;
  assert.equal(withReveredSovereignActions(2, ally, base.heroes, 3), 2);
  assert.equal(withReveredSovereignActions(3, ally, base.heroes, 3), 3);
  assert.equal(withReveredSovereignActions(1, king, base.heroes, 3), 1);
  assert.equal(withReveredSovereignActions(1, ally, [{ ...king, hp: 0 }, ally], 3), 1);
  const { reveredSovereign: _flag, ...legacyKing } = king;
  assert.equal(withReveredSovereignActions(1, ally, [legacyKing, ally], 3), 1);
  const state = { ...base, turn: 3, heroes: base.heroes.map(unit => unit.uid === ally.uid ? { ...unit, stunTurns: 1 } : unit) };
  const next = endTurn(state);
  assert.equal(next.heroes.find(unit => unit.uid === ally.uid)?.moveIndex, ally.moveIndex);
});

void test('only new Story runs add the royal escort, and Arturus gains his trait in Training', () => {
  const day = '2026-12-08', stop = 4;
  assert.equal(LATEST_CONQUEST_VERSION, REVERED_SOVEREIGN_CONQUEST_VERSION);
  assert.ok(isConquestVersion(182) && isConquestVersion(183));
  for (const version of [182, 183] as const) {
    const location = conquestStops(day, stop, 0, version).find(x => x.site?.cityBoss === 'holyKing')!;
    const battle = buildAreaBattles(location.site!, day, stop, location.optionIndex ?? 1, version).find(x => x.finish === 'location-boss')!;
    assert.deepEqual(battle.waves.at(-1)?.heroIds, version === 183 ? ARTURUS_ROYAL_GUARD : ['holyKing']);
  }
  assert.equal(hasReveredSovereign({ conquestVersion: 183, dailyKey: day, rankedDaily: true }), false);
  const training = createSandboxWith(5, ARTURUS_ROYAL_GUARD, true);
  assert.ok(passivesOf(training.heroes.find(unit => unit.heroId === 'holyKing')!).includes('reveredSovereign'));
});
