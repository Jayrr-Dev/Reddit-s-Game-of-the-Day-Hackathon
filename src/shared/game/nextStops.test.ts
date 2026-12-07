import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nextStops } from './nextStops.ts';

const p = (x: number, y: number) => ({ x, y });
const edge = (id: string, from: { x: number; y: number }, target: { x: number; y: number }) => ({ id, from, target });

void test('only the first unvisited stop on each road is next; visited stops are walked through', () => {
  const fight = p(50, 90), curio = p(30, 60), marker = p(50, 60), rest = p(50, 30), exit = p(50, 5);
  const edges = [edge('a', fight, curio), edge('b', fight, marker), edge('c', curio, rest), edge('d', marker, rest), edge('e', rest, exit)];
  const first = nextStops(edges, fight, [curio, marker, rest, exit]);
  assert.deepEqual([...first.next].sort(), [['30:60', ['a']], ['50:60', ['b']]]);
  const later = nextStops(edges, curio, [rest, exit]);
  assert.deepEqual([...later.next], [['50:30', ['c']]]);
});

void test('a stop that a next stop also leads to waits behind it', () => {
  const fight = p(50, 90), shrine = p(40, 60), cache = p(50, 30);
  const edges = [edge('to-shrine', fight, shrine), edge('to-cache', fight, cache), edge('shrine-cache', shrine, cache)];
  const atFight = nextStops(edges, fight, [shrine, cache]);
  assert.deepEqual([...atFight.next], [['40:60', ['to-shrine']]]);
  assert.ok(atFight.ahead.has('50:30'), 'the cache is still ahead');
  assert.deepEqual([...nextStops(edges, shrine, [cache]).next], [['50:30', ['shrine-cache']]]);
});

void test('roads are walked from the current stop only: a sibling branch behind the player is not ahead', () => {
  // Patrol forks to a Rest Site and a Curio; both lead out. Standing at the Curio, the Rest Site is behind.
  const patrol = p(50, 16), rest = p(33, 12), curio = p(67, 12), exit = p(50, 6);
  const edges = [edge('rest', patrol, rest), edge('rest-exit', rest, exit), edge('curio', patrol, curio), edge('curio-exit', curio, exit)];
  const atCurio = nextStops(edges, curio, [rest, exit]);
  assert.deepEqual([...atCurio.next], [['50:6', ['curio-exit']]]);
  assert.equal(atCurio.ahead.has('33:12'), false);
});
