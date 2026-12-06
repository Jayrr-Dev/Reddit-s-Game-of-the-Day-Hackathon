import type { AreaPoint } from './areaMap.ts';

// --- NEXT STOPS ---
type RouteLink = { id: string; from?: AreaPoint; target?: AreaPoint };
/** The lookup key for a point on the map. */
export const pointKey = ({ x, y }: AreaPoint) => x + ':' + y;

/**
 * Walks the map's roads forward from where the player stands and stops at the first
 * unvisited stop on each road. Visited stops and bare junctions are walked through.
 * Returns each of those first stops (as an "x:y" key) with the road ids that lead to it.
 */
export function nextStops(edges: readonly RouteLink[], start: AreaPoint, unvisited: readonly AreaPoint[]) {
  const blocking = new Set(unvisited.map(pointKey));
  const outgoing = new Map<string, { id: string; to: string }[]>();
  for (const edge of edges) {
    if (!edge.from || !edge.target) continue;
    const list = outgoing.get(pointKey(edge.from)) ?? [];
    list.push({ id: edge.id, to: pointKey(edge.target) });
    outgoing.set(pointKey(edge.from), list);
  }
  const stops = new Map<string, readonly string[]>();
  const queue: { at: string; path: readonly string[] }[] = [{ at: pointKey(start), path: [] }];
  const seen = new Set([pointKey(start)]);
  for (const { at, path } of queue) {
    for (const edge of outgoing.get(at) ?? []) {
      if (seen.has(edge.to)) continue;
      seen.add(edge.to);
      const route = [...path, edge.id];
      if (blocking.has(edge.to)) stops.set(edge.to, route);
      else queue.push({ at: edge.to, path: route });
    }
  }
  return stops;
}
