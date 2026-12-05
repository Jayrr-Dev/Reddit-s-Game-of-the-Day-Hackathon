// MAGMA SPEAR (PRESENTATION RULES)
// Pure flight math for Wraith's Flamelance: an obsidian spear that flies at one steady
// speed in straight lines, from the villain through each target in hit order, and
// keeps going a little past the last one before it burns out.

export const MAGMA_SPEAR_CARD = 'wraithFlamelance';
/** Release flight to the first target; the engine's damage frame lands on the same beat. */
export const MAGMA_SPEAR_FLIGHT_MS = 420;
/** How long the spear keeps flying past its last target before it is gone. */
const OVERSHOOT_MS = 260;

export type SpearPoint = { x: number; y: number };
export type SpearHit = { point: SpearPoint; atMs: number };
/** A corner of the flight path: where the spear is at `atMs`, and the heading it leaves on. */
export type SpearWaypoint = SpearPoint & { atMs: number; angleDeg: number };
export type SpearPlan = { waypoints: SpearWaypoint[]; durationMs: number; hits: SpearHit[] };

// --- HELPERS ---
const distanceBetween = (a: SpearPoint, b: SpearPoint) => Math.hypot(b.x - a.x, b.y - a.y);
const headingOf = (a: SpearPoint, b: SpearPoint) => Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;

/**
 * Plan the throw: reach the first target exactly at `flightMs`, then hold that speed along
 * straight segments through every later target (in the given hit order). Null with no targets.
 */
export function planMagmaSpear(from: SpearPoint, targets: readonly SpearPoint[], flightMs: number): SpearPlan | null {
  const first = targets[0];
  if (!first) return null;
  const pxPerMs = Math.max(1, distanceBetween(from, first)) / Math.max(1, flightMs);
  const corners = [from, ...targets];
  // EXIT: carry on along the last segment's heading, then fade out.
  const last = corners.at(-1)!;
  const outHeading = headingOf(corners.at(-2)!, last) * Math.PI / 180;
  const exit = { x: last.x + Math.cos(outHeading) * pxPerMs * OVERSHOOT_MS, y: last.y + Math.sin(outHeading) * pxPerMs * OVERSHOOT_MS };
  const path = [...corners, exit];
  let elapsed = 0;
  const waypoints = path.map((point, index): SpearWaypoint => {
    if (index > 0) elapsed += distanceBetween(path[index - 1]!, point) / pxPerMs;
    const next = path[index + 1];
    return { ...point, atMs: elapsed, angleDeg: next ? headingOf(point, next) : headingOf(path[index - 1]!, point) };
  });
  return {
    waypoints,
    durationMs: elapsed,
    hits: waypoints.slice(1, -1).map(({ x, y, atMs }) => ({ point: { x, y }, atMs })),
  };
}
