// --- PIN SPACING ---
// Free-placed maps (cities, chambers, fixed stops) can drop two pins on top of each other,
// e.g. a stop right under the Exit door. This pass nudges later pins until every pin and
// label has room, without moving the first pin of a clash (Sam, 2026-12-06).
import type { AreaMapNode, AreaPoint } from './areaMap.ts';

/** Two pins clash when they are closer than this, in map percent (icon width; icon plus label height). */
export const PIN_CLEARANCE = { x: 6, y: 9 } as const;
const MAP_TOP = 4;
const MAP_BOTTOM = 92;

/** True when two pins would overlap on screen. */
export function pinsClash(a: AreaPoint, b: AreaPoint): boolean {
  return Math.abs(a.x - b.x) < PIN_CLEARANCE.x && Math.abs(a.y - b.y) < PIN_CLEARANCE.y;
}

/** Moves one pin up or down to the nearest height where it clashes with nothing; it stays put if the column is full. */
function nudgeClear(node: AreaMapNode, taken: readonly AreaPoint[]): AreaMapNode {
  // Search outward one percent at a time (0, +1, -1, +2, -2, ...), so the pin moves as little as possible.
  for (let distance = 0; distance <= MAP_BOTTOM - MAP_TOP; distance++) {
    for (const y of distance ? [node.y + distance, node.y - distance] : [node.y]) {
      if (y < MAP_TOP || y > MAP_BOTTOM) continue;
      if (!taken.some(other => pinsClash({ x: node.x, y }, other))) return y === node.y ? node : { ...node, y };
    }
  }
  return node;
}

/** Spaces pins in order, keeping fixed points (Exit, entrance) where they are. */
export function spacePins(nodes: readonly AreaMapNode[], fixed: readonly AreaPoint[] = []): AreaMapNode[] {
  const taken: AreaPoint[] = [...fixed];
  return nodes.map(node => {
    const spaced = nudgeClear(node, taken);
    taken.push(spaced);
    return spaced;
  });
}
