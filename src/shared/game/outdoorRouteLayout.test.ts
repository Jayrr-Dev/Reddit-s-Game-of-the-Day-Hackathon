import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { AreaMapNode } from './areaMap.ts';
import { CENTER_OUTDOOR_CURIO, OUTDOOR_AREA_EXIT } from './roadsideCurios.ts';
import { VAULT_CACHE_ID, VAULT_CACHE_ROOM } from './vaultCaches.ts';
import { outdoorRouteLayout } from './outdoorRouteLayout.ts';
import { routeSoFar } from './routeSoFar.ts';

const battle: AreaMapNode = { id: 'battle', label: 'Encounter', kind: 'battle', battle: 0, x: 50, y: 70 };
const curio = (id: string, room: number, x: number): AreaMapNode =>
  ({ id, label: 'Curio', kind: 'curio', battle: 0, room, x, y: 22 });

void test('a centered bridge curio does not push both skirmishes onto the same bank', () => {
  const left = curio('left', 1, 62);
  const right = curio('right', 2, 86);
  const guard = (node: AreaMapNode): AreaMapNode => ({ ...node, id: 'guard-' + node.id, kind: 'skirmish' });
  const { nodes, edges } = outdoorRouteLayout([battle, curio('center', CENTER_OUTDOOR_CURIO, 50), left, right, guard(left), guard(right)], true);
  const leftGuard = nodes.find(node => node.id === 'guard-left')!;
  const rightGuard = nodes.find(node => node.id === 'guard-right')!;
  assert.ok(leftGuard.x < 50 && rightGuard.x > 50);
  assert.equal(edges.find(edge => edge.id === 'choose-left')?.target, leftGuard);
  assert.equal(edges.find(edge => edge.id === 'choose-right')?.target, rightGuard);
});

void test('the bridge route is blue from the entrance up to the cleared guard, not after it', () => {
  const left = curio('left', 1, 20);
  const right = curio('right', 2, 86);
  const guard: AreaMapNode = { ...right, id: 'guard-right', kind: 'skirmish' };
  const { nodes, edges } = outdoorRouteLayout([battle, left, right, guard], true);
  const current = nodes.find(node => node.id === guard.id)!;
  const destination = nodes.find(node => node.id === right.id)!;
  const start = { x: 50, y: 93 };
  assert.deepEqual([...routeSoFar(edges, start, [battle, current])], ['arrival', 'crossing-0', 'choose-right']);
  assert.deepEqual([...routeSoFar(edges, start, [battle, destination])], ['arrival', 'crossing-0', 'choose-right', 'reward-right']);
});

void test('a previously chosen lane stays highlighted after rejoining the next encounter', () => {
  const choice = curio('right', 2, 86);
  const second = { ...battle, id: 'next-battle', battle: 1, y: 30 };
  const { nodes, edges } = outdoorRouteLayout([battle, choice, second], false);
  const travelled = routeSoFar(edges, { x: 50, y: 93 }, [battle, nodes.find(node => node.id === choice.id)!, second]);
  assert.deepEqual([...travelled], ['arrival', 'choose-right', 'rejoin-right']);
});

void test('moving a card cache off center keeps the route connected to the exit', () => {
  const base = [battle, curio(VAULT_CACHE_ID, VAULT_CACHE_ROOM, 50)];
  const normal = outdoorRouteLayout(base, false);
  const offset = outdoorRouteLayout(base, false, { cacheX: 41 });
  const cache = offset.nodes.find(node => node.id === VAULT_CACHE_ID)!;
  assert.equal(normal.nodes.find(node => node.id === VAULT_CACHE_ID)?.x, 50);
  assert.equal(cache.x, 41);
  assert.equal(offset.edges.find(edge => edge.id === 'direct-0')?.target, cache);
  assert.equal(offset.edges.find(edge => edge.id === 'onward-0')?.target, OUTDOOR_AREA_EXIT);
});
