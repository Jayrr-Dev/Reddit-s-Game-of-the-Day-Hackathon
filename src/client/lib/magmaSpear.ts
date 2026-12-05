// MAGMA SPEAR (PRESENTATION RULES)
// Pure flight math for Wraith's Flamelance: the spear winds back, hurls forward
// (accelerating) onto the first target, freezes for a beat on every pierce (hit-stop),
// flies straight on to each later target, and coasts past the last one as it burns out.

export const MAGMA_SPEAR_CARD = 'wraithFlamelance';
/** Release flight to the first target; the engine's damage frame lands on the same beat. */
export const MAGMA_SPEAR_FLIGHT_MS = 420;
/** The pull-back before the throw, and how far back it draws. */
const WINDUP_MS = 120;
const WINDUP_PX = 36;
/** The freeze on each pierce, so every hit lands with weight. */
const HIT_STOP_MS = 70;
/** How long the spear keeps flying past its last target before it is gone. */
const OVERSHOOT_MS = 300;

export type SpearPoint = { x: number; y: number };
export type SpearHit = { point: SpearPoint; atMs: number };
/** A pose on the flight: where the spear is at `atMs`, its heading, and the easing into the next pose. */
export type SpearPose = SpearPoint & { atMs: number; angleDeg: number; easing: string };
export type SpearPlan = { poses: SpearPose[]; durationMs: number; hits: SpearHit[]; path: SpearPoint[] };

// --- HELPERS ---
const distanceBetween = (a: SpearPoint, b: SpearPoint) => Math.hypot(b.x - a.x, b.y - a.y);
const headingOf = (a: SpearPoint, b: SpearPoint) => Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
const stepAlong = (from: SpearPoint, angleDeg: number, px: number): SpearPoint => ({
  x: from.x + Math.cos(angleDeg * Math.PI / 180) * px, y: from.y + Math.sin(angleDeg * Math.PI / 180) * px,
});
/** Eases: a throw that keeps speeding up, a steady cruise, and a coast that slows. */
const THROW = 'cubic-bezier(.55, 0, .9, .5)';
const CRUISE = 'cubic-bezier(.3, 0, .7, 1)';
const COAST = 'cubic-bezier(.1, .6, .4, 1)';

/**
 * Plan the throw through `targets` in hit order. The first hit lands exactly at `flightMs`
 * (the engine's damage frame); later legs keep the throw's average speed. Null with no targets.
 */
export function planMagmaSpear(from: SpearPoint, targets: readonly SpearPoint[], flightMs: number): SpearPlan | null {
  const first = targets[0];
  if (!first) return null;
  const throwMs = Math.max(60, flightMs - WINDUP_MS);
  const pxPerMs = Math.max(1, distanceBetween(from, first)) / throwMs;
  const opening = headingOf(from, first);
  const poses: SpearPose[] = [
    { ...from, atMs: 0, angleDeg: opening, easing: 'ease-out' },
    { ...stepAlong(from, opening, -WINDUP_PX), atMs: WINDUP_MS, angleDeg: opening, easing: THROW },
  ];
  const hits: SpearHit[] = [];
  let clock = WINDUP_MS;
  let previous = from;
  targets.forEach((point, index) => {
    const incoming = headingOf(previous, point);
    clock += index === 0 ? throwMs : distanceBetween(previous, point) / pxPerMs;
    hits.push({ point, atMs: clock });
    const next = targets[index + 1];
    const outgoing = next ? headingOf(point, next) : incoming;
    // HIT-STOP: frozen on the target, then it turns onto the next straight leg.
    poses.push({ ...point, atMs: clock, angleDeg: incoming, easing: 'step-end' });
    clock += HIT_STOP_MS;
    poses.push({ ...point, atMs: clock, angleDeg: outgoing, easing: next ? CRUISE : COAST });
    previous = point;
  });
  const lastHeading = poses.at(-1)!.angleDeg;
  const exit = stepAlong(previous, lastHeading, pxPerMs * OVERSHOOT_MS * .7);
  clock += OVERSHOOT_MS;
  poses.push({ ...exit, atMs: clock, angleDeg: lastHeading, easing: 'linear' });
  return { poses, durationMs: clock, hits, path: [from, ...targets, exit] };
}
