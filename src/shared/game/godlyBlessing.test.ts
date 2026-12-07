import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createSandboxWith, SANDBOX_SCENARIOS } from './sandbox.ts';
import { blessGodlyStacks, boostGodlyMoves, GODLY_BLESSING } from './godlyBlessing.ts';
import { passivesOf } from './combat.ts';
import { getCatalogHero } from './heroes.ts';

void test('Godly Blessing test scenario blesses each Sentinel by tier', () => {
  const scenario = SANDBOX_SCENARIOS.find(entry => entry.id === 'godlyBlessingTest');
  assert.ok(scenario?.adminOnly);
  const fight = createSandboxWith(7, scenario.heroIds, scenario.startsInPlace, 'all', undefined, undefined, undefined, undefined, undefined, undefined, undefined, scenario.blessings);
  const byUid = [...fight.heroes].sort((a, b) => a.uid - b.uid);
  const plain = byUid[0]!;
  assert.equal(plain.godlyBlessing, undefined);
  for (const tier of [1, 2, 3] as const) {
    const blessed = byUid[tier]!;
    assert.equal(blessed.godlyBlessing, tier);
    assert.equal(blessed.maxHp, Math.round(plain.maxHp * (1 + GODLY_BLESSING[tier].bonus)));
    assert.equal(blessed.hp, blessed.maxHp);
    assert.ok(Math.abs(blessed.might - plain.might * (1 + GODLY_BLESSING[tier].bonus)) < 1e-9);
  }
  // Tier III always rolls a bonus.
  assert.ok(byUid[3]!.godlyPassive);
});

void test('a rolled boss passive joins the unit passives', () => {
  const fight = createSandboxWith(1, ['hornedSentinel'], true, 'all', undefined, undefined, undefined, undefined, undefined, undefined, undefined, [3]);
  const unit = fight.heroes[0]!;
  const bonus = unit.godlyPassive;
  assert.ok(bonus);
  if (bonus !== 'knockbackPlus' && bonus !== 'pinPlus') assert.ok(passivesOf(unit).includes(bonus));
});

void test('move boosts add 1 to Knockback and Pin', () => {
  const moves = [{ name: 'Test', effects: [{ kind: 'knockBack' as const, lines: 1 }, { kind: 'pin' as const, amount: 2 }] }];
  const knock = boostGodlyMoves(moves, 'knockbackPlus')[0]!.effects;
  assert.deepEqual(knock, [{ kind: 'knockBack', lines: 2 }, { kind: 'pin', amount: 2 }]);
  const pin = boostGodlyMoves(moves, 'pinPlus')[0]!.effects;
  assert.deepEqual(pin, [{ kind: 'knockBack', lines: 1 }, { kind: 'pin', amount: 3 }]);
  assert.equal(boostGodlyMoves(moves, 'vigor'), moves);
  assert.ok(getCatalogHero('hornedSentinel').moves.length > 0);
});

void test('blessing scales applied affliction stacks by tier, rounding up', () => {
  const move = { id: 'm', name: 'M', effects: [
    { kind: 'burn', amount: 3 },
    { kind: 'attack', amount: 5, hits: 1, type: 'melee', perHit: [{ status: 'poison', amount: 2 }, { status: 'bleed', amount: 2, fixed: true }] },
    { kind: 'pin', amount: 1 },
  ] } as unknown as Parameters<typeof blessGodlyStacks>[0][number];
  const [one] = blessGodlyStacks([move], 1);
  const [three] = blessGodlyStacks([move], 3);
  assert.deepEqual(one!.effects[0], { kind: 'burn', amount: 4 });
  assert.deepEqual(three!.effects[0], { kind: 'burn', amount: 6 });
  const attack = three!.effects[1] as { perHit: readonly { amount: number }[] };
  assert.deepEqual(attack.perHit.map(p => p.amount), [4, 2]);
  assert.deepEqual(three!.effects[2], { kind: 'pin', amount: 1 });
  assert.equal(blessGodlyStacks([move], undefined)[0], move);
});
