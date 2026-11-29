import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { gainCircleOf, VILLAIN_GAINS } from './gainCircle.ts';

const pop = (kind: string, extra: object = {}) => ({ kind, amount: 5, blocked: 0, ...extra }) as never;

test('a heal draws the dense (complex) circle on your screen', () => {
  assert.equal(gainCircleOf(pop('heal'))?.complexity, 'complex');
});

test('every buff you gain draws its own circle: same kind, same circle; two kinds, two circles', () => {
  const circles = VILLAIN_GAINS.map(kind => gainCircleOf(pop(kind)));
  for (const circle of circles) assert.equal(circle?.complexity, 'large');
  assert.equal(new Set(circles.map(circle => circle?.seed)).size, VILLAIN_GAINS.length);
  assert.deepEqual(gainCircleOf(pop('might')), gainCircleOf(pop('might')));
});

test('hits, Guard, debuffs and quiet pops draw no circle', () => {
  for (const kind of ['hit', 'guard', 'hex', 'poison', 'miss']) assert.equal(gainCircleOf(pop(kind)), undefined);
  assert.equal(gainCircleOf(pop('heal', { isQuiet: true })), undefined);
});
