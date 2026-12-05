// MAGMA SPEAR (PRESENTATION RULES)
// Pure flight math for Wraith's Flamelance: an obsidian spear that flies at one steady
// speed, pierces every target in line, and keeps going a little before it burns out.

export const MAGMA_SPEAR_CARD = 'wraithFlamelance';
/** Release flight to the first target; the engine's damage frame lands on the same beat. */
export const MAGMA_SPEAR_FLIGHT_MS = 420;
/** How long the spear keeps flying past its last target before it is gone. */
const OVERSHOOT_MS = 260;

export type SpearPoint = { x: number; y: number };
export type SpearHit = { point: SpearPoint; atMs: number };
export type SpearPlan = { angleDeg: number; travelPx: number; durationMs: number; hits: SpearHit[] };

// --- HELPERS ---
const distanceBetween = (a: SpearPoint, b: SpearPoint) => Math.hypot(b.x - a.x, b.y - a.y);

/**
 * Plan the throw: aim at the nearest target, reach it exactly at `flightMs`, then hold that
 * speed so each later target is hit when the tip passes it. Returns null with no targets.
 */
export function planMagmaSpear(from: SpearPoint, targets: readonly SpearPoint[], flightMs: number): SpearPlan | null {
  const ordered = [...targets].sort((a, b) => distanceBetween(from, a) - distanceBetween(from, b));
  const first = ordered[0];
  const last = ordered.at(-1);
  if (!first || !last) return null;
  const firstDistance = Math.max(1, distanceBetween(from, first));
  const pxPerMs = firstDistance / Math.max(1, flightMs);
  const travelPx = distanceBetween(from, last) + pxPerMs * OVERSHOOT_MS;
  return {
    angleDeg: Math.atan2(first.y - from.y, first.x - from.x) * 180 / Math.PI,
    travelPx,
    durationMs: travelPx / pxPerMs,
    hits: ordered.map(point => ({ point, atMs: distanceBetween(from, point) / pxPerMs })),
  };
}
