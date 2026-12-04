import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bleedOnAttack, createCombatant } from './combatant.ts';
import { ATTACK_BLEED_CONQUEST_VERSION, ENDURANCE_DRAW_CONQUEST_VERSION } from './conquestAreas.ts';
import { createEndless, ENDLESS_BATTLE_VERSION } from './endless.ts';
import { createRun, runReducer } from './run.ts';

void test('Bleed bites once, rounds up, and counts only existing stacks', () => {
  const base = createCombatant(100, 100);
  const target = { ...base, guard: 20, statuses: { ...base.statuses, bleed: 15 } };
  const result = bleedOnAttack(target, 9, base, 3);
  assert.deepEqual([result.hp, result.guard, result.bleedTaken, result.statuses.bleed], [100, 15, 0, 14]);
  assert.equal(bleedOnAttack(target, 9, base, 0), target);
  assert.equal(bleedOnAttack(target, 0, base, 3), target);
  assert.equal(bleedOnAttack(target, 9, { ...base, legacyPerHitBleed: true }, 3).bleedTaken, 9);
  assert.equal(bleedOnAttack({ ...target, legacyPerHitBleed: true }, 9, base, 3).bleedTaken, 9);
});

void test('existing Story and Daily replays keep the original Bleed rule', () => {
  for (const version of [ENDURANCE_DRAW_CONQUEST_VERSION, ATTACK_BLEED_CONQUEST_VERSION] as const) {
    const start = createRun('attack-bleed', undefined, 0, 0, [], undefined, 1, undefined, false, version);
    const run = runReducer(start, { type: 'chooseStop', option: 0 });
    assert.equal(run.phase.kind, 'combat');
    assert.equal(!!run.phase.combat.player.legacyPerHitBleed, version === ENDURANCE_DRAW_CONQUEST_VERSION);
  }
  for (const version of [10, ENDLESS_BATTLE_VERSION] as const) {
    const run = createEndless('attack-bleed', ['backhand'], version);
    assert.equal(run.phase.kind, 'combat');
    assert.equal(!!run.phase.combat.player.legacyPerHitBleed, version === 10);
  }
});
