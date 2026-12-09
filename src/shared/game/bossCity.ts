// --- BOSS CITY MAPS ---
// Sam (2026-12-07): City Boss and Region Boss cities grow to a tall, scrolling map:
//   grassy approach (the existing entry routes) -> City Gate (always a Gate)
//   -> two street fights inside (one Wall Breach with a siege engine, one Barricade)
//   -> Respite -> boss -> Curios -> Exit.
// Each street fight opens two Curio rooms; one of them is guarded by a side fight,
// so the Wall and Barricade fights sit among the regular city side fights.
// The battle list itself marks a street city (AreaBattle.street), so the map and the
// run reducer read the same source of truth.
import { BOSS_CITY_BOARD_SCREENS, BOSS_CITY_CONQUEST_VERSION, BOSS_CITY_ROWS, CITY_GATE_BUILDINGS_CONQUEST_VERSION, CITY_STREET_LABELS, STREET_ROOMS, WALL_BREACH_GARRISON_CONQUEST_VERSION, WALL_BREACH_SIEGE_ENGINES, type CityStreetKind } from '../constants/bossCity.ts';
import { APPROVED_ROSTER_CONQUEST_VERSION, buildBranchSkirmish, hasAreaApproaches, isLastRegion, type AreaBattle, type AreaSite, type Wave } from './conquestAreas.ts';
import { siegeEngineOf, sideFight, wallBreachGarrison } from './battleTrials.ts';
import { GATE_SIEGE_CONQUEST_VERSION } from '../constants/cityObstacles.ts';
import { stopSeed } from './kingdom.ts';
import { GUARANTEED_SHOP_ROOM, REGIONAL_INN_ROOM, REGIONAL_SMITH_ROOM } from './mapShops.ts';
import { nextInt, shuffle } from './rng.ts';
import type { HeroId } from './heroes.ts';
import type { AreaMapNode } from './areaMap.ts';

// --- WHICH CITIES ---
/** City Boss and Region Boss cities on v121+ runs; the final region's arena keeps its own stage. */
export function isExpandedBossCity(site: AreaSite, stop: number, version: number): boolean {
  return version >= BOSS_CITY_CONQUEST_VERSION && hasAreaApproaches(site) && !isLastRegion(stop);
}

/** True when a battle list was built as an expanded boss city (it has street fights). */
export function isStreetCity(battles: readonly AreaBattle[]): boolean {
  return battles.some(battle => battle.street !== undefined);
}

// --- BOARD LAYOUT ---
/** Row heights (percent of the board) and the board's height in screens. */
export type BossCityLayout = { screens: number; rows: { [Row in keyof typeof BOSS_CITY_ROWS]: number } };

/** Middle fights the standard boss city has between its approach and its boss (Gate + 2 streets). */
const STANDARD_MIDDLE_FIGHTS = 3;

/**
 * The board for a city's fight list. The standard city returns BOSS_CITY_ROWS
 * unchanged; a longer one (the Daily city) grows the board by one section per
 * extra fight and rescales every row, so each section keeps its height on
 * screen. WHY rescale: rows are percents of the whole board.
 */
export function bossCityLayout(battles: readonly AreaBattle[]): BossCityLayout {
  const middle = Math.max(STANDARD_MIDDLE_FIGHTS, battles.length - 2);
  if (middle === STANDARD_MIDDLE_FIGHTS) return { screens: BOSS_CITY_BOARD_SCREENS, rows: BOSS_CITY_ROWS };
  const base = BOSS_CITY_ROWS;
  // Board units of the standard 100-unit board: fights stack one section apart.
  const gateIndex = Math.max(1, battles.findIndex(battle => battle.street === 'gate'));
  const gateY = base.lastStreet + (middle - gateIndex) * base.section;
  const lowest = base.lastStreet + (middle - 1) * base.section;
  const standardLowest = base.lastStreet + (STANDARD_MIDDLE_FIGHTS - 1) * base.section;
  const below = (row: number) => lowest + row - standardLowest;
  const total = below(100);
  const scale = 100 / total;
  const rows = { exit: base.exit, bossCurios: base.bossCurios, boss: base.boss, respiteGap: base.respiteGap, lastStreet: base.lastStreet,
    section: base.section, curioRise: base.curioRise, wall: gateY + base.wall - standardLowest,
    approachCurios: below(base.approachCurios), approach: below(base.approach), entry: below(base.entry) };
  const scaled = Object.fromEntries(Object.entries(rows).map(([key, value]) => [key, value * scale])) as BossCityLayout['rows'];
  return { screens: BOSS_CITY_BOARD_SCREENS / scale, rows: scaled };
}

