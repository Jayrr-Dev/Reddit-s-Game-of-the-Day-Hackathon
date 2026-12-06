// --- SEEDED LOCAL FORKS ---
import { areaRoomEvent, buildBranchSkirmish, hasAreaApproaches, LOCAL_BRANCH_CONQUEST_VERSION, LOCAL_ROUTE_CONQUEST_VERSION, LOCAL_TACTICS_CONQUEST_VERSION, LOCAL_VILLAGE_CONQUEST_VERSION, STORY_POLISH_CONQUEST_VERSION, ROOM_EVENTS, type AreaBattle, type AreaSite, type RoomEvent } from './conquestAreas.ts';
import { areaTerrain, areaVisitCount, type AreaMapNode } from './areaMap.ts';
import { regionIndexOf, stopSeed } from './kingdom.ts';
import { nextInt, pickOne } from './rng.ts';
import { sideFight, sideFightLabel } from './battleTrials.ts';
import { VARIED_LANE_FIGHTS_CONQUEST_VERSION } from '../constants/battleTrials.ts';
import { AREA_BRANCH_LAYOUT, CACHE_FORK_PERCENT } from '../constants/areaBranches.ts';

/** version = the area's frozen fork rules (branchRules); rulesVersion = the run's own Conquest version, for rules added after forks froze. */
export type AreaBranchSeed = { dailyKey: string; stop: number; attempt: number; runKey?: string | undefined; version?: number | undefined; rulesVersion?: number | undefined };
/** Canonical signed replay does not keep the browser's local retry count. */
export const laneBattleRunKey = (site: AreaSite, seed: AreaBranchSeed) =>
  site.kind === 'field' && (seed.rulesVersion ?? seed.version ?? 0) >= VARIED_LANE_FIGHTS_CONQUEST_VERSION
    ? seed.runKey ?? seed.attempt : seed.attempt;

/** Exclude the room itself so sibling fights spread from the same deterministic start. */
export const laneBattleRowSeed = (site: AreaSite, battle: number, seed: AreaBranchSeed) =>
  stopSeed(seed.dailyKey, 'lane-fight-row-v1:' + laneBattleRunKey(site, seed) + ':' + site.name + ':' + battle, seed.stop);

export type AreaBranch = { room: number; event: RoomEvent; label: string; x: number; skirmish?: AreaBattle };

/** Only ordinary locations in explicitly versioned new local runs gain forks. */
export function areaBranches(site: AreaSite, battle: AreaBattle, battleIndex: number, seed: AreaBranchSeed): AreaBranch[] {
  if (battle.villageStage === 'patrol') return [];
  const tactical = seed.version === LOCAL_TACTICS_CONQUEST_VERSION || (seed.version ?? 0) >= LOCAL_VILLAGE_CONQUEST_VERSION;
  const fightFork = tactical || seed.version === LOCAL_ROUTE_CONQUEST_VERSION;
  if (!(fightFork || seed.version === LOCAL_BRANCH_CONQUEST_VERSION) || !['field', 'depths', 'city'].includes(site.kind) ||
    site.cityBoss || hasAreaApproaches(site) || (areaTerrain(site) === 'village' && !fightFork)) return [];
  if (fightFork && battle.finish !== 'elite') return [];
  const count = areaVisitCount(site, battle);
  const layout = { ...battle, rooms: count };
  // Preserve hidden rooms, Greed doors, and the fixed story clue slot.
  const protectedClue = battleIndex === 0 && [2, 5].includes(regionIndexOf(seed.stop));
  const candidates = Array.from({ length: count }, (_, room) => room).filter(room => {
    const event = areaRoomEvent(seed.dailyKey, seed.stop, site, battleIndex, layout, room, true, false, seed.version);
    return !event.secret && !event.greed && !(room === 0 && protectedClue);
  });
  const rng = stopSeed(seed.dailyKey, 'local-fork-v1:' + laneBattleRunKey(site, seed) + ':' + site.name + ':' + battleIndex, seed.stop);
  const replaced = areaTerrain(site) === 'village' ? count : candidates.length ? pickOne(rng, candidates)[0] : count;
  const heal = pickOne(rng, ROOM_EVENTS.filter(event => event.heal))[0];
  const cache = ROOM_EVENTS.find(event => event.reward)!;
  const polished = (seed.version ?? 0) >= STORY_POLISH_CONQUEST_VERSION;
  const offPath = polished && battleIndex === 0 && seed.stop > 2 && areaTerrain(site) !== 'village' && nextInt(rng + 159, 100)[0] < 24;
  const hiddenPath: RoomEvent = { title: 'Off the Beaten Path', detail: 'A narrow trail veers away from the road. No footprints lead back.' };
  // CACHE OR EVENT: polished forks mostly swap the free Card Cache for a free event,
  // so exploring turns up stories and quests instead of the same cache every map.
  const keepsCache = !polished || nextInt(rng + 211, 100)[0] < CACHE_FORK_PERCENT;
  const eventRoom: RoomEvent = { title: 'Curio', detail: 'Something waits a little way off the road.' };
  const freeRoom: RoomEvent = keepsCache ? polished ? { ...cache, title: 'Card Cache' } : cache : eventRoom;
  const other = offPath ? hiddenPath : heal;
  const events = nextInt(rng, 2)[0] ? [other, freeRoom] : [freeRoom, other];
  const offset = nextInt(rng, AREA_BRANCH_LAYOUT.offsetVariants)[0] * AREA_BRANCH_LAYOUT.offsetStep;
  return events.map((event, index) => {
    const room = index === 0 ? replaced : Math.max(count, replaced + 1);
    return { room, event,
      ...(fightFork && (!polished || (!event.reward && event !== hiddenPath && event !== eventRoom)) && {
        skirmish: sideFight(seed.stop, seed.rulesVersion ?? seed.version ?? 0, rng + index,
          () => buildBranchSkirmish(rng, seed.stop, index, tactical, !!event.reward), site.kind === 'city',
          site.kind === 'field' ? { rowSeed: laneBattleRowSeed(site, battleIndex, seed), room } : undefined),
      }),
      label: event === hiddenPath ? hiddenPath.title : polished ? 'Curio' : event.heal ? 'Balm ' + Math.round(event.heal * 100) + '%' : 'Card cache',
      x: index === 0 ? AREA_BRANCH_LAYOUT.left + offset : AREA_BRANCH_LAYOUT.right - offset };
  });
}

