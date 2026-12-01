import { areaTerrain, type AreaMapNode } from './areaMap.ts';
import { LOCAL_VILLAGE_CONQUEST_VERSION, type AreaBattle, type AreaSite, type RoomEvent } from './conquestAreas.ts';

/** Reserved explicit room IDs keep existing seeded routes and older replays unchanged. */
const roadside = [
  { room:40, x:33, y:23, title:'Pilgrim Cairn', detail:'Pilgrims left a sealed vial beneath the stones.', heal:.06 },
  { room:41, x:67, y:23, title:'Abandoned Tollhouse', detail:'A travel-worn card lies under the old toll ledger.', reward:'horde' },
] as const;

export const OUTDOOR_AREA_EXIT = { x:50, y:7 } as const;

export function roadsideCurios(site: AreaSite, battles: readonly AreaBattle[], version?: number): AreaMapNode[] {
  if ((version ?? 0) < LOCAL_VILLAGE_CONQUEST_VERSION || site.kind !== 'field' || areaTerrain(site) !== 'road'
    || battles.length !== 1 || battles[0]?.finish !== 'elite') return [];
  return roadside.map(({room,x,y,title,detail,...effect}) => ({
    id:'roadside-' + room, battle:0, kind:'curio', room, x, y, label:title,
    destination: {title,detail,...effect} satisfies RoomEvent,
  }));
}
