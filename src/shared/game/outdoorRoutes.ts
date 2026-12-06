import { areaTerrain } from './areaMap.ts';
import { hasAreaApproaches, OUTDOOR_ROUTE_CONQUEST_VERSION, type AreaSite } from './conquestAreas.ts';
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
