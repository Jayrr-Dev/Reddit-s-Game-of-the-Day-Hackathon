import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { gainCircleOf, physicalGainOf, VILLAIN_GAINS } from './gainCircle.ts';

const pop = (kind: string, extra: object = {}) => ({ kind, amount: 5, blocked: 0, ...extra }) as never;

test('a heal draws the dense (complex) circle on your screen', () => {
  assert.equal(gainCircleOf(pop('heal'))?.complexity, 'complex');
});

test('physical gains get upward streaks, never a magic circle', () => {
  for (const kind of ['momentum', 'instinct', 'reflex', 'brace', 'reinforce', 'armor']) {
    assert.equal(physicalGainOf(pop(kind)), 'green');
    assert.equal(gainCircleOf(pop(kind)), undefined);
  }
  for (const kind of ['wrath', 'might', 'hone', 'sharpshooter', 'berserker']) {
    assert.equal(physicalGainOf(pop(kind)), 'red');
    assert.equal(gainCircleOf(pop(kind)), undefined);
  }
});

test('each magical gain keeps its own circle', () => {
  const circles = VILLAIN_GAINS.filter(kind => !physicalGainOf(pop(kind))).map(kind => gainCircleOf(pop(kind)));
  assert.equal(circles.length, 3);
  for (const circle of circles) assert.equal(circle?.complexity, 'large');
  assert.equal(new Set(circles.map(circle => circle?.seed)).size, 3);
});

test('hits, Guard, debuffs and quiet pops draw no circle', () => {
  for (const kind of ['hit', 'guard', 'hex', 'poison', 'miss']) assert.equal(gainCircleOf(pop(kind)), undefined);
  assert.equal(gainCircleOf(pop('heal', { isQuiet: true })), undefined);
});
