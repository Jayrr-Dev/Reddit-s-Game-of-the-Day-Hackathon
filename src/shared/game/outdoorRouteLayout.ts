import { isSharedServiceRoom } from './mapShops.ts';
// --- FORWARD OUTDOOR MAP ---
import type { AreaMapNode, AreaPoint } from './areaMap.ts';
import { CENTER_OUTDOOR_CURIO, OUTDOOR_AREA_EXIT } from './roadsideCurios.ts';
import { VAULT_CACHE_ID } from './vaultCaches.ts';
import { CAMPFIRE_ROOM } from './restSites.ts';

export type OutdoorEdge = { id: string; path: string; from?: AreaPoint; target?: AreaPoint; arrow?: string | undefined; room?: AreaMapNode | undefined };
export type OutdoorLayout = { nodes: AreaMapNode[]; edges: OutdoorEdge[] };

const point = ({x,y}: AreaPoint) => (x * 8) + ' ' + (y * 4.2);

/** Connect stages without crossing neighboring lanes or pointing back downhill. */
function trail(from: AreaPoint, to: AreaPoint) {
  const dy = to.y - from.y;
  return 'M' + point(from) + ' C' + point({x:from.x,y:from.y + dy*.55})
    + ' ' + point({x:to.x,y:to.y - dy*.34}) + ' ' + point(to);
}

/** Place a direction chevron on the midpoint of a visible length of trail. */
function trailArrow(from: AreaPoint, to: AreaPoint): string | undefined {
  const dx = (to.x - from.x) * 8;
  const dy = (to.y - from.y) * 4.2;
  if (Math.abs(dx) < 120 && Math.abs(dy) < 68) return undefined;
  const norm = Math.hypot(dx * 1.5, dy * .8325);
  const ux = dx * 1.5 / norm;
  const uy = dy * .8325 / norm;
  const x = (from.x + to.x) * 4;
  const y = from.y * 4.2 + dy * .57875;
  return `M${x-ux*3-uy*4} ${y-uy*3+ux*4} L${x+ux*3} ${y+uy*3} ${x-ux*3+uy*4} ${y-uy*3-ux*4}`;
}

/** Position selectable lanes between their encounter and the next shared point. */
export function outdoorRouteLayout(originals: readonly AreaMapNode[], bridge: boolean, { exit = OUTDOOR_AREA_EXIT, cacheX = 50 }: { exit?: AreaPoint; cacheX?: number } = {}): OutdoorLayout {
  const battles = originals.filter(node => node.kind === 'battle');
  const edges: OutdoorEdge[] = [];
  const placed = new Map<string, AreaMapNode>();
  const entry = {x:50,y:93};
  const add = (id: string, a: AreaPoint, z: AreaPoint, room?: AreaMapNode) =>
    edges.push({id,path:trail(a,z),from:a,target:z,arrow:trailArrow(a,z),room});
  if (battles[0]) add('arrival', entry, battles[0]);
  for (const [i, battle] of battles.entries()) {
    const next = battles[i+1] ?? exit;
    const rooms = originals.filter(node => node.battle === battle.battle && (node.kind === 'curio' || node.kind === 'building'));
    const cache = rooms.find(node => node.id === VAULT_CACHE_ID);
    const rest = rooms.find(node => node.room === CAMPFIRE_ROOM);
    const shop = rooms.find(node => node.room !== undefined && isSharedServiceRoom(node.room));
    const choices = rooms.filter(node => node !== cache && node !== rest && node !== shop).sort((a,b) => a.x - b.x);
    const hasBridgeDeck = bridge && i === battles.length - 1;
    const start = hasBridgeDeck ? {x:50,y:45} : battle;
    const center = choices.find(node => node.room === CENTER_OUTDOOR_CURIO);
    const sideChoices = choices.filter(node => node !== center);
    // Split optional branches across both sides of the bridge's centerline.
    const bridgeLeftCount = Math.ceil(sideChoices.length / 2);
    const span = start.y - next.y;
    if (hasBridgeDeck) add('crossing-'+i,battle,start);
    // Shared stops are on the exit corridor, never alternate destinations.
    const cacheNode = cache && { ...cache, x:cacheX, y:next.y + span*(rest ? .12 : .2) };
    const restNode = rest && { ...rest, x:50, y:next.y + span*(cache ? .4 : .25) };
    const rejoin = restNode ?? cacheNode ?? next;
    if (restNode) placed.set(restNode.id, restNode);
    if (cacheNode) placed.set(cacheNode.id, cacheNode);
    // Guards share one flat row (Sam, 2026-12-06), so every lane reads as stop-per-row.
    const guardRow = Math.min(start.y - 3, next.y + span * (rest ? .82 : .73));
    // The straight middle lane may guard its shared stop (v88); its Skirmish sits on that row too.
    const corridorStop = restNode ?? cacheNode;
    const directGuard = !center && corridorStop && originals.find(n => n.kind === 'skirmish' && n.battle === battle.battle && n.room === corridorStop.room);
    if (directGuard) {
      const guardStop = { ...directGuard, x: start.x, y: guardRow };
      placed.set(guardStop.id, guardStop);
      add('direct-'+i,start,guardStop,corridorStop);
      add('direct-reward-'+i,guardStop,rejoin,corridorStop);
    } else if (!center) add('direct-'+i,start,rejoin);
    if (restNode) add('shared-rest-'+i,restNode,cacheNode ?? next);
    if (shop) {
      const stall = { ...shop, x: hasBridgeDeck && sideChoices.length % 2 === 0 ? 23 : 77,
        y: next.y + span * .16 };
      placed.set(shop.id, stall);
      add('visit-shop-' + i, rejoin === next ? start : rejoin, stall, stall);
      add('shop-exit-' + i, stall, next, stall);
    }
    if (cacheNode) add('onward-'+i,cacheNode,next);
    for (const [index, node] of choices.entries()) {
      const near = center && index < choices.indexOf(center);
      const sideRank = center ? near ? index : choices.length - 1 - index : 0;
      const sideIndex = sideChoices.indexOf(node);
      const bridgeX = sideIndex < bridgeLeftCount ? 14 + 17 * sideIndex : 86 - 17 * (sideChoices.length - 1 - sideIndex);
      const x = node === center ? 50 : hasBridgeDeck ? bridgeX : center ? (near ? 14 + sideRank * 17 : 86 - sideRank * 17)
        : choices.length === 1 ? (start.x < 50 ? 72 : 28) : 14 + 72 * index / (choices.length - 1);
      const guard = originals.find(n => n.kind === 'skirmish' && n.battle === node.battle && n.room === node.room);
      const margin = choices.length > 3 && index % 2 === 0 ? .08 : 0;
      const room = {...node,x,y:next.y + span * (node === center ? rest ? .7 : .52 : (rest ? .55 : cache ? .42 : .35) + margin)};
      const laneOffset = Math.sign(start.x - x) * Math.min(5, Math.abs(start.x - x) * .22);
      const guardY = guardRow;
      const encounter = guard ? {...guard,x:x + laneOffset,y:guardY} : undefined;
      placed.set(room.id, room);
      if (encounter) placed.set(encounter.id, encounter);
      add('choose-'+node.id,start,encounter ?? room,node);
      if (encounter) add('reward-'+node.id,encounter,room,node);
      add('rejoin-'+node.id,room,rejoin,node);
    }
  }
  return {nodes: originals.map(node => placed.get(node.id) ?? node),edges};
}
