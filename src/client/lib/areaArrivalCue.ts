import { areaTerrain } from '../../shared/game/areaMap.ts';
import type { AreaSite } from '../../shared/game/conquestAreas.ts';

/** Match the visible terrain, not the boss roster or the wording of a site name. */
export function areaArrivalCue(site: AreaSite) {
  switch (areaTerrain(site)) {
    case 'city':
    case 'citadel':
      return 'cityGateArrival';
    case 'woods':
      return 'forestArrival';
    default:
      return 'doorOpen';
  }
}
