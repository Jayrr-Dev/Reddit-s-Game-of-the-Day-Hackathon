import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { CombatState, HeroUnit } from '../../shared/game/types.ts';
import { meteorDelayOf, meteorGapAfter, meteorImpactBeats } from './meteorShower.ts';

void test('meteor delays use a lead beat, a quick volley, and a break', () => {
  assert.equal(meteorDelayOf(0), 0);
  assert.ok(meteorGapAfter(0) > meteorGapAfter(1));
  assert.ok(meteorGapAfter(4) > meteorGapAfter(3));
  assert.equal(meteorDelayOf(3) - meteorDelayOf(2), meteorGapAfter(2));
});

void test('shower previews change targets in order and end at the unchanged engine result', () => {
  const before = { heroes: [{ uid: 1, hp: 20 }, { uid: 2, hp: 20 }, { uid: 3, hp: 20 }] as HeroUnit[] } as CombatState;
  const after = { ...before, heroes: before.heroes.map(unit => ({ ...unit, hp: 5 })) };
  const staged = meteorImpactBeats(before, after, [3, 1, 2]);
  assert.deepEqual(staged.map(beat => beat.heroes.map(unit => unit.hp)), [[20, 20, 5], [5, 20, 5], [5, 5, 5]]);
  assert.equal(staged[2], after);
});
