import assert from 'node:assert/strict';
import { test } from 'node:test';
import { advanceHeroes, preferredRow, usesHybridFormation } from './battlefield.ts';
import { createHeroUnit, endTurn, plannedHeroMove, startCombat } from './combat.ts';
import { preferredPositionLabel } from './describe.ts';
import { hashSeed } from './rng.ts';
import type { HeroUnit } from './types.ts';

function field(legacyFormation = false) {
  const state = startCombat({ hp: 200, maxHp: 200, deck: ['backhand'], heroIds: ['inquisitor'],
    might: 1, seed: hashSeed('hybrid-formation'), legacyFormation });
  const actor: HeroUnit = { ...state.heroes[0]!, row: 'back', col: 2, moveIndex: 3 };
  return { ...state, heroes: [actor] };
}

void test('Hybrid takes either close line as home without changing boss formations', () => {
  const unit = field().heroes[0]!;
  assert.ok(usesHybridFormation(unit));
  assert.ok(usesHybridFormation({ heroId: 'valen' }));
  assert.ok(!usesHybridFormation({ heroId: 'maren' }));
  assert.ok(!usesHybridFormation({ heroId: 'archangelZeruel' }));
  assert.equal(preferredRow(unit), 'back');
  assert.equal(preferredRow({ ...unit, row: 'front' }), 'front');
  assert.equal(advanceHeroes([{ ...unit, row: 'horizon' }])[0]?.row, 'back');
  assert.equal(preferredPositionLabel('inquisitor'), 'Hybrid (Frontline / Midline)');
});

void test('a Hybrid steps from midline to melee on its scheduled turn', () => {
  const state = field();
  const unit = state.heroes[0]!;
  const plan = plannedHeroMove(unit, state.heroes);
  assert.equal(plan?.move.name, 'Judgment Blade');
  assert.equal(plan.move.effects[0]?.kind, 'advanceSelf');
  const next = endTurn(state);
  assert.equal(next.heroes[0]?.row, 'front');
  assert.ok(next.player.hp < state.player.hp);
  assert.ok(next.playHistory?.some(action => 'attackName' in action && action.attackName === 'Judgment Blade'));
});

void test('Hybrids cast from both close lines, but do not lunge while pinned or in pre-v20 replays', () => {
  const unit = field().heroes[0]!;
  for (const row of ['front', 'back'] as const) {
    const ready = { ...unit, row, moveIndex: 1 };
    assert.equal(plannedHeroMove(ready, [ready])?.move.name, 'Oathbreaker');
  }
  const pinned = { ...unit, statuses: { ...unit.statuses, pin: 1 } };
  assert.equal(plannedHeroMove(pinned, [pinned])?.move.name, 'Penance');
  const old = field(true).heroes[0]!;
  assert.ok(!usesHybridFormation(old));
  assert.equal(plannedHeroMove(old, [old])?.move.name, 'Penance');
});

void test('a blocked frontline makes a Hybrid fall back to a legal spell', () => {
  const unit = field().heroes[0]!;
  const wall = [0, 1, 2].map((col): HeroUnit => ({ ...createHeroUnit('squire', 9 + col, 1), row: 'front', col }));
  assert.equal(plannedHeroMove(unit, [unit, ...wall])?.move.name, 'Penance');
});
