// --- EVEN LANE GUARDS ---
// Sam (2026-12-06): every lane of a one-way outdoor map needs a stop on every row.
// Before this, only one seeded fork lane had a guard Skirmish, so the second row held a
// single node. Now every side lane gets its own guard, and the map and the run reducer
// both ask this module, so what the map shows is exactly what the reducer starts.
import type { AreaBranchSeed } from './areaBranches.ts';
import { areaVisitCount, type AreaMapNode } from './areaMap.ts';
import { sideFight, sideFightLabel } from './battleTrials.ts';
import { areaRoomEvent, buildBranchSkirmish, EVEN_LANES_CONQUEST_VERSION, type AreaBattle, type AreaSite } from './conquestAreas.ts';
import { stopSeed } from './kingdom.ts';
import { isSharedServiceRoom } from './mapShops.ts';
import { oneWayOutdoorRoutes } from './outdoorRoutes.ts';
import { CAMPFIRE_ROOM } from './restSites.ts';
import { VAULT_CACHE_ROOM } from './vaultCaches.ts';

// --- LANE RULES ---
/** True for runs issued at v85 or later, whatever fork rules their areas froze. */
function isEvenLaneRun(seed: AreaBranchSeed): boolean {
  return ((seed.rulesVersion ?? seed.version) ?? 0) >= EVEN_LANES_CONQUEST_VERSION;
}

/** Shared corridor stops (cache, campfire, shared services) sit on every route, so they are never lanes. */
function isSharedCorridorRoom(room: number): boolean {
  return room === VAULT_CACHE_ROOM || room === CAMPFIRE_ROOM || isSharedServiceRoom(room);
}

/** Hidden rooms and Greed's door keep their own entrance rules instead of a guard fight. */
function isSpecialDoor(site: AreaSite, battle: AreaBattle, battleIndex: number, room: number, seed: AreaBranchSeed): boolean {
  const count = areaVisitCount(site, battle);
  if (room >= count) return false;
  const event = areaRoomEvent(seed.dailyKey, seed.stop, site, battleIndex, { ...battle, rooms: count }, room, true, false, seed.rulesVersion ?? seed.version);
  return !!event.secret || !!event.greed;
}

/** The fight guarding a lane's stop (a Skirmish, or from v87 sometimes a Challenge, Gauntlet or Siege), or undefined when it is open. Seeded fork guards come first; callers check them. */
export function laneGuard(site: AreaSite, battles: readonly AreaBattle[], battleIndex: number, room: number, seed: AreaBranchSeed): AreaBattle | undefined {
  const battle = battles[battleIndex];
  if (!battle) return undefined;
  // Entered areas freeze their fork rules (branchRules) at an older version, so gate on the run's own version.
  const evenLanes = isEvenLaneRun(seed) && oneWayOutdoorRoutes(site, seed.version);
  if (!evenLanes || isSharedCorridorRoom(room) || isSpecialDoor(site, battle, battleIndex, room, seed)) return undefined;
  const rng = stopSeed(seed.dailyKey, 'lane-guard-v1:' + seed.attempt + ':' + site.name + ':' + battleIndex + ':' + room, seed.stop);
  // BATTLE TRIALS: a separate seeded roll, so lanes that stay Skirmishes keep the exact v85 fight.
  return sideFight(seed.stop, seed.rulesVersion ?? seed.version ?? 0, rng, () => buildBranchSkirmish(rng, seed.stop, room, true, false));
}

// --- MAP NODES ---
/** Adds a Skirmish marker in front of every guarded lane stop that does not already show one. */
export function withLaneGuards(nodes: readonly AreaMapNode[], site: AreaSite, battles: readonly AreaBattle[], seed: AreaBranchSeed | undefined): AreaMapNode[] {
  if (!seed || !isEvenLaneRun(seed)) return [...nodes];
  const shown = (node: AreaMapNode) => nodes.some(other => other.kind === 'skirmish' && other.battle === node.battle && other.room === node.room);
  return nodes.flatMap((node): AreaMapNode[] => {
    if ((node.kind !== 'curio' && node.kind !== 'building') || node.room === undefined || shown(node)) return [node];
    const skirmish = laneGuard(site, battles, node.battle, node.room, seed);
    if (!skirmish) return [node];
    const label = sideFightLabel(skirmish);
    return [{ ...node, skirmish }, { id: 'skirmish-' + node.battle + '-' + node.room, kind: 'skirmish', label,
      battle: node.battle, room: node.room, x: node.x, y: node.y, skirmish,
      ...(node.fork !== undefined && { fork: node.fork }), ...(node.destination && { destination: node.destination }) }];
  });
}
