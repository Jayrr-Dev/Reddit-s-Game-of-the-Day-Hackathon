import { isSharedServiceRoom } from './mapShops.ts';
import type { AreaMapNode, AreaPoint } from './areaMap.ts';
import type { AreaBattle } from './conquestAreas.ts';
import { BATTLE_TRIAL_NAMES } from '../constants/battleTrials.ts';
import { storyFightTier } from './mapVisits.ts';
import { VAULT_CACHE_ID } from './vaultCaches.ts';
import { CAMPFIRE_ROOM } from './restSites.ts';
export const VILLAGE_ROUTE_ENTRY = {x:50,y:92};
export const VILLAGE_ROUTE_EXIT = {x:50,y:6};
export const VILLAGE_ROUTE_MARKET = {x:50,y:69};
type RouteEdge = { id: string; from: AreaPoint; to: AreaPoint; fork?: number; room?: number; building?: number };

/** Presentation only: routing, saves and node IDs keep the stable patrol stage. */
export function villagePatrolPreview(node: AreaMapNode | undefined, battle: AreaBattle | undefined) {
  if (node?.kind !== 'battle' || node.approach !== undefined || battle?.villageStage !== 'patrol') return undefined;
  const waves = battle.waves.length;
  const format = battle.trial ? BATTLE_TRIAL_NAMES[battle.trial] : storyFightTier(waves);
  const name = battle.waves[0]?.name.trim() || format;
  return { name, format, waves };
}

export function villageRouteLayout(input: readonly AreaMapNode[]): { nodes: AreaMapNode[]; edges: RouteEdge[] } {
  const lane = (node: AreaMapNode) => node.x < 50 ? 0 : 2;
  const x = (room: number) => room === 0 ? 20 : room === 2 ? 80 : 50;
  const hasCache = input.some(node => node.id === VAULT_CACHE_ID);
  const nodes = input.map(node => {
    // The main-path Curio mirrors the Rest Site across the patrol; a Shop/Inn/Blacksmith spur moves out past it.
    if (node.id === VAULT_CACHE_ID) return { ...node, x: 67, y: 12 };
    if (node.room !== undefined && isSharedServiceRoom(node.room)) return { ...node, x: hasCache ? 84 : 75, y: 12 };
    if (node.room === CAMPFIRE_ROOM) return { ...node, x:33, y:12 };
    if (node.kind === 'battle') return {...node, x:50, y:node.battle === 0 ? 81 : 16};
    if (node.kind === 'building') return {...node, x:x(node.room ?? 1),y:node.room === 1 ? 44 : 57};
    return {...node, x:x(lane(node)), y:node.kind === 'skirmish' ? 37 : 24};
  });
  const first = nodes.find(node => node.kind === 'battle' && node.battle === 0);
  const patrol = nodes.find(node => node.kind === 'battle' && node.battle === 1);
  const rest = nodes.find(node => node.room === CAMPFIRE_ROOM);
  const edges: RouteEdge[] = [
    ...(first ? [{id:'enter', from:VILLAGE_ROUTE_ENTRY, to:first}, {id:'to-market', from:first, to:VILLAGE_ROUTE_MARKET}] : []),
    ...(patrol ? [{id:'exit', from:patrol, to:rest ?? VILLAGE_ROUTE_EXIT}] : []),
    ...(rest ? [{id:'rest-exit', from:rest, to:VILLAGE_ROUTE_EXIT}] : []),
  ];
  for (const node of nodes) {
    if (node.kind === 'battle' || node.room === CAMPFIRE_ROOM) continue;
    if (node.id === VAULT_CACHE_ID || node.room !== undefined && isSharedServiceRoom(node.room)) {
      if (patrol) {
        edges.push({id:node.id, from:patrol, to:node});
        edges.push({id:node.id+'-onward', from:node, to:VILLAGE_ROUTE_EXIT});
      }
      continue;
    }
    if (node.kind === 'building') {
      edges.push({id:node.id, from:VILLAGE_ROUTE_MARKET, to:node, ...(node.room !== undefined && {building:node.room})});
      if (!patrol || node.room === 1) edges.push({id:node.id+'-forward', from:node, to:patrol ?? VILLAGE_ROUTE_EXIT,
        ...(node.room !== undefined && {building:node.room})});
      continue;
    }
    const building = node.x < 50 ? 0 : 2;
    const from = nodes.find(candidate => node.kind === 'curio' && candidate.kind === 'skirmish' && candidate.room === node.room && candidate.fork === node.fork)
      ?? (patrol ? nodes.find(candidate => candidate.kind === 'building' && candidate.room === building) : undefined)
      ?? VILLAGE_ROUTE_MARKET;
    const branch = { ...(node.fork !== undefined && {fork:node.fork}), ...(node.room !== undefined && {room:node.room}), building };
    edges.push({id:node.id, from, to:node, ...branch});
    if (node.kind === 'curio') edges.push({id:node.id + '-merge', from:node, to:patrol ?? VILLAGE_ROUTE_EXIT, ...branch});
  }
  return {nodes, edges};
}

const samePoint = (a: AreaPoint, b: AreaPoint) => a.x === b.x && a.y === b.y;

/** A preview highlights only the road entering that stop, never the road beyond it. */
export function villageRouteHighlights(edges: readonly RouteEdge[], nodes: readonly AreaMapNode[], selected?: AreaMapNode): Set<string> {
  const visited = nodes.filter(node => node.visited);
  if (!selected) return new Set(edges.filter(edge => visited.some(node => samePoint(edge.to, node))).map(edge => edge.id));
  const incoming = edges.filter(edge => samePoint(edge.to, selected));
  const approach = incoming.find(edge => visited.some(node => samePoint(edge.from, node)))
    ?? incoming.find(edge => edge.building === 1) ?? incoming[0];
  return new Set(approach ? [approach.id] : []);
}