// --- STREET PLAN ---
/** The street fights in map order: the Gate first, then Wall and Barricade in a seeded order. */
export function cityStreetKinds(dailyKey: string, stop: number, siteName: string): CityStreetKind[] {
  const [inner] = shuffle(stopSeed(dailyKey, 'boss-city-streets-v1:' + siteName, stop), ['wall', 'blockage'] as const);
  return ['gate', ...inner];
}

/** A wave with one siege engine: it takes the last unit's place when the wave already has three or more. */
function withSiegeEngine(heroIds: readonly HeroId[], engine: HeroId): HeroId[] {
  if (heroIds.includes(engine)) return [...heroIds];
  return [...(heroIds.length >= 3 ? heroIds.slice(0, -1) : heroIds), engine];
}

/**
 * One street fight: the defenders' wave with its obstacle standing in front.
 * Sam: the Gate fight always has the Gate unit, and every Wall fight brings one siege engine
 * (Gate fights too from GATE_SIEGE_CONQUEST_VERSION, since the Gate works like the Wall).
 */
export function cityStreetBattle(kind: CityStreetKind, wave: Wave, region: number, version: number, seed = 0): AreaBattle {
  if (kind === 'wall' && version >= WALL_BREACH_GARRISON_CONQUEST_VERSION) return wallBreachBattle(wave, region, version, seed);
  const engine = siegeEngineOf(region, version >= APPROVED_ROSTER_CONQUEST_VERSION);
  const besieged = kind === 'wall' || (kind === 'gate' && version >= GATE_SIEGE_CONQUEST_VERSION);
  const defenders = besieged ? withSiegeEngine(wave.heroIds, engine) : wave.heroIds;
  return { finish: 'elite', rooms: STREET_ROOMS, secrets: 0, street: kind,
    waves: [{ ...wave, name: CITY_STREET_LABELS[kind], heroIds: [kind, ...defenders] }] };
}

/**
 * The v158 Wall Breach (Sam, 2026-12-08): Wall in the Frontline, the Officer waiting
 * in the Midline with a Tank, and two siege engines in the Backline.
 */
function wallBreachBattle(wave: Wave, region: number, version: number, seed: number): AreaBattle {
  const { officer, tank, engine } = wallBreachGarrison(region, seed, version >= APPROVED_ROSTER_CONQUEST_VERSION);
  const engines = Array.from({ length: WALL_BREACH_SIEGE_ENGINES }, () => engine);
  const midline = [...officer, tank];
  return { finish: 'elite', rooms: STREET_ROOMS, secrets: 0, street: 'wall',
    waves: [{ ...wave, name: CITY_STREET_LABELS.wall, heroIds: ['wall', ...midline, ...engines],
      homeRows: [undefined, ...midline.map(() => 'back' as const), ...engines.map(() => 'horizon' as const)] }] };
}

// --- CITY GATE BUILDINGS ---

/**
 * From v156 the City Gate's two Curios become two different random buildings, fixed by the daily seed.
 * Room numbers reuse the regional services (Inn, Blacksmith, Shop), so the map, pins and reducer already know them.
 */
export function withGateBuildings(battle: AreaBattle, dailyKey: string, stop: number, siteName: string, version: number): AreaBattle {
  if (version < CITY_GATE_BUILDINGS_CONQUEST_VERSION) return battle;
  const [picked] = shuffle(stopSeed(dailyKey, 'boss-city-gate-buildings-v1:' + siteName, stop), [REGIONAL_INN_ROOM, REGIONAL_SMITH_ROOM, GUARANTEED_SHOP_ROOM]);
  return { ...battle, buildings: picked.slice(0, battle.rooms) };
}

/** The Daily city's grassland buildings in seeded order: one per grassland fight (Sam, 2026-12-08). */
export function grassBuildingsOf(dailyKey: string, stop: number, siteName: string): number[] {
  return shuffle(stopSeed(dailyKey, 'daily-grass-buildings-v1:' + siteName, stop), [REGIONAL_INN_ROOM, REGIONAL_SMITH_ROOM, GUARANTEED_SHOP_ROOM])[0];
}

