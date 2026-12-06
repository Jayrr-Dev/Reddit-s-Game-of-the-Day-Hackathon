import { areaTerrain } from './areaMap.ts';
import { hasAreaApproaches, OUTDOOR_ROUTE_CONQUEST_VERSION, type AreaBattle, type AreaSite } from './conquestAreas.ts';
import { isSharedServiceRoom } from './mapShops.ts';
import { VAULT_CACHE_ROOM } from './vaultCaches.ts';

/** New ordinary outdoor encounters share a single side-route slot per battle. */
export function oneWayOutdoorRoutes(site: AreaSite, version?: number): boolean {
  if ((version ?? 0) < OUTDOOR_ROUTE_CONQUEST_VERSION || site.kind !== 'field' || site.cityBoss || hasAreaApproaches(site)) return false;
  const terrain = areaTerrain(site);
  return terrain === 'road' || terrain === 'woods' || terrain === 'peak' || terrain === 'bridge';
}

/** A side choice commits the route; the shared cache is forward of every choice. */
export function outdoorSideRouteClosed(room: number, visited: readonly number[]): boolean {
  return room !== VAULT_CACHE_ROOM && !visited.includes(room) && visited.length > 0;
}

// --- FORWARD OUTDOOR LAYOUT ---
/** Sites drawn with outdoorRouteLayout: lanes rejoin, then the Rest Site, main-path Curio and service spur lead to the exit. */
export function usesForwardOutdoorLayout(site: AreaSite): boolean {
  const terrain = areaTerrain(site);
  if (site.secretBoss === 'greed') return false;
  const ordinaryChamber = !site.cityBoss && !site.secretBoss && terrain !== 'village' && (site.kind === 'depths' || site.kind === 'city');
  return terrain === 'bridge' || ordinaryChamber || ((terrain === 'road' || terrain === 'woods' || terrain === 'peak') && site.kind === 'field');
}

/** Forward Village Green maps: the Curio and the service spur both branch off the Village Patrol toward the exit. */
export function serviceSpurPassesCache(site: AreaSite, battles: readonly AreaBattle[]): boolean {
  return usesForwardOutdoorLayout(site) || (areaTerrain(site) === 'village' && battles.some(battle => battle.villageStage === 'patrol'));
}

/** The Shop/Inn/Blacksmith spur leaves the corridor beside or after the main-path Curio, so visiting it passes the Curio for good. */
export function mainCacheBehindService(room: number, visited: readonly number[]): boolean {
  return room === VAULT_CACHE_ROOM && visited.some(isSharedServiceRoom);
}