/** A village lane takes exactly one building, then its own skirmish if it has one. */
export function villageLane(visited: readonly number[], branches: readonly AreaBranch[]) {
  const building = visited.find(room => room >= 0 && room < 3);
  const branch = building === 0 || building === 2 ? branches.find(candidate => building === 0 ? candidate.x < 50 : candidate.x > 50) : undefined;
  return { building, branch, canContinue: building !== undefined && (!branch || visited.includes(branch.room)) };
}

/** A sibling becomes inaccessible as soon as either destination is visited. */
export function branchClosed(branches: readonly AreaBranch[], room: number, visited: readonly number[]): boolean {
  return branches.some(branch => branch.room === room) && branches.some(branch => branch.room !== room && visited.includes(branch.room));
}

/** Keeps fixed rooms and encounters while placing the seeded fork on the atlas. */
export function branchMapNodes(nodes: readonly AreaMapNode[], site: AreaSite, battles: readonly AreaBattle[], seed: AreaBranchSeed): AreaMapNode[] {
  return battles.flatMap((battle, index) => {
    const originals = nodes.filter(node => node.battle === index);
    const branches = areaBranches(site, battle, index, seed);
    if (!branches.length) return originals;
    const geometry = AREA_BRANCH_LAYOUT;
    const village = areaTerrain(site) === 'village';
    const y = village ? 10 : battles.length === 1 ? geometry.singleRow : index === 0 ? geometry.openingRow : geometry.finalRow;
    const retained = originals.filter(node => !branches.some(branch => branch.room === node.room));
    const fixed = retained.filter(node => node.kind !== 'battle');
    return [...retained.map(node => village ? node : node.kind === 'battle' ? { ...node, x: geometry.center } : {
      ...node, x: geometry.center, y: battles.length === 1 ? geometry.fixedSingleRow : y + (fixed.length > 1 ? (fixed.indexOf(node) - .5) * geometry.fixedSpacing : 0),
    }), ...branches.map(branch => ({ id: 'room-' + index + '-' + branch.room, kind: 'curio' as const,
      battle: index, room: branch.room, label: branch.label, x: branch.x, y,
      fork: index, destination: branch.event, ...(branch.skirmish && { skirmish: branch.skirmish }) })),
      ...branches.flatMap(branch => branch.skirmish ? [{ id: 'skirmish-' + index + '-' + branch.room, kind: 'skirmish' as const,
        battle: index, room: branch.room, label: sideFightLabel(branch.skirmish), x: branch.x,
        y: village ? 70 : (originals.find(node => node.kind === 'battle')!.y + y) / 2,
        fork: index, destination: branch.event, skirmish: branch.skirmish }] : [])];
  });
}
