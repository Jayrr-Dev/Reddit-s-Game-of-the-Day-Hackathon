import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { AreaMapNode } from './areaMap.ts';
import { buildAreaRouteLayout, routeReachOnMap, type AreaRouteLayout, type RoutePosition } from './areaRouteLayout.ts';
import { hasAreaApproaches, LATEST_CONQUEST_VERSION, type AreaBattle, type AreaSite } from './conquestAreas.ts';
import { pointKey } from './nextStops.ts';
import { CAMPFIRE_ROOM } from './restSites.ts';
import { createRun, optionsFor, runReducer } from './run.ts';
import { VAULT_CACHE_ID } from './vaultCaches.ts';

// --- FIXTURES ---
const DAILY_KEYS = ['route-audit-a', 'route-audit-b', 'route-audit-c'];
const LAST_STOP = 45;
/** Deep enough to walk any encounter's lane, guard, Curio, Rest Site and spur. */
const MAX_STEPS = 6;

type AuditArea = { where: string; site: AreaSite; battles: readonly AreaBattle[]; seed: { dailyKey: string; stop: number; attempt: number; version?: number; rulesVersion?: number } };

/** Every area a Story run can enter, for a few daily seeds, as the run builds it. */
function storyAreas(): AuditArea[] {
  return DAILY_KEYS.flatMap(dailyKey => {
    const base = createRun(dailyKey, undefined, 0, 0, [], undefined, 1, undefined, false, LATEST_CONQUEST_VERSION, undefined, false, 0, [], true);
    return Array.from({ length: LAST_STOP }, (_, i) => i + 1).flatMap(stop => {
      const routeState = { ...base, stop, phase: { kind: 'route' as const, options: optionsFor(base, stop) } };
      return routeState.phase.options.flatMap((option, index) => {
        const approaches = option.site && hasAreaApproaches(option.site) ? [0, 1] as const : [undefined];
        return approaches.flatMap(approach => {
          const entered = runReducer(routeState, { type: 'chooseStop', option: index, localBranches: true, ...(approach !== undefined && { approach }) });
          if (!entered.area) return [];
          const { site, battles, branchRules } = entered.area;
          return [{ where: `${dailyKey} stop ${stop} ${site.name}`, site, battles,
            seed: { dailyKey, stop, attempt: 0, version: branchRules ?? LATEST_CONQUEST_VERSION, rulesVersion: LATEST_CONQUEST_VERSION } }];
        });
      });
    });
  });
}

/** The map exactly as LocalAreaMap builds it in an area camp. */
const layoutAt = (area: AuditArea, position: RoutePosition): AreaRouteLayout => buildAreaRouteLayout({
  site: area.site, battles: area.battles, branching: false, branchSeed: area.seed, mapShops: true,
  route: { battle: position.battle, visited: position.visited },
  clearedBranchRoom: position.clearedGuard?.room,
});

/**
 * Independent check of the rule: `target` is one step forward from `from` if a road leads there
 * directly, or through bare junctions and stops the player already passed.
 */
function oneStepForward(layout: AreaRouteLayout, from: AreaMapNode, target: string, passed: ReadonlySet<string>): boolean {
  const stops = new Set([...layout.routeNodes.map(pointKey), pointKey(layout.exit)]);
  const seen = new Set<string>();
  const walk = (at: string): boolean => layout.roads.some(road => {
    if (!road.from || !road.target || pointKey(road.from) !== at) return false;
    const to = pointKey(road.target);
    if (to === target) return true;
    if (seen.has(to) || (stops.has(to) && !passed.has(to))) return false;
    seen.add(to);
    return walk(to);
  });
  return walk(pointKey(from));
}

type Step = { position: RoutePosition; closedBefore: ReadonlySet<string> };

/** Enters one next stop, the way the player would: a guard is won first, then its Curio opens. */
function enter(node: AreaMapNode, position: RoutePosition): RoutePosition | undefined {
  if (node.room === undefined) return undefined;
  if (node.kind === 'skirmish') return { ...position, clearedGuard: node };
  const { clearedGuard: _won, ...rest } = position;
  return { ...rest, visited: [...position.visited, node.room] };
}

