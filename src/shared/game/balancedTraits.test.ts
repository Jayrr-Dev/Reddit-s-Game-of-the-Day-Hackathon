import assert from 'node:assert/strict';
import { test } from 'node:test';
import { characterBonuses, traitNodeArms, traitNodeGains, playerHpCap, restoreCharacter } from './character.ts';
import { BALANCED_TRAITS_CONQUEST_VERSION, EDGE_ARMS_CONQUEST_VERSION, ENDURANCE_HAND_CONQUEST_VERSION, SPECIFIC_ARMS_CONQUEST_VERSION } from './conquestAreas.ts';
import { createEndless, ENDLESS_BATTLE_VERSION } from './endless.ts';
import { createRun, runReducer } from './run.ts';
import { afflictionAmount, createCombatant } from './combatant.ts';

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
void test('specific-arm boards grant only their own bonuses', () => {
  const sides = {
    strength: [['bluntPercent', 'bluntFlat'], ['sharpPercent', 'sharpFlat']],
    dexterity: [['arrowPercent', 'arrowFlat', 'accuracyPercent'], ['boltPercent', 'boltFlat', 'accuracyPercent']],
    intelligence: [['magicPercent', 'magicFlat'], ['elementalPercent', 'elementalStackBonus']],
    scorn: [['statusDamagePercent', 'statusFlat'], ['curseDamagePercent', 'curseFlat', 'cursePotencyPercent']],
  } as const;
  const total = (gain: Record<string, number | undefined>) => Object.values(gain).reduce<number>((sum, value) => sum + (value ?? 0), 0);
  for (const [trait, [leftStats, rightStats]] of Object.entries(sides) as [keyof typeof sides, typeof sides[keyof typeof sides]][]) {
    const arms = traitNodeArms(trait);
    for (const [side, allowed] of [[arms.left, leftStats], [arms.right, rightStats]] as const) {
      for (const id of side) {
        const gain = traitNodeGains(trait, id, false, false, false, false, true, true, 'all');
        const pool = traitNodeGains(trait, id, false, false, false, false, true, true);
        if (trait === 'intelligence') {
          assert.equal(Object.keys(gain).length, 1, 'no hybrid node ' + id);
          if (side === arms.right) {
            assert.equal(gain.elementalStackBonus ?? 0, [6, 28, 54, 2, 48, 26, 51, 32].includes(id) ? 1 : 0);
          }
        } else {
          const movedPoint = trait === 'strength' && [22, 35, 42, 54].includes(id) ||
            trait === 'scorn' && [3, 21].includes(id) ? 1 : 0;
          assert.equal(total(gain), total(pool) + movedPoint, trait + ' node ' + id);
        }
        for (const stat of Object.keys(gain)) assert.ok((allowed as readonly string[]).includes(stat), `${trait} node ${id}: ${stat}`);
      }
    }
  }
  const run = createRun('specific-arms', undefined, 0, 0, [], undefined, 1, undefined, false, SPECIFIC_ARMS_CONQUEST_VERSION);
  assert.equal(run.character.specificArms, true);
});

