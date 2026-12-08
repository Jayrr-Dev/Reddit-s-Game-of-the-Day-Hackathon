import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { gainCircleOf, physicalGainOf, VILLAIN_GAINS } from './gainCircle.ts';

const pop = (kind: string, extra: object = {}) => ({ kind, amount: 5, blocked: 0, ...extra }) as never;

void test('a heal draws the simple circle on your screen', () => {
  assert.deepEqual(gainCircleOf(pop('heal')), { complexity: 'small', seed: 7, healTier: 0, maxLayers: 2 });
});

void test('bigger heals open bigger seals, and a 0 heal opens none', () => {
  assert.equal(gainCircleOf(pop('heal', { amount: 10, typical: 10 }))?.healTier, 0);
  assert.deepEqual(gainCircleOf(pop('heal', { amount: 15, typical: 10 })), { complexity: 'small', seed: 7, healTier: 1 });
  assert.deepEqual(gainCircleOf(pop('heal', { amount: 30, typical: 10 })), { complexity: 'large', seed: 7, healTier: 2 });
  assert.equal(gainCircleOf(pop('heal', { amount: 0 })), undefined);
});

void test('Cleanse gets white streaks without a magic circle or floating value', () => {
  const cleanse = pop('cleanse', { isQuiet: true });
  assert.equal(physicalGainOf(cleanse), 'white');
  assert.equal(gainCircleOf(cleanse), undefined);
});

void test('physical gains get upward streaks, never a magic circle', () => {
  for (const kind of ['momentum', 'instinct', 'reflex', 'brace', 'reinforce', 'armor']) {
    assert.equal(physicalGainOf(pop(kind)), 'green');
    assert.equal(gainCircleOf(pop(kind)), undefined);
  }
  for (const kind of ['wrath', 'might', 'hone', 'sharpshooter', 'berserker']) {
    assert.equal(physicalGainOf(pop(kind)), 'red');
    assert.equal(gainCircleOf(pop(kind)), undefined);
  }
});

void test('each magical gain keeps its own circle', () => {
  const circles = VILLAIN_GAINS.filter(kind => !physicalGainOf(pop(kind))).map(kind => gainCircleOf(pop(kind)));
  assert.equal(circles.length, 3);
  for (const circle of circles) assert.equal(circle?.complexity, 'large');
  assert.equal(new Set(circles.map(circle => circle?.seed)).size, 3);
});

void test('hits, Guard, debuffs and quiet pops draw no circle', () => {
  for (const kind of ['hit', 'guard', 'hex', 'poison', 'miss']) assert.equal(gainCircleOf(pop(kind)), undefined);
  assert.equal(gainCircleOf(pop('heal', { isQuiet: true })), undefined);
});
