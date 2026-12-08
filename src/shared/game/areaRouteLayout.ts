// --- AREA ROUTE LAYOUT ---
// Builds the stops and roads of a local area map from the run's rules, without any React.
// LocalAreaMap draws this; tests walk it, so the map you see and the map the tests check are the same one.
import { areaMapNodes, areaTerrain, placeStreetGuards, type AreaMapNode, type AreaTerrain } from './areaMap.ts';
import { bossCityLayout, isStreetCity } from './bossCity.ts';
import { BOSS_CITY_EXIT, BOSS_CITY_ROWS } from '../constants/bossCity.ts';
import { branchMapNodes, type AreaBranchSeed } from './areaBranches.ts';
import { bridgeMapNodes } from './bridgeMapGeometry.ts';
import type { AreaBattle, AreaSite } from './conquestAreas.ts';
import { withLaneGuards } from './laneGuards.ts';
import { bonusShop, regionalService, REGIONAL_INN_ROOM } from './mapShops.ts';
import { MAP_VISITS_CONQUEST_VERSION } from './mapVisits.ts';
import { outdoorRouteLayout, type OutdoorLayout } from './outdoorRouteLayout.ts';
import { usesForwardOutdoorLayout } from './outdoorRoutes.ts';
import { CAMPFIRE_ROOM, sharedRestBattle } from './restSites.ts';
import { roadsideCurios } from './roadsideCurios.ts';
import { mainRouteVaultCache } from './vaultCaches.ts';
import { villageRouteLayout } from './villageRouteMap.ts';
import { VILLAGE_ROUTE_ENTRY, VILLAGE_ROUTE_EXIT } from './villageRouteMap.ts';
import { OUTDOOR_AREA_EXIT } from './roadsideCurios.ts';
import { nextStops, pointKey, type RouteLink, type RouteReach } from './nextStops.ts';

// --- TYPES ---
/** Where the player is on the area: the encounter, the rooms entered there, and rooms entered at earlier encounters. */
export type AreaRouteProgress = { battle: number; visited: readonly number[]; travelledRooms?: Readonly<Record<number, readonly number[]>> | undefined };

export type AreaRouteInput = {
  site: AreaSite; battles: readonly AreaBattle[];
  /** Draw the approach routes (city entries) as separate stops. */
  branching: boolean;
  branchSeed?: AreaBranchSeed | undefined;
  mapShops?: boolean | undefined; bonusShopRegion?: number | undefined;
  restRoom?: number | undefined;
  route?: AreaRouteProgress | undefined;
  /** A lane guard just won whose Curio is not entered yet. */
  clearedBranchRoom?: number | undefined;
};

export type AreaRouteLayout = {
  terrain: AreaTerrain;
  /** Village Green with a Village Patrol: drawn as the forward village graph. */
  forwardVillage: boolean;
  crossing: boolean;
  gildedVault: boolean;
  mainCache: AreaMapNode | undefined;
  /** Every stop before map-specific placement. */
  generated: AreaMapNode[];
  /** Stops before free-placed maps space them apart (laid-out routes are final). */
  positions: AreaMapNode[];
  graph: ReturnType<typeof villageRouteLayout> | undefined;
  outdoorLayout: OutdoorLayout | undefined;
  /** The final stops of a laid-out route map (empty on free-placed maps). */
  routeNodes: AreaMapNode[];
  /** Every road on a laid-out route map, as one-way links (empty on free-placed maps). */
  roads: RouteLink[];
  /** Where the player walks in and out of a laid-out route map. */
  entry: { x: number; y: number }; exit: { x: number; y: number };
};