void test('the Strength junction unlocks both paths without granting damage', () => {
  const gains = (node: number) => traitNodeGains('strength', node, false, false, false, false, true, true, 'all');
  const { left, right } = traitNodeArms('strength');
  assert.deepEqual(gains(1), {});
  assert.equal(left.reduce((n, id) => n + (gains(id).bluntFlat ?? 0), 0), 35);
  assert.equal(right.reduce((n, id) => n + (gains(id).sharpFlat ?? 0), 0), 35);
  for (const id of [22, 35, 42, 54]) assert.ok(right.includes(id) && (gains(id).sharpFlat ?? 0) >= 2);
});
void test('Malevolence and Intelligence move junction bonuses to the matching branch', () => {
  const gain = (trait: 'scorn' | 'intelligence', node: number) =>
    traitNodeGains(trait, node, false, false, false, false, true, true, 'all');
  assert.deepEqual(gain('scorn', 1), {});
  assert.deepEqual(gain('intelligence', 1), {});
  assert.equal(gain('scorn', 3).curseDamagePercent, 3);
  assert.equal(gain('scorn', 21).curseDamagePercent, 3);
  assert.deepEqual(gain('intelligence', 17), { magicPercent: 10 });
  for (const trait of ['scorn', 'intelligence'] as const) {
    const { left, right } = traitNodeArms(trait);
    const nodes = [1, ...left, ...right];
    const total = (node: number) => Object.values(gain(trait, node)).reduce((sum, value) => sum + (value ?? 0), 0);
    const pooled = (node: number) =>
      Object.values(traitNodeGains(trait, node, false, false, false, false, true, true))
        .reduce((sum, value) => sum + (value ?? 0), 0);
    if (trait === 'scorn') {
      assert.equal(nodes.reduce((sum, node) => sum + total(node), 0), nodes.reduce((sum, node) => sum + pooled(node), 0));
    } else {
      assert.equal(nodes.reduce((sum, node) => {
        const g = gain(trait, node);
        return sum + (g.magicPercent ?? 0) + (g.elementalPercent ?? 0);
      }, 0), 400);
      assert.equal(left.reduce((sum, node) => sum + (gain(trait, node).magicFlat ?? 0), 0), 59);
      assert.equal(right.reduce((sum, node) => sum + (gain(trait, node).elementalStackBonus ?? 0), 0), 8);
    }
  }
});
void test('elemental milestones and ordinary statuses add stacks independently in combat', () => {
  const base = createCombatant(50, 50);
  const flags = { balancedTraitBoard: true, specificArms: true, arcaneCharge: true } as const;
  const noTraits = { vigor: 0, strength: 0, dexterity: 0, intelligence: 0, scorn: 0, endurance: 0 };
  const player = { ...base, ...flags, traits: { ...noTraits, intelligence: 64, scorn: 64 } };
  const statusOnly = { ...base, ...flags, traits: { ...noTraits, scorn: 64 } };
  const elementalOnly = { ...base, ...flags, traits: { ...noTraits, intelligence: 64 } };
  for (const status of ['burn', 'frost', 'shock'] as const) {
    assert.equal(afflictionAmount(10, player, status), 18);
    assert.equal(afflictionAmount(10, statusOnly, status), 10);
  }
  for (const status of ['bleed', 'poison', 'hex'] as const) {
    assert.equal(afflictionAmount(10, player, status), afflictionAmount(10, statusOnly, status));
    assert.equal(afflictionAmount(10, elementalOnly, status), 10);
  }
  assert.ok(afflictionAmount(10, statusOnly, 'poison') > 10);
  const before = { ...base, balancedTraitBoard: true as const, traits: { ...noTraits, scorn: 64 } };
  assert.equal(afflictionAmount(10, before, 'burn'), 25);
});
void test('the current Endurance star moves its two Guard points to the Guard path', () => {
  const gain = (node: number, current: boolean) =>
    traitNodeGains('endurance', node, false, false, false, false, true, true, current ? 'all' : true);
  const recipients = traitNodeArms('endurance').left.slice(0, 2);
  assert.deepEqual(gain(1, true), {});
  assert.deepEqual(gain(1, false), { shieldFlat: 2 });
  for (const id of recipients) assert.equal(gain(id, true).shieldFlat, (gain(id, false).shieldFlat ?? 0) + 1);
  const cap = (current: boolean) =>
    characterBonuses({ endurance: 64 }, undefined, undefined, false, false, false, 0, false, false, false, true, true, current ? 'all' : true);
  assert.deepEqual(cap(true), cap(false));
});


void test('current Vigor moves the starting star HP across the HP branch', () => {
  const { left, right } = traitNodeArms('vigor');
  const gain = (id: number, current: boolean) =>
    traitNodeGains('vigor', id, false, false, false, false, true, true, current ? 'all' : true);
  assert.deepEqual(gain(1, true), {});
  assert.equal(gain(1, false).maxHp, 5);
  const bonus = left.map(id => (gain(id, true).maxHp ?? 0) - (gain(id, false).maxHp ?? 0));
  assert.deepEqual(bonus.filter(Boolean), [1, 1, 1, 1, 1]);
  assert.equal(bonus[0], 1);
  assert.equal(bonus.slice(-2).reduce((a, b) => a + b, 0), 1);
  assert.equal(left.reduce((total, id) => total + (gain(id, true).maxHp ?? 0), 0), 260);
  for (const id of right) assert.deepEqual(gain(id, true), gain(id, false));
});
