import type { AreaPoint } from './areaMap.ts';

type RouteLink = { id: string; from?: AreaPoint; target?: AreaPoint };
const key = ({ x, y }: AreaPoint) => x + ':' + y;

/** Keep the connected route through recorded stops, ending exactly at the current one. */
export function routeSoFar(edges: readonly RouteLink[], start: AreaPoint, stops: readonly AreaPoint[]): Set<string> {
  const outgoing = new Map<string, { id: string; to: string }[]>();
  for (const edge of edges) {
    if (!edge.from || !edge.target) continue;
    const from = key(edge.from);
    const next = outgoing.get(from) ?? [];
    next.push({ id: edge.id, to: key(edge.target) });
    outgoing.set(from, next);
  }
  const find = (from: string, to: string): readonly string[] | undefined => {
    const queue: { at: string; path: readonly string[] }[] = [{ at: from, path: [] }];
    const seen = new Set([from]);
    for (const { at, path } of queue) {
      if (at === to) return path;
      for (const edge of outgoing.get(at) ?? []) {
        if (seen.has(edge.to)) continue;
        seen.add(edge.to);
        queue.push({ at: edge.to, path: [...path, edge.id] });
      }
    }
    return undefined;
  };
  const traced = new Set<string>();
  const entry = key(start);
  let at = entry;
  for (const stop of stops) {
    const next = key(stop);
    // A stop recorded after one further up its own lane (a guard listed after
    // its Curio) is already behind the player: light that stretch and stay put.
    // Retracing it from the entry would light roads never walked (optional
    // Sieges and lanes of earlier fights).
    const behind = find(at, next) ? undefined : find(next, at);
    if (behind) {
      for (const id of behind) traced.add(id);
      continue;
    }
    const leg = find(at, next) ?? find(entry, next);
    if (!leg) continue;
    for (const id of leg) traced.add(id);
    at = next;
  }
  return traced;
}
