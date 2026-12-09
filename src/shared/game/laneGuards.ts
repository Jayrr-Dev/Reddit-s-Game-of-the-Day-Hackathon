// --- EVEN LANE GUARDS ---
// Sam (2026-12-06): every lane of a one-way outdoor map needs a stop on every row.
// Before this, only one seeded fork lane had a guard Skirmish, so the second row held a
// single node. Now every side lane gets its own guard, and the map and the run reducer
// both ask this module, so what the map shows is exactly what the reducer starts.
import type { AreaBranchSeed } from './areaBranches.ts';
import { areaVisitCount, type AreaMapNode } from './areaMap.ts';
import { cityStreetGuard, isStreetCity } from './bossCity.ts';
import { sideFight, sideFightLabel } from './battleTrials.ts';
import { areaRoomEvent, buildBranchSkirmish, DIRECT_LANE_CONQUEST_VERSION, EVEN_LANES_CONQUEST_VERSION, type AreaBattle, type AreaSite } from './conquestAreas.ts';
import { stopSeed } from './kingdom.ts';
import { isSharedServiceRoom } from './mapShops.ts';
import { oneWayOutdoorRoutes } from './outdoorRoutes.ts';
import { CAMPFIRE_ROOM } from './restSites.ts';
import { CENTER_OUTDOOR_CURIO } from './roadsideCurios.ts';
import { VAULT_CACHE_ID, VAULT_CACHE_ROOM } from './vaultCaches.ts';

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

// --- DIRECT LANE ---
/** What a battle's map holds, for working out its straight middle lane. */
export type CorridorStops = { hasCenterCurio: boolean; hasCampfire: boolean; hasCache: boolean };

/**
 * The straight middle path runs from the encounter to the first shared stop (Rest Site, else the shared Curio).
 * It only exists as its own lane when no center Curio sits on it, so that shared stop is its guarded "lane stop".
 */
export function directLaneTarget({ hasCenterCurio, hasCampfire, hasCache }: CorridorStops): number | undefined {
  if (hasCenterCurio) return undefined;
  return hasCampfire ? CAMPFIRE_ROOM : hasCache ? VAULT_CACHE_ROOM : undefined;
}

/** The guard on the middle lane only stands while no side lane has been taken this encounter. */
function guardsDirectLane(room: number, seed: AreaBranchSeed, route: LaneRoute): boolean {
  const version = seed.rulesVersion ?? seed.version ?? 0;
  const sideLaneTaken = route.visited.some(visited => !isSharedCorridorRoom(visited));
  return version >= DIRECT_LANE_CONQUEST_VERSION && room === directLaneTarget(route.corridor) && !sideLaneTaken;
}

/** Where the player is on this encounter's lanes: rooms visited and the shared stops on the map. */
export type LaneRoute = { visited: readonly number[]; corridor: CorridorStops };

/** The fight guarding a lane's stop (a Skirmish, or from v87 sometimes a Challenge, Gauntlet or Siege), or undefined when it is open. Seeded fork guards come first; callers check them. */
export function laneGuard(site: AreaSite, battles: readonly AreaBattle[], battleIndex: number, room: number, seed: AreaBranchSeed, route?: LaneRoute): AreaBattle | undefined {
  const battle = battles[battleIndex];
  if (!battle) return undefined;
  // BOSS CITIES (v121): each street fight guards one of its two Curios with a city side fight.
  if (isStreetCity(battles)) return cityStreetGuard(site, battles, battleIndex, room, seed);
  // Entered areas freeze their fork rules (branchRules) at an older version, so gate on the run's own version.
  const evenLanes = isEvenLaneRun(seed) && oneWayOutdoorRoutes(site, seed.version);
  if (!evenLanes || isSpecialDoor(site, battle, battleIndex, room, seed)) return undefined;
  if (isSharedCorridorRoom(room) && !(route && guardsDirectLane(room, seed, route))) return undefined;
  const rng = stopSeed(seed.dailyKey, 'lane-guard-v1:' + seed.attempt + ':' + site.name + ':' + battleIndex + ':' + room, seed.stop);
  // BATTLE TRIALS: a separate seeded roll, so lanes that stay Skirmishes keep the exact v85 fight.
  return sideFight(seed.stop, seed.rulesVersion ?? seed.version ?? 0, rng, () => buildBranchSkirmish(rng, seed.stop, room, true, false), false, seed.shortTrials);
}

// --- MAP NODES ---
/** The shared stops one encounter shows on the map. */
function corridorOnMap(nodes: readonly AreaMapNode[], battle: number): CorridorStops {
  const here = nodes.filter(node => node.battle === battle);
  return { hasCenterCurio: here.some(node => node.room === CENTER_OUTDOOR_CURIO),
    hasCampfire: here.some(node => node.room === CAMPFIRE_ROOM), hasCache: here.some(node => node.id === VAULT_CACHE_ID) };
}

/** Adds a Skirmish marker in front of every guarded lane stop that does not already show one. */
export function withLaneGuards(nodes: readonly AreaMapNode[], site: AreaSite, battles: readonly AreaBattle[], seed: AreaBranchSeed | undefined,
  visitedIn: (battle: number) => readonly number[] = () => []): AreaMapNode[] {
  if (!seed || !isEvenLaneRun(seed)) return [...nodes];
  const shown = (node: AreaMapNode) => nodes.some(other => other.kind === 'skirmish' && other.battle === node.battle && other.room === node.room);
  return nodes.flatMap((node): AreaMapNode[] => {
    if ((node.kind !== 'curio' && node.kind !== 'building') || node.room === undefined || shown(node)) return [node];
    const skirmish = laneGuard(site, battles, node.battle, node.room, seed, { visited: visitedIn(node.battle), corridor: corridorOnMap(nodes, node.battle) });
    if (!skirmish) return [node];
    const label = sideFightLabel(skirmish);
    return [{ ...node, skirmish }, { id: 'skirmish-' + node.battle + '-' + node.room, kind: 'skirmish', label,
      battle: node.battle, room: node.room, x: node.x, y: node.y, skirmish,
      ...(node.fork !== undefined && { fork: node.fork }), ...(node.destination && { destination: node.destination }) }];
  });
}
