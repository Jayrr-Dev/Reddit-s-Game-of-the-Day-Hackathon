import { areaTerrain, type AreaMapNode } from './areaMap.ts';
import { LOCAL_VILLAGE_CONQUEST_VERSION, type AreaBattle, type AreaSite, type RoomEvent } from './conquestAreas.ts';

/** Reserved explicit room IDs keep existing seeded routes and older replays unchanged. */
const roadside = [
  { room:40, x:33, y:23, title:'Pilgrim Cairn', detail:'Pilgrims left a sealed vial beneath the stones.', heal:.06 },
  { room:41, x:67, y:23, title:'Abandoned Tollhouse', detail:'A travel-worn card lies under the old toll ledger.', reward:'horde' },
] as const;

export const CENTER_OUTDOOR_CURIO = 43;

export const OUTDOOR_AREA_EXIT = { x:50, y:7 } as const;

export function roadsideCurios(site: AreaSite, battles: readonly AreaBattle[], version?: number): AreaMapNode[] {
  if (site.kind !== 'field' || site.cityBoss) return [];
  const terrain = areaTerrain(site);
  if (terrain !== 'road') {
    const battle = battles.length - 1;
    if (!['bridge', 'woods', 'peak'].includes(terrain) || battles[battle]?.finish !== 'elite') return [];
    const title = terrain === 'bridge' ? 'River Shrine' : terrain === 'woods' ? 'Woodland Shrine' : 'Wayfarer Shrine';
    return [{id:'roadside-' + CENTER_OUTDOOR_CURIO, battle, kind:'curio', room:CENTER_OUTDOOR_CURIO, x:50, y:24, label:title,
      destination:{title, detail:'Someone left a small vial of balm beside the shrine.', heal:.05}}];
  }
  if ((version ?? 0) < LOCAL_VILLAGE_CONQUEST_VERSION || battles.length !== 1 || battles[0]?.finish !== 'elite') return [];
  return roadside.map(({room,x,y,title,detail,...effect}) => ({
    id:'roadside-' + room, battle:0, kind:'curio', room, x, y, label:title,
    destination: {title,detail,...effect} satisfies RoomEvent,
  }));
}
