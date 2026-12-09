import assert from 'node:assert/strict';
import test from 'node:test';
import { endTurn, endTurnSteps, passivesOf, plannedHeroMove, startCombat } from './combat.ts';
import { describeHeroMoveList, PASSIVE_INFO } from './describe.ts';
import { ELITE_IDS, getHero, LEGACY_REGIONAL_UNIT_IDS, REGIONAL_UNIT_IDS } from './heroes.ts';
import { createSandboxWith, groupScenariosByUnitType, SANDBOX_SCENARIOS, soloUnitScenario } from './sandbox.ts';
import { hasTyrellSwordsman, TYRELL_ID, TYRELL_LEGACY_RIGHT_SWING, TYRELL_MOVES, TYRELL_SWORDSMAN_CONQUEST_VERSION } from './tyrell.ts';

const start = () => {
  const state = createSandboxWith(7, [TYRELL_ID], true);
  return { ...state, player: { ...state.player, hp: 200, maxHp: 200 } };
};

void test('Tyrell is an inspectable human Officer in Training, with no Campaign spawn or Holy King replacement', () => {
  assert.equal(getHero(TYRELL_ID).tier, 'officer');
  assert.ok(passivesOf(start().heroes[0]!).includes('masterSwordsman'));
  assert.equal(PASSIVE_INFO.masterSwordsman.label, 'Master Swordsman');
  assert.equal(getHero('holyKing').name, 'Holy King Arturus');
  const scenario = SANDBOX_SCENARIOS.find(entry => entry.id === TYRELL_ID);
  assert.deepEqual(scenario?.heroIds, [TYRELL_ID]);
  assert.equal(soloUnitScenario(TYRELL_ID).adminOnly, undefined);
  assert.ok(groupScenariosByUnitType().find(group => group.label === 'Humans')?.scenarios.includes(scenario!));
  assert.deepEqual(describeHeroMoveList(TYRELL_ID).map(move => move.name), Object.values(TYRELL_MOVES));
  assert.ok(!ELITE_IDS.includes(TYRELL_ID));
  assert.ok([...LEGACY_REGIONAL_UNIT_IDS, ...REGIONAL_UNIT_IDS].every(region => Object.values(region).every(ids => !ids.includes(TYRELL_ID))));
});

void test('solo Tyrell rotates through eight moves, with Parry from Riposte, Measured Retreat, and every third attack', () => {
  let fight = start();
  let attacks = 0;
  for (const name of Object.values(TYRELL_MOVES)) {
    assert.equal(plannedHeroMove(fight.heroes[0]!, fight.heroes)?.move.name, name);
    const next = endTurn(fight);
    const directParry = name === TYRELL_MOVES.measuredRetreat ? 2 : name === TYRELL_MOVES.riposte ? 1 : 0;
    const attacking = name !== TYRELL_MOVES.block && name !== TYRELL_MOVES.measuredRetreat;
    const parryGain = directParry + (attacking && ++attacks % 3 === 0 ? 1 : 0);
    assert.equal(next.heroes[0]!.tyrellAttackProgress ?? 0, attacks % 3, name);
    const beforeAttack = Math.max(0, fight.heroes[0]!.statuses.parry - (fight.player.parryDecay ? 1 : 0));
    assert.equal(next.heroes[0]!.statuses.parry, beforeAttack + parryGain, name);
    if (name === TYRELL_MOVES.measuredRetreat) {
      assert.equal(next.heroes[0]!.row, 'back');
      assert.equal(next.player.hp, fight.player.hp);
    } else if (name === TYRELL_MOVES.block) {
      assert.equal(next.heroes[0]!.guard, 17);
      assert.equal(next.player.hp, fight.player.hp);
    } else if (name === TYRELL_MOVES.doubleSwing) {
      const strikes = endTurnSteps(fight).filter(step => step.tyrellAttackHit !== undefined);
      assert.deepEqual(strikes.map(step => step.tyrellAttackHit), [0, 1]);
      assert.deepEqual(strikes.map(step => step.state.player.hp), [fight.player.hp - 7, fight.player.hp - 14]);
      assert.equal(fight.player.hp - next.player.hp, 14);
    } else if (name === TYRELL_MOVES.riposte) {
      assert.equal(fight.player.hp - next.player.hp, 8);
    } else {
      assert.ok(next.player.hp < fight.player.hp);
    }
    fight = next;
  }
});

void test('only the new Artus encounter grants the summoned Officer Master Swordsman', () => {
  for (const enabled of [false, true]) {
    const initial = startCombat({ heroIds: ['holyKing'], hp: 500, maxHp: 500, deck: ['backhand'],
      seed: 71, might: 1, formation: 'home', artusSupport: true, tyrellSwordsman: enabled });
    const fight = endTurn(initial);
    const tyrell = fight.heroes.find(unit => unit.heroId === TYRELL_ID)!;
    assert.equal(passivesOf(tyrell).includes('masterSwordsman'), enabled);
    const riposteTurn = { ...tyrell, moveIndex: 1 };
    const move = plannedHeroMove(riposteTurn, fight.heroes.map(unit => unit.uid === tyrell.uid ? riposteTurn : unit))!.move;
    assert.equal(move.name, enabled ? TYRELL_MOVES.riposte : TYRELL_LEGACY_RIGHT_SWING);
    assert.equal(move.effects.some(effect => effect.kind === 'parry'), enabled);
  }
  const version = TYRELL_SWORDSMAN_CONQUEST_VERSION;
  assert.equal(hasTyrellSwordsman({ dailyKey: '2026-12-09', conquestVersion: version - 1 }), false);
  assert.equal(hasTyrellSwordsman({ dailyKey: '2026-12-08', conquestVersion: version, rankedDaily: true }), false);
  assert.equal(hasTyrellSwordsman({ dailyKey: '2026-12-09', conquestVersion: version, rankedDaily: true }), true);
});

void test('jump and Rush close from midline and Charge closes from Horizon without striking through occupied lines', () => {
  const fight = start();
  const [tyrell] = fight.heroes;
  for (const [row, moveIndex, move, damage] of [
    ['back', 2, TYRELL_MOVES.jumpAttack, 15],
    ['back', 6, TYRELL_MOVES.guardbreakerRush, 11],
    ['horizon', 7, TYRELL_MOVES.chargingAttack, 17],
  ] as const) {
    const unit = { ...tyrell!, row, moveIndex };
    const before = { ...fight, heroes: [unit] };
    const strikes = endTurnSteps(before);
    const advance = strikes.find(beat => beat.tyrellAdvance)!;
    assert.equal(advance.move?.name, move);
    assert.equal(advance.state.player.hp, before.player.hp);
    assert.equal(advance.state.heroes[0]?.row, 'front');
    const impact = strikes.find(beat => beat.move?.name === move && beat.attackType === 'melee')!;
    assert.equal(impact.state.heroes[0]?.row, 'front');
    assert.equal(before.player.hp - impact.state.player.hp, damage);
    const pinned = { ...unit, statuses: { ...unit.statuses, pin: 1 } };
    assert.notEqual(plannedHeroMove(pinned, [pinned])?.move.name, move);
  }
});
