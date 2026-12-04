import assert from 'node:assert/strict';
import { test } from 'node:test';
import { characterBonuses, traitNodeArms, traitNodeGains, playerHpCap, restoreCharacter } from './character.ts';
import { BALANCED_TRAITS_CONQUEST_VERSION, ENDURANCE_HAND_CONQUEST_VERSION } from './conquestAreas.ts';
import { createEndless, ENDLESS_BATTLE_VERSION } from './endless.ts';
import { createRun, runReducer } from './run.ts';

const stats = (balanced: boolean) => characterBonuses({ vigor: 64, strength: 64, dexterity: 64, intelligence: 64, scorn: 64, endurance: 64 }, undefined, undefined, false, false, false, 0, false, false, false, balanced);
void test('rounded caps pool both arms and leave Endurance unchanged', () => {
  const old = stats(false), next = stats(true);
  assert.deepEqual([next.maxHp, next.shieldPercent, next.meleePercent, next.meleeFlat, next.rangePercent, next.rangeFlat,
    next.accuracyPercent, next.magicPercent, next.afflictionDamagePercent, next.afflictionFlat, next.cursePotencyPercent],
  [326, 45, 230, 70, 375, 110, 95, 505, 120, 15, 75]);
  assert.deepEqual([next.startingEnergy, next.maxEnergy, next.retainEnergy, next.cardsPerTurn, next.handSize, next.healingPercent, next.shieldFlat],
    [old.startingEnergy, old.maxEnergy, old.retainEnergy, old.cardsPerTurn, old.handSize, old.healingPercent, old.shieldFlat]);
  assert.equal(old.maxHp, 666);
  assert.equal(playerHpCap(false, true), 326);
  for (const [trait, shared] of [['strength','meleePercent'], ['dexterity','rangePercent'], ['intelligence','magicPercent'], ['scorn','afflictionDamagePercent']] as const) {
    const arms = traitNodeArms(trait);
    for (const arm of [arms.left, arms.right]) assert.ok(arm.some(node => (traitNodeGains(trait, node, false, false, false, false, true)[shared] ?? 0) > 0), trait);
  }
});
void test('existing Story and Endless versions keep their old boards', () => {
  for (const version of [ENDURANCE_HAND_CONQUEST_VERSION, BALANCED_TRAITS_CONQUEST_VERSION] as const) {
    const run = createRun('balanced-trait-board', undefined, 0, 0, [], undefined, 1, undefined, false, version);
    const expected = version === BALANCED_TRAITS_CONQUEST_VERSION;
    assert.equal(!!restoreCharacter(run.character).balancedTraitBoard, expected);
    const started = runReducer(run, { type: 'chooseStop', option: 0 });
    assert.equal(started.phase.kind, 'combat');
    assert.equal(!!started.phase.combat.player.balancedTraitBoard, expected);
  }
  for (const version of [16, ENDLESS_BATTLE_VERSION] as const) {
    const endless = createEndless('balanced-trait-board', ['backhand'], version);
    assert.equal(endless.phase.kind, 'combat');
    assert.equal(!!endless.phase.combat.player.balancedTraitBoard, version === ENDLESS_BATTLE_VERSION);
  }
});
