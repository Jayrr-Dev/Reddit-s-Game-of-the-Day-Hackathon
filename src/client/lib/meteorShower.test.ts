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

void test('a lethal meteor keeps its target on screen until that target lands', () => {
  const before = { heroes: [{ uid: 1, hp: 20 }, { uid: 2, hp: 4 }, { uid: 3, hp: 12 }] as HeroUnit[] } as CombatState;
  const after = { ...before, heroes: [{ ...before.heroes[0]!, hp: 5 }] };
  const staged = meteorImpactBeats(before, after, [1, 3, 2]);
  assert.deepEqual(staged.map(beat => beat.heroes.map(unit => [unit.uid, unit.hp])),
    [[[1, 5], [2, 4], [3, 12]], [[1, 5], [2, 4]], [[1, 5]]]);
  assert.equal(staged[2], after);
});