// --- BUILDER ---
/** All stops of a local area map and, for forward village/outdoor maps, the roads between them. */
export function buildAreaRouteLayout({ site, battles, branching, branchSeed, mapShops, bonusShopRegion, restRoom, route, clearedBranchRoom }: AreaRouteInput): AreaRouteLayout {
  const terrain = areaTerrain(site);
  // v96 city entry routes are named after their trial; the seed matches the one the fight is built from.
  const approachSeed = branchSeed && { dailyKey: branchSeed.dailyKey, stop: branchSeed.stop, version: branchSeed.rulesVersion ?? branchSeed.version ?? 0 };
  const originals = areaMapNodes(site, battles, branching, approachSeed);
  const classified = (branchSeed?.version ?? 0) >= MAP_VISITS_CONQUEST_VERSION;
  const forwardVillage = terrain === 'village' && battles.some(battle => battle.villageStage === 'patrol');
  const mainCache = branchSeed && mainRouteVaultCache(site, battles, branchSeed.stop, branchSeed.version);
  const branches = branchSeed ? branchMapNodes(originals, site, battles, branchSeed) : originals;
  const restBattle = classified ? sharedRestBattle(site, battles) : undefined;
  const serviceSeed = branchSeed && { ...branchSeed, authoredVillage: true };
  const service = mapShops && serviceSeed ? regionalService(site, battles, serviceSeed) : undefined;
  const showSharedRest = restBattle !== undefined && restRoom !== 0 &&
    !(service?.room === REGIONAL_INN_ROOM && service.battle === restBattle) &&
    (terrain !== 'village' || route?.battle === restBattle);
  const extraShop = mapShops && serviceSeed ? bonusShop(site, battles, serviceSeed, bonusShopRegion) : undefined;
  // Rooms taken per encounter, counting a just-won guard, so the middle lane's guard leaves once a side lane is chosen.
  const laneVisits = (battle: number): readonly number[] => !route ? [] : battle !== route.battle ? route.travelledRooms?.[battle] ?? []
    : clearedBranchRoom !== undefined ? [...route.visited, clearedBranchRoom] : route.visited;
  // Every lane gets its guard Skirmish from v85, so each map row has a stop on every lane.
  const generated = withLaneGuards([...branches.map(node => mainCache && node.fork !== undefined && node.destination?.reward && node.kind === 'curio'
    ? { ...node, label:'Side cache' } : node), ...roadsideCurios(site, battles, branchSeed?.version), ...(mainCache ? [mainCache] : []), ...(service ? [service] : []),
    ...(showSharedRest ? [{
      id: 'trail-campfire', label: 'Rest Site', battle: restBattle, kind: 'curio' as const, room: CAMPFIRE_ROOM, x: 50, y: 29,
    }] : [])].map(node => node.kind === 'curio' && extraShop?.battle === node.battle && extraShop.room === node.room
      ? { ...node, label: 'Shop' } : node.kind === 'curio' && (node.fork !== undefined || node.id.startsWith('roadside-'))
      ? { ...node, label: 'Curio' } : node), site, battles, branchSeed, laneVisits);
  const graph = forwardVillage ? villageRouteLayout(generated) : undefined;
  const crossing = terrain === 'bridge';
  const gildedVault = site.secretBoss === 'greed';
  // BOSS CITY (v121): the tall city map lays out its own stops; guard fights stand on their street's fight row.
  const streetCity = isStreetCity(battles);
  const cityRows = streetCity ? bossCityLayout(battles).rows : BOSS_CITY_ROWS;
  const positions = streetCity ? placeStreetGuards(generated, cityRows.curioRise) : crossing ? bridgeMapNodes(generated)
    : terrain === 'village' ? generated.map(node => node.kind === 'skirmish' ? { ...node, y: 27 }
      : node.kind === 'battle' && node.battle === 1 ? { ...node, x: 62, y: 16 } : node)
    : gildedVault ? generated.map(node => node.kind === 'battle' ? {...node, x:50, y:node.battle === 0 ? 77 : 44 } : node) : generated;
  const outdoorLayout = usesForwardOutdoorLayout(site)
    ? outdoorRouteLayout(positions, crossing, site.map === 'Old Aqueduct' || site.name === 'Old Aqueduct' ? { cacheX: 41 } : {}) : undefined;
  // One road list for both laid-out map kinds, so reachability is decided by a single rule.
  const roads: RouteLink[] = graph ? graph.edges.map(edge => ({ id: edge.id, from: edge.from, target: edge.to }))
    : outdoorLayout ? outdoorLayout.edges.flatMap(edge => edge.from && edge.target ? [{ id: edge.id, from: edge.from, target: edge.target }] : []) : [];
  return {
    terrain, forwardVillage, crossing, gildedVault, mainCache, generated, positions, graph, outdoorLayout, roads,
    routeNodes: graph?.nodes ?? outdoorLayout?.nodes ?? [],
    entry: graph ? VILLAGE_ROUTE_ENTRY : { x: 50, y: streetCity ? cityRows.entry : 93 },
    exit: graph ? VILLAGE_ROUTE_EXIT : streetCity ? { x: BOSS_CITY_EXIT.x, y: cityRows.exit } : OUTDOOR_AREA_EXIT,
  };
}

// --- ROUTE REACH ---
/** Where the player stands: the current encounter, rooms entered there (in order), and a just-won lane guard. */
export type RoutePosition = { battle: number; visited: readonly number[]; clearedGuard?: AreaMapNode | undefined };
export type RouteAccess = RouteReach & {
  /** The stop the player is standing at. */
  at: AreaMapNode;
  /** Unvisited stops of this encounter that no road leads forward to any more. */
  closed: ReadonlySet<AreaMapNode>;
};

/** True once the player has been at (or past) this stop. */
function walkedThrough(node: AreaMapNode, { battle, visited, clearedGuard }: RoutePosition): boolean {
  if (node.battle < battle || node === clearedGuard) return true;
  if (node.battle > battle) return false;
  if (node.kind === 'battle') return true;
  return node.room !== undefined && visited.includes(node.room);
}

/**
 * Applies the one reachability rule to a laid-out route map: from the stop the player stands at, only stops
 * forward along the roads are enterable or still ahead; every other unvisited stop of the encounter is closed.
 * `current` is the stop the map marks as the player's; a stop off the roads (a quest stop) falls back to the last road stop.
 */
export function routeReachOnMap(layout: Pick<AreaRouteLayout, 'roads' | 'exit'>, nodes: readonly AreaMapNode[], position: RoutePosition, current?: AreaMapNode): RouteAccess | undefined {
  const onRoad = new Set(layout.roads.flatMap(road => [road.from, road.target]).flatMap(point => point ? [pointKey(point)] : []));
  const isOnRoad = (node: AreaMapNode) => onRoad.has(pointKey(node));
  const here = nodes.filter(node => node.battle === position.battle && isOnRoad(node));
  const visitedStops = position.visited.flatMap(room => here.filter(node => node.room === room && node.kind !== 'skirmish'));
  const fight = here.find(node => node.kind === 'battle');
  const at = current && isOnRoad(current) ? current : [fight, ...visitedStops, position.clearedGuard].filter(node => node && isOnRoad(node)).at(-1);
  if (!at) return undefined;
  const unvisited = nodes.filter(node => isOnRoad(node) && node !== at && !walkedThrough(node, position));
  const reach = nextStops(layout.roads, at, [...unvisited, layout.exit]);
  const closed = new Set(here.filter(node => node.room !== undefined && node !== at && !walkedThrough(node, position) && !reach.ahead.has(pointKey(node))));
  return { ...reach, at, closed };
}
