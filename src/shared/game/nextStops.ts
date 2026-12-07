import type { AreaPoint } from './areaMap.ts';

// --- TYPES ---
/** A one-way road on an area map, from one point to the next. */
export type RouteLink = { id: string; from?: AreaPoint | undefined; target?: AreaPoint | undefined };
/** What lies forward of the player: the stops they can enter now, and every stop still down the road. */
export type RouteReach = {
  /** Stops enterable now ("x:y" key), each with the road ids that lead there. */
  next: Map<string, readonly string[]>;
  /** Every unvisited stop still reachable going forward, including the next ones. */
  ahead: Set<string>;
};

/** The lookup key for a point on the map. */
export const pointKey = ({ x, y }: AreaPoint) => x + ':' + y;

// --- ROAD WALKING ---
/** Outgoing roads per point key. */
function outgoingRoads(roads: readonly RouteLink[]) {
  const outgoing = new Map<string, { id: string; to: string }[]>();
  for (const road of roads) {
    if (!road.from || !road.target) continue;
    const from = pointKey(road.from);
    outgoing.set(from, [...outgoing.get(from) ?? [], { id: road.id, to: pointKey(road.target) }]);
  }
  return outgoing;
}

/**
 * Walks forward from one point. Points in `blocking` are reached but not walked past;
 * returns each reached point with the first road path that got there.
 */
function walkForward(outgoing: ReturnType<typeof outgoingRoads>, start: string, blocking: ReadonlySet<string>) {
  const reached = new Map<string, readonly string[]>();
  const queue: { at: string; path: readonly string[] }[] = [{ at: start, path: [] }];
  for (const { at, path } of queue) {
    for (const road of outgoing.get(at) ?? []) {
      if (road.to === start || reached.has(road.to)) continue;
      const route = [...path, road.id];
      reached.set(road.to, route);
      if (!blocking.has(road.to)) queue.push({ at: road.to, path: route });
    }
  }
  return reached;
}

// --- NEXT STOPS ---
/**
 * THE ONE RULE for area maps: only roads leading forward from where the player stands count.
 * Walks forward from `from` (the player's current stop) and stops at the first unvisited stop on each road;
 * bare junctions and already visited stops are walked through. Roads behind the player, or branches the
 * player walked past, are never followed, so a stop on another branch can't be entered.
 * A stop that another next stop also leads to is a later stop: it waits until that one is done.
 */
export function nextStops(roads: readonly RouteLink[], from: AreaPoint, unvisited: readonly AreaPoint[]): RouteReach {
  const outgoing = outgoingRoads(roads);
  const stops = new Set(unvisited.map(pointKey));
  const start = pointKey(from);
  const ahead = new Set([...walkForward(outgoing, start, new Set()).keys()].filter(key => stops.has(key)));
  const firstOnRoad = [...walkForward(outgoing, start, stops)].filter(([key]) => stops.has(key));
  // A candidate that another candidate leads to waits behind it.
  const behindOther = (key: string) => firstOnRoad.some(([other]) => other !== key && walkForward(outgoing, other, new Set()).has(key));
  return { next: new Map(firstOnRoad.filter(([key]) => !behindOther(key))), ahead };
}
