import { areaApproaches, type AreaApproach, type AreaBattle, type AreaSite } from './conquestAreas.ts';
import type { RoomEvent } from './conquestAreas.ts';
import { BATTLE_TRIAL_NAMES, type BattleTrial } from '../constants/battleTrials.ts';
import { approachTrialOf } from './battleTrials.ts';
import { bossCityLayout, isStreetCity } from './bossCity.ts';
import { REGIONAL_INN_ROOM, REGIONAL_SMITH_ROOM } from './mapShops.ts';
import { BOSS_CITY_LANES, BOSS_CITY_ROWS, CITY_STREET_LABELS } from '../constants/bossCity.ts';

export type AreaTerrain = 'road' | 'village' | 'city' | 'citadel' | 'tunnels' | 'bridge' | 'woods' | 'peak';
export type AreaPoint = { x: number; y: number };
export type AreaMapNode = AreaPoint & {
  id: string; label: string; battle: number; kind: 'battle' | 'curio' | 'building' | 'skirmish'; room?: number; approach?: AreaApproach;
  fork?: number; destination?: RoomEvent; closed?: boolean; visited?: boolean; skirmish?: AreaBattle; trial?: BattleTrial;
};

const BUILDINGS = ['Wayside Inn', 'Blacksmith', 'Village Shrine'] as const;
export const MILE_MARKER_LABEL = 'Mile Marker';
const ROAD_CURIOS = [MILE_MARKER_LABEL, 'Wayside Shrine'] as const;

/** A site may be guarded like a city without sharing its physical layout. */
export function areaTerrain(site: AreaSite): AreaTerrain {
  if (site.kind === 'capital') return 'citadel';
  if (/village|hamlet/i.test(site.map)) return 'village';
  if (/bridge|aqueduct/i.test(site.map)) return 'bridge';
  if (site.kind === 'depths' || /dungeon|mine|cave|ruins/i.test(site.map)) return 'tunnels';
  if (/road/i.test(site.map)) return 'road';
  if (/forest|grove/i.test(site.map)) return 'woods';
  if (site.kind === 'dragon' || /pass|dune|snowfield|plateau|dragon roost|frozen lake|oasis/i.test(site.map)) return 'peak';
  return site.kind === 'city' || /monastery|cathedral|palace|forge hall/i.test(site.map) ? 'city' : 'road';
}

/** The Mile Marker is the road stop that drafts an event instead of rolling one. */
export function isMileMarkerRoom(site: AreaSite, room: number): boolean {
  return areaTerrain(site) === 'road' && ROAD_CURIOS[room] === MILE_MARKER_LABEL;
}

/** Extra visit slots do not change old, unindexed room actions during replay. */
export function areaVisitCount(site: AreaSite, battle: AreaBattle): number {
  if (site.kind === 'secret' || battle.villageStage === 'patrol') return battle.rooms;
  const terrain = areaTerrain(site);
  return terrain === 'village' ? Math.max(BUILDINGS.length, battle.rooms)
    : terrain === 'road' ? Math.max(ROAD_CURIOS.length, battle.rooms) : battle.rooms;
}

/** Old saves implicitly visited the first rooms in order. */
export function areaVisitedRooms(explored: number, visited?: readonly number[]): readonly number[] {
  return visited ?? Array.from({ length: explored }, (_, i) => i);
}

/** Open-field fights before a long city's gates (the Daily city). */
const GRASSLAND_LABEL = 'Grasslands';
const BATTLE_LABEL = { elite: 'Encounter', 'location-boss': 'City Boss', 'region-boss': 'Guardian Angel', 'dragon-boss': 'Dragon', 'secret-boss': 'Secret Boss', 'endless-boss': 'Champion' };

/** Run details that name a v96 city entry route after its trial. */
export type ApproachTrialSeed = { dailyKey: string; stop: number; version: number };

/** Build encounter and visit markers from the same battle plan the run uses. */
export function areaMapNodes(site: AreaSite, battles: readonly AreaBattle[], branching = false, trialSeed?: ApproachTrialSeed): AreaMapNode[] {
  if (isStreetCity(battles)) return streetCityMapNodes(site, battles, trialSeed);
  if (branching && battles.length === 2 && areaApproaches(site).length) {
    const paths = areaApproaches(site).flatMap((wave, index): AreaMapNode[] => {
      const approach: AreaApproach = index === 0 ? 0 : 1;
      const x = approach === 0 ? 27 : 73;
      const trial = trialSeed && approachTrialOf(trialSeed.dailyKey, trialSeed.stop, site.name, approach, trialSeed.version);
      return [
        { id: 'approach-' + approach, label: trial ? BATTLE_TRIAL_NAMES[trial] : wave.name, kind: 'battle', battle: 0, approach, ...(trial && { trial }), x, y: 82 },
        { id: 'room-0-' + approach, label: 'Curio ' + (index + 1), kind: 'curio', battle: 0, room: index, approach, x, y: 59 },
      ];
    });
    const boss = battles[1]!;
    return [...paths, { id: 'battle-1', label: BATTLE_LABEL[boss.finish], kind: 'battle', battle: 1, x: 50, y: 34 },
      ...Array.from({ length: boss.rooms }, (_, room): AreaMapNode => ({ id: 'room-1-' + room,
        label: 'Curio ' + (room + 1), kind: 'curio', battle: 1, room, x: 50 + (room - (boss.rooms - 1) / 2) * 28, y: 12 }))];
  }
  const terrain = areaTerrain(site);
  return battles.flatMap((battle, index) => {
    const single = battles.length === 1;
    const y = battle.villageStage === 'approach' ? 77 : battle.villageStage === 'patrol' ? 15 : single ? 77 : index === 0 ? 83 : 44;
    const x = terrain === 'tunnels' ? (index === 0 ? 29 : 72) : terrain === 'woods' ? 43 : 50;
    const node: AreaMapNode = { id: 'battle-' + index, label: battle.villageStage === 'approach' ? 'Gate Watch' : battle.villageStage === 'patrol' ? 'Village Patrol' : BATTLE_LABEL[battle.finish], x, y, battle: index, kind: 'battle' };
    const count = areaVisitCount(site, battle);
    return [node, ...Array.from({ length: count }, (_, room): AreaMapNode => {
      const fixedX = terrain === 'road' || terrain === 'bridge';
      const visitX = fixedX ? x : count === 1 ? (x < 50 ? 69 : 31) : 16 + room * (68 / (count - 1));
      const compact = single || battle.villageStage === 'approach';
      const visitY = fixedX ? y - (compact ? 24 : 10) * (room + 1)
        : y - (compact ? 35 : 24) - (room % 2 === 1 ? (compact ? 14 : 7) : 0);
      return { id: 'room-' + index + '-' + room, battle: index, room, x: visitX, y: visitY,
        kind: terrain === 'village' ? 'building' : 'curio',
        label: (terrain === 'village' ? BUILDINGS[room] : terrain === 'road' ? ROAD_CURIOS[room] : undefined) ?? 'Curio ' + (room + 1) };
    })];
  });
}