/** True when this room is one of a street fight's buildings. */
export function isCityBuildingRoom(battle: AreaBattle | undefined, room: number | undefined): boolean {
  return room !== undefined && (battle?.buildings?.includes(room) ?? false);
}

// --- STREET SIDE FIGHTS ---
/** Seed fields the guard needs; matches AreaBranchSeed. */
type GuardSeed = { dailyKey: string; stop: number; attempt: number; version?: number | undefined; rulesVersion?: number | undefined; shortTrials?: boolean | undefined };

/**
 * The side fight guarding one street Curio, or undefined when the room is open.
 * Each street has exactly one guarded room, seeded so the map and the reducer agree.
 * It is a city side fight, so it follows the v96 city rule (Challenge, Gauntlet or Siege).
 */
export function cityStreetGuard(site: AreaSite, battles: readonly AreaBattle[], battleIndex: number, room: number, seed: GuardSeed): AreaBattle | undefined {
  const battle = battles[battleIndex];
  // Grassland buildings are open, never guarded (Sam, 2026-12-08); only street fights guard a room.
  if (battle?.street === undefined) return undefined;
  const rng = stopSeed(seed.dailyKey, 'boss-city-guard-v1:' + seed.attempt + ':' + site.name + ':' + battleIndex, seed.stop);
  const [guarded] = nextInt(rng, STREET_ROOMS);
  // A building lane keeps the same guard draw; it just answers to the building's room number.
  if (room !== (battles[battleIndex]?.buildings?.[guarded] ?? guarded)) return undefined;
  const version = seed.rulesVersion ?? seed.version ?? 0;
  return sideFight(seed.stop, version, rng + 7, () => buildBranchSkirmish(rng, seed.stop, room, true, false), true, seed.shortTrials);
}

// --- TYPES ---
type Point = { x: number; y: number };
/** One passage between two stops; viaY sets the row its sideways stretch runs along. */
export type BossCityLink = { from: Point; to: Point; viaY?: number };

// --- MAP PASSAGES ---
/** The passages of a boss city, from the entrance on the grass up through the streets to the exit. */
export function bossCityLinks(nodes: readonly AreaMapNode[], entryY: number, exit: Point, wallY: number = BOSS_CITY_ROWS.wall): BossCityLink[] {
  const fights = nodes.filter(node => node.kind === 'battle' && node.approach === undefined).sort((a, b) => a.battle - b.battle);
  const boss = fights.at(-1);
  const respite = boss && nodes.find(node => node.id === 'boss-rest-' + boss.battle);
  const gate = fights[0];
  const links: BossCityLink[] = [];
  // GRASSY APPROACH: entrance -> route fight -> route Curio -> along the outside of the wall -> City Gate.
  nodes.filter(node => node.kind === 'battle' && node.approach !== undefined).forEach(route => {
    links.push({ from: { x: 50, y: entryY }, to: route });
    const curio = nodes.find(node => node.kind === 'curio' && node.approach === route.approach);
    if (curio) links.push({ from: route, to: curio });
    // A long (Daily) city's first fight stands on the grass below the wall: turn in at its own row, so the
    // road never climbs to the wall and back down through the grass rooms.
    if (curio && gate) links.push({ from: curio, to: gate, viaY: Math.max(wallY + 2, gate.y) });
  });
  // STREETS: each fight opens its Curios (a guarded one through its side fight) and the next fight.
  fights.forEach((fight, index) => {
    nodes.filter(node => (node.kind === 'curio' || node.kind === 'building') && node.battle === fight.battle && node.approach === undefined).forEach(room => {
      const guard = nodes.find(node => node.kind === 'skirmish' && node.battle === fight.battle && node.room === room.room);
      if (guard) links.push({ from: fight, to: guard }, { from: guard, to: room });
      else links.push({ from: fight, to: room });
    });
    const next = fights[index + 1];
    if (next) links.push({ from: fight, to: next === boss && respite ? respite : next });
  });
  if (respite && boss) links.push({ from: respite, to: boss });
  if (boss) links.push({ from: boss, to: exit });
  return links;
}