// --- AUDIT ---
void test('every laid-out area map: only stops one road forward of the player can be entered, and passed branches stay closed', () => {
  let maps = 0, checks = 0;
  for (const area of storyAreas()) {
    for (const [battle, fight] of area.battles.entries()) {
      if (fight.villageStage === 'approach' && battle > 0) continue;
      const queue: Step[] = [{ position: { battle, visited: [] }, closedBefore: new Set() }];
      if (!layoutAt(area, queue[0]!.position).roads.length) continue;
      maps++;
      for (const { position, closedBefore } of queue) {
        const layout = layoutAt(area, position);
        // Guards and their Curios are re-drawn as the run moves, so the player's stops are looked up on this map.
        const guard = position.clearedGuard && layout.routeNodes.find(node => node.id === position.clearedGuard!.id);
        const current = guard ?? [...position.visited].reverse().map(room => layout.routeNodes.find(node => node.battle === battle && node.room === room && node.kind !== 'skirmish')).find(Boolean)
          ?? layout.routeNodes.find(node => node.kind === 'battle' && node.battle === battle);
        const reach = routeReachOnMap(layout, layout.routeNodes, { ...position, clearedGuard: guard }, current);
        if (!reach) continue;
        const where = `${area.where} battle ${battle} at ${reach.at.id} after [${position.visited.join(',')}]`;
        const passed = new Set(layout.routeNodes.filter(node => node.battle < battle || node === guard || node.kind === 'battle' && node.battle === battle
          || (node.battle === battle && node.room !== undefined && position.visited.includes(node.room))).map(pointKey));
        const closedNow = new Set([...reach.closed].map(node => node.id));
        for (const [key] of reach.next) {
          checks++;
          assert.ok(oneStepForward(layout, reach.at, key, passed), `${where}: ${key} glows but is not one road forward`);
          const node = layout.routeNodes.find(candidate => pointKey(candidate) === key);
          assert.ok(!node || !closedBefore.has(node.id), `${where}: ${node?.id} reopened after it closed`);
        }
        if (position.visited.length + (position.clearedGuard ? 1 : 0) >= MAX_STEPS) continue;
        for (const node of layout.routeNodes) {
          if (!reach.next.has(pointKey(node)) || node.battle !== battle) continue;
          const after = enter(node, position);
          if (after) queue.push({ position: after, closedBefore: new Set([...closedBefore, ...closedNow]) });
        }
      }
    }
  }
  assert.ok(maps > 100, `audited ${maps} maps`);
  assert.ok(checks > 1000, `checked ${checks} next stops`);
});

// --- REGRESSION ---
void test('Village Green: after the Patrol, entering the main-path Curio closes the Rest Site (Sam, 2026-12-07)', () => {
  const village = storyAreas().find(area => area.battles.some(battle => battle.villageStage === 'patrol')
    && layoutAt(area, { battle: 1, visited: [] }).routeNodes.some(node => node.id === VAULT_CACHE_ID)
    && layoutAt(area, { battle: 1, visited: [] }).routeNodes.some(node => node.room === CAMPFIRE_ROOM));
  assert.ok(village, 'a Village Green with both a Rest Site and a main-path Curio');
  const cache = layoutAt(village, { battle: 1, visited: [] }).routeNodes.find(node => node.id === VAULT_CACHE_ID)!;
  const position = { battle: 1, visited: [cache.room!] };
  const layout = layoutAt(village, position);
  const reach = routeReachOnMap(layout, layout.routeNodes, position)!;
  const rest = layout.routeNodes.find(node => node.room === CAMPFIRE_ROOM)!;
  assert.equal(reach.at.id, VAULT_CACHE_ID);
  assert.equal(reach.next.has(pointKey(rest)), false, 'the Rest Site does not glow');
  assert.ok(reach.closed.has(rest), 'the Rest Site is closed');
  assert.ok(reach.next.has(pointKey(layout.exit)), 'Leave area is next');
});
