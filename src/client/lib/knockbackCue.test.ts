import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { CombatState } from '../../shared/game/types.ts';
import { playerKnockbackCue } from './knockbackCue.ts';

const old = { player: { frostShatterDamageTaken: 2 } };
const push = (distance: number, frostShatterDamageTaken = 2, move: 'backStep' | 'charge' = 'backStep') => ({
  player: { frostShatterDamageTaken },
  forcedMovement: { count: 1, move, distance } satisfies NonNullable<CombatState['forcedMovement']>,
});

void test('a physical shove that shatters Frost gets the ice cue, once', () => {
  const after = push(1, 7);
  assert.deepEqual(playerKnockbackCue(old, after), { distance: 1, ice: true });
  assert.equal(playerKnockbackCue(after, after), undefined);
});

void test('direct ice recoil also gets the crack; ordinary recoil keeps its swoosh', () => {
  assert.deepEqual(playerKnockbackCue(old, push(2), 'ice'), { distance: 2, ice: true });
  assert.deepEqual(playerKnockbackCue(old, push(2), 'fire'), { distance: 2, ice: false });
});

void test('the Frost damage of a cornered shove still cracks the screen', () => {
  assert.deepEqual(playerKnockbackCue(old, push(0, 7)), { distance: 0, ice: true });
});

void test('blocked pushes that do not shatter, pulls, and unrelated damage are quiet', () => {
  assert.equal(playerKnockbackCue(old, push(0), 'ice'), undefined);
  assert.equal(playerKnockbackCue(old, push(1, 7, 'charge'), 'ice'), undefined);
  assert.equal(playerKnockbackCue(old, { player: { frostShatterDamageTaken: 7 } }), undefined);
});
