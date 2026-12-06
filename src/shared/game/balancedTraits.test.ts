import assert from 'node:assert/strict';
import { test } from 'node:test';
import { characterBonuses, traitNodeArms, traitNodeGains, playerHpCap, restoreCharacter } from './character.ts';
import { BALANCED_TRAITS_CONQUEST_VERSION, EDGE_ARMS_CONQUEST_VERSION, ENDURANCE_HAND_CONQUEST_VERSION, SPECIFIC_ARMS_CONQUEST_VERSION } from './conquestAreas.ts';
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

void test('Vigor starts at +5 and shifts HP deeper without changing its cap or Guard', () => {
  const { left, right } = traitNodeArms('vigor');
  const gains = (node: number) => traitNodeGains('vigor', node, false, false, false, false, true);
  const sumHp = (nodes: readonly number[]) => nodes.reduce((sum, id) => sum + (gains(id).maxHp ?? 0), 0);
  assert.equal(gains(1).maxHp, 5);
  assert.ok(left.every(id => (gains(id).maxHp ?? 0) >= 1));
  assert.equal(sumHp(right), 0);
  assert.equal(sumHp([1, ...left]), 260);
  assert.ok(sumHp(left.slice(0, 8)) < sumHp(left.slice(8, 16)));
  assert.ok(sumHp(left.slice(8, 16)) < sumHp(left.slice(16, 24)));
  assert.ok(sumHp(left.slice(16, 24)) < sumHp(left.slice(24)));
  assert.equal(right.reduce((sum, id) => sum + (gains(id).shieldPercent ?? 0), 0), 45);
});

// --- EDGE ARMS (Conquest v76) ---
void test('edge-arm boards keep each node increase but give Blunt/Arrow to the left arm and Sharp/Bolt to the right', () => {
  for (const [trait, pooled, left, right] of [['strength', 'meleePercent', 'bluntPercent', 'sharpPercent'], ['dexterity', 'rangePercent', 'arrowPercent', 'boltPercent']] as const) {
    const arms = traitNodeArms(trait);
    for (const [side, edge] of [[arms.left, left], [arms.right, right]] as const) {
      for (const id of side) {
        const before = traitNodeGains(trait, id, false, false, false, false, true)[pooled] ?? 0;
        const after = traitNodeGains(trait, id, false, false, false, false, true, false, true);
        assert.equal(after[edge] ?? 0, before, `${trait} node ${id}`);
        assert.equal(after[pooled], undefined);
      }
    }
  }
  const run = createRun('edge-arms', undefined, 0, 0, [], undefined, 1, undefined, false, EDGE_ARMS_CONQUEST_VERSION);
  assert.equal(run.character.edgeArms, true);
  assert.equal(createRun('edge-arms', undefined, 0, 0, [], undefined, 1, undefined, false, BALANCED_TRAITS_CONQUEST_VERSION).character.edgeArms, undefined);
});

// --- SPECIFIC ARMS (Conquest v79) ---
void test('specific-arm boards keep every node increase but each arm only raises its own side', () => {
  const sides = {
    strength: [['bluntPercent', 'bluntFlat'], ['sharpPercent', 'sharpFlat']],
    dexterity: [['arrowPercent', 'arrowFlat', 'accuracyPercent'], ['boltPercent', 'boltFlat', 'accuracyPercent']],
    intelligence: [['magicPercent', 'magicFlat'], ['elementalPercent', 'magicFlat']],
    scorn: [['statusDamagePercent', 'statusFlat'], ['curseDamagePercent', 'curseFlat', 'cursePotencyPercent']],
  } as const;
  const total = (gain: Record<string, number | undefined>) => Object.values(gain).reduce<number>((sum, value) => sum + (value ?? 0), 0);
  for (const [trait, [leftStats, rightStats]] of Object.entries(sides) as [keyof typeof sides, typeof sides[keyof typeof sides]][]) {
    const arms = traitNodeArms(trait);
    for (const [side, allowed] of [[arms.left, leftStats], [arms.right, rightStats]] as const) {
      for (const id of side) {
        const gain = traitNodeGains(trait, id, false, false, false, false, true, true, 'all');
        assert.equal(total(gain), total(traitNodeGains(trait, id, false, false, false, false, true, true)), `${trait} node ${id}`);
        for (const stat of Object.keys(gain)) assert.ok((allowed as readonly string[]).includes(stat), `${trait} node ${id}: ${stat}`);
      }
    }
  }
  const run = createRun('specific-arms', undefined, 0, 0, [], undefined, 1, undefined, false, SPECIFIC_ARMS_CONQUEST_VERSION);
  assert.equal(run.character.specificArms, true);
});
