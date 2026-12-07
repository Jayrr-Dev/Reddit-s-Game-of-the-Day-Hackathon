import { areaBranches, type AreaBranchSeed } from './areaBranches.ts';
import { areaTerrain, areaVisitCount, type AreaMapNode } from './areaMap.ts';
import { ROAMING_SLOTH_CONQUEST_VERSION, STORY_POLISH_CONQUEST_VERSION, areaRoomEvent, type AreaBattle, type AreaSite } from './conquestAreas.ts';
import { regionIndexOf, stopSeed } from './kingdom.ts';
import { MAP_VISITS_CONQUEST_VERSION } from './mapVisits.ts';
import { roadsideCurios } from './roadsideCurios.ts';
import { STOPS_PER_REGION } from './rules.ts';
import { nextInt, pickOne, type RngState } from './rng.ts';

export const GUARANTEED_SHOP_ROOM = 45;
export const BONUS_SHOP_CHANCE = 25;

export const REGIONAL_INN_ROOM = 46;
export const REGIONAL_SMITH_ROOM = 47;

type MapShopSeed = AreaBranchSeed & { authoredVillage?: boolean };

/** The authored Village Green route does not add a regional shop spur. */
function villagePatrolOwnsFirstStop(battles: readonly AreaBattle[], stop: number) {
  return (stop - 1) % STOPS_PER_REGION === 0 && battles.some(battle => battle.villageStage === 'patrol');
}

export function isSharedServiceRoom(room: number) {
  return room === GUARANTEED_SHOP_ROOM || room === REGIONAL_INN_ROOM || room === REGIONAL_SMITH_ROOM;
}

/** The region's first three main stops each offer one optional service on either route. */
export function regionalService(site: AreaSite, battles: readonly AreaBattle[], seed: MapShopSeed): AreaMapNode | undefined {
  const battle = battles.length - 1;
  const step = (seed.stop - 1) % STOPS_PER_REGION;
  if ((seed.version ?? 0) < MAP_VISITS_CONQUEST_VERSION || site.kind === 'secret' ||
      step < 0 || step > 2 || (seed.authoredVillage && villagePatrolOwnsFirstStop(battles, seed.stop)) || battles[battle]?.finish !== 'elite') return undefined;
  // Rotate rather than reroll independently: each region still schedules Shop, Inn and Smith exactly once.
  const service = (seed.version ?? 0) >= STORY_POLISH_CONQUEST_VERSION
    ? (step + nextInt(stopSeed(seed.dailyKey, 'building-rotation:' + seed.attempt, seed.stop - step), 3)[0]) % 3 : step;
  if (service === 0) return { id: 'region-sin-shop', label: 'Shop', kind: 'curio', battle, room: GUARANTEED_SHOP_ROOM, x: 76, y: 17 };
  return service === 1
    ? { id: 'region-inn', label: 'Wayside Inn', kind: 'building', battle, room: REGIONAL_INN_ROOM, x: 76, y: 17 }
    : { id: 'region-blacksmith', label: 'Blacksmith', kind: 'building', battle, room: REGIONAL_SMITH_ROOM, x: 76, y: 17 };
}

export function guaranteedShop(site: AreaSite, battles: readonly AreaBattle[], seed: MapShopSeed): AreaMapNode | undefined {
  const service = regionalService(site, battles, seed);
  return service?.room === GUARANTEED_SHOP_ROOM ? service : undefined;
}

/** Roll each eligible Curio until the region's one optional extra has been assigned. */
export function bonusShop(site: AreaSite, battles: readonly AreaBattle[], seed: MapShopSeed, usedRegion?: number) {
  const region = regionIndexOf(seed.stop);
  if ((seed.version ?? 0) < MAP_VISITS_CONQUEST_VERSION || usedRegion === region || site.kind === 'secret' ||
      site.kind === 'capital' || site.cityBoss || (seed.authoredVillage && villagePatrolOwnsFirstStop(battles, seed.stop)) || guaranteedShop(site, battles, seed)) return undefined;
  const roadside = roadsideCurios(site, battles, seed.version);
  for (const [index, battle] of battles.entries()) {
    if (battle.finish !== 'elite') continue;
    const count = areaVisitCount(site, battle);
    const branches = areaBranches(site, battle, index, seed);
    const village = areaTerrain(site) === 'village';
    const rooms = new Set([...Array.from({ length: count }, (_, room) => room), ...branches.map(branch => branch.room),
      ...roadside.filter(node => node.battle === index).map(node => node.room!)]);
    for (const room of rooms) {
      if ((village && room < 3) || (index === 0 && room === 0 && (region === 2 || region === 5))) continue;
      const event = branches.find(branch => branch.room === room)?.event ??
        roadside.find(node => node.battle === index && node.room === room)?.destination ??
        areaRoomEvent(seed.dailyKey, seed.stop, site, index, { ...battle, rooms: count }, room, true, false, seed.version);
      if (event.secret || event.greed) continue;
      if (nextInt(stopSeed(seed.dailyKey, 'bonus-shop:' + seed.attempt + ':' + site.name + ':' + index + ':' + room, seed.stop), 100)[0] < BONUS_SHOP_CHANCE) {
        return { battle: index, room };
      }
    }
  }
  return undefined;
}

const MERCHANTS = ['greed', 'sloth', 'envy', 'lust', 'pride', 'gluttony'] as const;
/** The roadside encounter can be any of the 6 shop Sins (Sam, 2026-12-07). */
export const roadsideSinMerchant = (seed: RngState) => pickOne(seed, MERCHANTS)[0];
export function mapSinMerchant(seed: AreaBranchSeed, site: AreaSite, battle: number, room: number) {
  return pickOne(stopSeed(seed.dailyKey, 'map-merchant:' + seed.attempt + ':' + site.name + ':' + battle + ':' + room, seed.stop),
    (seed.version ?? 0) >= ROAMING_SLOTH_CONQUEST_VERSION ? MERCHANTS.filter(merchant => merchant !== 'sloth') : MERCHANTS)[0];
}
