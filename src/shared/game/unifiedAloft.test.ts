import assert from 'node:assert/strict';
import test from 'node:test';
import { aloftHeightOf, battleDistanceOf, canReach, combatRowOf, isAloft, pullHero } from './battlefield.ts';
import { endTurn, heroAttackOf, plannedHeroMove, startCombat } from './combat.ts';
import { isConquestVersion } from './conquestAreas.ts';
import { describeHeroIntent } from './describe.ts';
import { isEndlessBattleVersion } from './endless.ts';
import { canMove, move } from './movement.ts';
import { createSandboxWith, setTrainingAloftHeight } from './sandbox.ts';
import { hasUnifiedAloft, UNIFIED_ALOFT_CONQUEST_VERSION, UNIFIED_ALOFT_ENDLESS_VERSION } from './unifiedAloft.ts';

const current = () => createSandboxWith(5, ['grandGriffon'], true);

void test('generic distance uses the underlying line and separate default Aloft height, not the status count', () => {
  const fresh = startCombat({ hp: 66, maxHp: 66, deck: ['backhand'], heroIds: ['archangelMikhael', 'angelMage', 'kemor'], seed: 9, might: 1, unifiedAloft: true });
  const angel = fresh.heroes.find(unit => unit.heroId === 'angelMage')!;
  assert.equal(fresh.unifiedAloftHeight, 2);
  assert.ok(fresh.heroes.every(unit => unit.unifiedAloft && aloftHeightOf(unit) === 2));
  for (const [row, ground, air] of [['front', 1, 3], ['back', 2, 4], ['horizon', 3, 5]] as const) {
    const grounded = { ...angel, row };
    assert.equal(battleDistanceOf(grounded), ground);
    const flying = { ...grounded, statuses: { ...grounded.statuses, aloft: 9 } };
    assert.equal(battleDistanceOf(flying), air);
    assert.equal(canReach(flying, 'melee'), false);
  }
  const kemor = fresh.heroes.find(unit => unit.heroId === 'kemor')!;
  const hoveringKemor = { ...kemor, row: 'back' as const, ruthlessSun: 1 };
  assert.equal(battleDistanceOf(hoveringKemor), 2, 'Kemor Hover is visual, not Aloft');
});

void test('Rio telegraphs real Aloft 2, flies in Midline at distance 4, and every Charge closes one without grounding', () => {
  const fight = current();
  const [rio] = fight.heroes;
  const ready = { ...fight, heroes: [{ ...rio!, moveIndex: 1 }] };
  const planned = describeHeroIntent(ready.heroes[0]!, ready.heroes, 0, ready.player, ready.fieldObjects, ready);
  assert.match(planned.intents[0]!.label, /Aloft 2/);
  let moving = { ...endTurn(ready), energy: 15 };
  assert.equal(moving.heroes[0]?.row, 'front');
  assert.equal(combatRowOf(moving.heroes[0]!), 'back');
  assert.equal(battleDistanceOf(moving.heroes[0]!), 4);
  for (const expected of [3, 2, 1]) {
    assert.equal(canMove(moving, 'charge'), true);
    moving = move(moving, 'charge');
    assert.equal(battleDistanceOf(moving.heroes[0]!), expected);
    assert.ok(isAloft(moving.heroes[0]!));
    assert.equal(canReach(moving.heroes[0]!, 'melee'), false);
  }
  assert.equal(canMove(moving, 'charge'), false);
  const grounded = pullHero(moving.heroes, moving.heroes[0]!.uid, 1, true)[0]!;
  assert.equal(battleDistanceOf(grounded), 1);
  assert.equal(isAloft(grounded), false);
  assert.equal(canReach(grounded, 'melee'), true);
});

void test('Pull closes one step before landing and configurable height changes live limits and Dive scaling', () => {
  const start = current();
  const changed = setTrainingAloftHeight(start, 99);
  assert.equal(changed.unifiedAloftHeight, 5);
  const takeoff = endTurn({ ...changed, heroes: [{ ...changed.heroes[0]!, moveIndex: 1, rioTwinLightningUsed: true }] });
  const [rio] = takeoff.heroes;
  assert.equal(takeoff.unifiedAloftHeight, 5);
  assert.equal(battleDistanceOf(rio!), 7);
  const dive = plannedHeroMove(rio!, takeoff.heroes)!.move.effects[0]!;
  assert.equal(dive.kind, 'attack');
  assert.equal(heroAttackOf(rio!, dive).perHit, 107);
  const pulled = pullHero(takeoff.heroes, rio!.uid, 1, true)[0]!;
  assert.equal(battleDistanceOf(pulled), 6);
  assert.equal(isAloft(pulled), true);
  const closer = setTrainingAloftHeight(takeoff, 1);
  assert.equal(aloftHeightOf(closer.heroes[0]!), 1);
  assert.equal(battleDistanceOf(closer.heroes[0]!), 3);
  assert.equal(closer.heroes[0]?.statuses.aloft, rio?.statuses.aloft);
  assert.equal(battleDistanceOf({ ...rio!, aloftBaseRow: 'horizon' }), 8);
});

void test('previous signed versions and today’s Daily retain legacy flight math', () => {
  assert.ok(isConquestVersion(UNIFIED_ALOFT_CONQUEST_VERSION - 1));
  assert.ok(isConquestVersion(UNIFIED_ALOFT_CONQUEST_VERSION));
  assert.ok(isEndlessBattleVersion(UNIFIED_ALOFT_ENDLESS_VERSION - 1));
  assert.ok(isEndlessBattleVersion(UNIFIED_ALOFT_ENDLESS_VERSION));
  assert.equal(hasUnifiedAloft({ dailyKey: '2026-12-08', conquestVersion: UNIFIED_ALOFT_CONQUEST_VERSION, rankedDaily: true }), false);
  assert.equal(hasUnifiedAloft({ dailyKey: '2026-12-09', conquestVersion: UNIFIED_ALOFT_CONQUEST_VERSION, rankedDaily: true }), true);
  const [rio] = current().heroes;
  const { unifiedAloft: _, ...legacy } = rio!;
  assert.equal(battleDistanceOf({ ...legacy, row: 'front', approachedAloft: 1, statuses: { ...legacy.statuses, aloft: 3 } }), 2);
});
