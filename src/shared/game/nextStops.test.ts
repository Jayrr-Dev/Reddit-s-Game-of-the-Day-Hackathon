import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nextStops } from './nextStops.ts';

const p = (x: number, y: number) => ({ x, y });
const edge = (id: string, from: { x: number; y: number }, target: { x: number; y: number }) => ({ id, from, target });

void test('only the first unvisited stop on each road is next; visited stops are walked through', () => {
  const fight = p(50, 90), curio = p(30, 60), marker = p(50, 60), rest = p(50, 30), exit = p(50, 5);
  const edges = [edge('a', fight, curio), edge('b', fight, marker), edge('c', curio, rest), edge('d', marker, rest), edge('e', rest, exit)];
  const first = nextStops(edges, fight, [curio, marker, rest, exit]);
  assert.deepEqual([...first].sort(), [['30:60', ['a']], ['50:60', ['b']]]);
  const later = nextStops(edges, curio, [rest, exit]);
  assert.deepEqual([...later], [['50:30', ['c']]]);
});
