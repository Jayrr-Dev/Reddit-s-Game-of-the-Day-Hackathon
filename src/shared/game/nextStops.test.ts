import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nextStops } from './nextStops.ts';

const p = (x: number, y: number) => ({ x, y });
const edge = (id: string, from: { x: number; y: number }, target: { x: number; y: number }) => ({ id, from, target });

void test('only the first unvisited stop on each road is next; visited stops are walked through', () => {
  const fight = p(50, 90), curio = p(30, 60), marker = p(50, 60), rest = p(50, 30), exit = p(50, 5);
  const edges = [edge('a', fight, curio), edge('b', fight, marker), edge('c', curio, rest), edge('d', marker, rest), edge('e', rest, exit)];
  const first = nextStops(edges, [fight], [curio, marker, rest, exit]);
  assert.deepEqual([...first].sort(), [['30:60', ['a']], ['50:60', ['b']]]);
  const later = nextStops(edges, [curio], [rest, exit]);
  assert.deepEqual([...later], [['50:30', ['c']]]);
});

void test('a stop that an open stop also leads to waits behind it', () => {
  const fight = p(50, 90), shrine = p(40, 60), cache = p(50, 30);
  const edges = [edge('to-shrine', fight, shrine), edge('to-cache', fight, cache), edge('shrine-cache', shrine, cache)];
  assert.deepEqual([...nextStops(edges, [fight], [shrine, cache])], [['40:60', ['to-shrine']]]);
  assert.deepEqual([...nextStops(edges, [fight, shrine], [cache])], [['50:30', ['to-cache']]]);
  // A closed stop no longer holds the cache back.
  assert.deepEqual(nextStops(edges, [fight], [shrine, cache], [cache]).get('50:30'), ['to-cache']);
});
