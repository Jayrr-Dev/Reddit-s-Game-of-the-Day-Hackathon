import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { AreaMapNode } from './areaMap.ts';
import { outdoorRouteLayout } from './outdoorRouteLayout.ts';
import { CAMPFIRE_ROOM } from './restSites.ts';
import { routeSoFar } from './routeSoFar.ts';

// --- FIXTURES ---
/**
 * Two fights. The first has two side lanes and a Rest Site whose straight
 * middle road is guarded by an optional Siege; the second has a lane guarded
 * by a Skirmish before its Curio.
 */
const NODES: AreaMapNode[] = [
  { id: 'battle-0', label: 'Fight', kind: 'battle', battle: 0, x: 50, y: 82 },
  { id: 'room-0-0', label: 'Curio', kind: 'curio', battle: 0, room: 0, x: 0, y: 0 },
  { id: 'room-0-1', label: 'Curio', kind: 'curio', battle: 0, room: 1, x: 0, y: 0 },
  { id: 'rest-0', label: 'Rest Site', kind: 'curio', battle: 0, room: CAMPFIRE_ROOM, x: 0, y: 0 },
  { id: 'siege-0', label: 'Siege', kind: 'skirmish', battle: 0, room: CAMPFIRE_ROOM, x: 0, y: 0 },
  { id: 'battle-1', label: 'Fight', kind: 'battle', battle: 1, x: 50, y: 40 },
  { id: 'room-1-0', label: 'Curio', kind: 'curio', battle: 1, room: 0, x: 0, y: 0 },
  { id: 'room-1-1', label: 'Curio', kind: 'curio', battle: 1, room: 1, x: 0, y: 0 },
  { id: 'guard-1-0', label: 'Skirmish', kind: 'skirmish', battle: 1, room: 0, x: 0, y: 0 },
];

// --- TESTS ---
void test('the walked route never runs through an optional stop the player skipped', () => {
  const { nodes, edges } = outdoorRouteLayout(NODES, false);
  const at = (id: string) => nodes.find(node => node.id === id)!;
  // The player took the left lane past the first fight, then cleared the
  // second fight's guarded lane: its guard is recorded after the Curio.
  const stops = [at('battle-0'), at('room-0-0'), at('battle-1'), at('room-1-0'), at('guard-1-0')];
  const traced = routeSoFar(edges, { x: 50, y: 93 }, stops);
  assert.ok(!traced.has('direct-0'), 'the skipped Siege road stays unlit');
  assert.ok(!traced.has('choose-room-0-1'), 'the other lane stays unlit');
  assert.ok(traced.has('choose-room-1-0') && traced.has('reward-room-1-0'), 'the guarded lane is lit');
});
