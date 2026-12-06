import type { AreaPoint } from './areaMap.ts';

// --- NEXT STOPS ---
type RouteLink = { id: string; from?: AreaPoint; target?: AreaPoint };
/** The lookup key for a point on the map. */
export const pointKey = ({ x, y }: AreaPoint) => x + ':' + y;

/**
 * Walks the map's roads forward from every point the player has been and stops at the first
 * unvisited stop on each road. Visited stops and bare junctions are walked through.
 * A stop that another still-open stop also leads to is a later stop: it waits until those are done.
 * Returns each next stop (as an "x:y" key) with the road ids that lead to it.
 */
export function nextStops(edges: readonly RouteLink[], starts: readonly AreaPoint[], unvisited: readonly AreaPoint[], open: readonly AreaPoint[] = unvisited) {
  const blocking = new Set(unvisited.map(pointKey));
  const openKeys = new Set(open.map(pointKey));
  const outgoing = new Map<string, { id: string; to: string }[]>();
  const waiting = new Set<string>();
  for (const edge of edges) {
    if (!edge.from || !edge.target) continue;
    const from = pointKey(edge.from);
    if (openKeys.has(from)) waiting.add(pointKey(edge.target));
    const list = outgoing.get(from) ?? [];
    list.push({ id: edge.id, to: pointKey(edge.target) });
    outgoing.set(from, list);
  }
  const stops = new Map<string, readonly string[]>();
  const queue: { at: string; path: readonly string[] }[] = starts.map(start => ({ at: pointKey(start), path: [] }));
  const seen = new Set(queue.map(({ at }) => at));
  for (const { at, path } of queue) {
    for (const edge of outgoing.get(at) ?? []) {
      if (seen.has(edge.to)) continue;
      seen.add(edge.to);
      const route = [...path, edge.id];
      if (!blocking.has(edge.to)) queue.push({ at: edge.to, path: route });
      else if (!waiting.has(edge.to)) stops.set(edge.to, route);
    }
  }
  return stops;
}