// --- BOSS CITY (v121) ---
/** Pin label and kind for a City Gate building, matching the regional service pins. */
// A function, not a table: mapShops imports this module, so its room numbers are read at call time.
function cityBuildingPin(room: number): Pick<AreaMapNode, 'label' | 'kind'> {
  if (room === REGIONAL_INN_ROOM) return { label: 'Wayside Inn', kind: 'building' };
  if (room === REGIONAL_SMITH_ROOM) return { label: 'Blacksmith', kind: 'building' };
  return { label: 'Shop', kind: 'curio' };
}
/** Every stop of a tall boss city, already laid out bottom (grass) to top (boss and exit). */
function streetCityMapNodes(site: AreaSite, battles: readonly AreaBattle[], trialSeed?: ApproachTrialSeed): AreaMapNode[] {
  const { rows } = bossCityLayout(battles);
  const last = battles.length - 1;
  const approaches = areaApproaches(site).flatMap((wave, index): AreaMapNode[] => {
    const approach: AreaApproach = index === 0 ? 0 : 1;
    const x = BOSS_CITY_LANES.approach[index]!;
    const trial = trialSeed && approachTrialOf(trialSeed.dailyKey, trialSeed.stop, site.name, approach, trialSeed.version);
    return [
      { id: 'approach-' + approach, label: trial ? BATTLE_TRIAL_NAMES[trial] : wave.name, kind: 'battle', battle: 0, approach, ...(trial && { trial }), x, y: rows.approach },
      { id: 'room-0-' + approach, label: 'Curio ' + (index + 1), kind: 'curio', battle: 0, room: index, approach, x, y: rows.approachCurios },
    ];
  });
  const streets = battles.slice(1, last).flatMap((battle, offset): AreaMapNode[] => {
    const index = offset + 1;
    const y = rows.lastStreet + (last - 1 - index) * rows.section;
    return [{ id: 'battle-' + index, label: battle.street ? CITY_STREET_LABELS[battle.street] : battle.grassland ? GRASSLAND_LABEL : BATTLE_LABEL[battle.finish], kind: 'battle', battle: index, x: 50, y },
      ...Array.from({ length: battle.rooms }, (_, lane): AreaMapNode => {
        const x = BOSS_CITY_LANES.street[lane] ?? 50;
        const building = battle.buildings?.[lane];
        if (building === undefined) return { id: 'room-' + index + '-' + lane, label: 'Curio', kind: 'curio', battle: index, room: lane, x, y: y - rows.curioRise };
        return { id: 'room-' + index + '-' + building, ...cityBuildingPin(building), battle: index, room: building, x, y: y - rows.curioRise };
      })];
  });
  const boss = battles[last]!;
  const bossLanes = BOSS_CITY_LANES.bossCurios[boss.rooms] ?? BOSS_CITY_LANES.bossCurios[3]!;
  return [...approaches, ...streets, { id: 'battle-' + last, label: BATTLE_LABEL[boss.finish], kind: 'battle', battle: last, x: 50, y: rows.boss },
    ...Array.from({ length: boss.rooms }, (_, room): AreaMapNode => ({ id: 'room-' + last + '-' + room, label: 'Curio ' + (room + 1),
      kind: 'curio', battle: last, room, x: bossLanes[room] ?? 50, y: rows.bossCurios }))];
}

/** A street Curio's guard fight stands on its street's fight row, beside the main fight. */
export function placeStreetGuards(nodes: readonly AreaMapNode[], curioRise: number = BOSS_CITY_ROWS.curioRise): AreaMapNode[] {
  return nodes.map(node => node.kind === 'skirmish' ? { ...node, y: node.y + curioRise } : node);
}

// --- ENCOUNTER LOOKUP ---
/** The fight node for an encounter; a city's first encounter has one per entry route, so match the route taken. */
export function encounterNode(nodes: readonly AreaMapNode[], battle: number, approach?: AreaApproach): AreaMapNode | undefined {
  return nodes.find(node => node.kind === 'battle' && node.battle === battle && (node.approach === undefined || node.approach === approach));
}
