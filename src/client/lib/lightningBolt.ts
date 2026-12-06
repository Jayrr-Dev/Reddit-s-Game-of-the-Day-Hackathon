// ===================================================================
// LIGHTNING BOLT (pure geometry)
// Builds a forked lightning bolt between two points the way real bolts
// look: MIDPOINT DISPLACEMENT bends a straight line into a jagged
// channel (each split nudges the midpoint sideways, a little less at
// every level, so big kinks hold small kinks), and BRANCHES split off
// the main channel at random points, thinner, shorter and angled away.
// The view re-rolls the bolt every few frames so it crackles.
// ===================================================================

// --- TYPES ---
export type BoltPoint = { x: number; y: number };
/** A bolt: its main channel and the forks that split off it. */
export type Bolt = { main: string; branches: string[] };

// --- CONSTANTS ---
/** How far the first split may bend, as a share of the bolt's length. */
const MAIN_ROUGHNESS = 0.14;
/** How much of the bend each finer level keeps (over a half keeps small kinks sharp). */
const KINK_DECAY = 0.62;
/** Levels of splitting for the main channel (2^6 = 64 segments). */
const MAIN_DEPTH = 6;
/** Levels of splitting for a fork (shorter, so fewer). */
const BRANCH_DEPTH = 4;
/** How many forks split off the main channel. */
const BRANCH_COUNT = 7;

// --- HELPERS ---
/** Bends the line from `a` to `b` into a jagged channel (midpoint displacement). */
const displace = (a: BoltPoint, b: BoltPoint, roughness: number, depth: number, random: () => number): BoltPoint[] => {
  let points = [a, b];
  let offset = Math.hypot(b.x - a.x, b.y - a.y) * roughness;
  for (let level = 0; level < depth; level++) {
    points = points.flatMap((point, i) => {
      const next = points[i + 1];
      if (!next) return [point];
      // Push the midpoint sideways (perpendicular to this segment).
      const dx = next.x - point.x;
      const dy = next.y - point.y;
      const length = Math.hypot(dx, dy) || 1;
      const shift = (random() * 2 - 1) * offset;
      const mid = { x: (point.x + next.x) / 2 - (dy / length) * shift, y: (point.y + next.y) / 2 + (dx / length) * shift };
      return [point, mid];
    });
    offset *= KINK_DECAY;
  }
  return points;
};

/** An SVG path through the points. */
const pathOf = (points: readonly BoltPoint[]): string =>
  points.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('');

// --- BUILDER ---
/** A fresh jagged bolt from `from` to `to`, with forks (call again to re-roll it). */
export const buildBolt = (from: BoltPoint, to: BoltPoint, random: () => number = Math.random): Bolt => {
  const main = displace(from, to, MAIN_ROUGHNESS, MAIN_DEPTH, random);
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  const heading = Math.atan2(to.y - from.y, to.x - from.x);
  const branches = Array.from({ length: BRANCH_COUNT }, () => {
    // Forks start along the middle of the channel and lean forward, away from it.
    const start = main[Math.floor((0.12 + random() * 0.76) * (main.length - 1))]!;
    const angle = heading + (random() < 0.5 ? -1 : 1) * (0.35 + random() * 0.7);
    const reach = length * (0.1 + random() * 0.22);
    const end = { x: start.x + Math.cos(angle) * reach, y: start.y + Math.sin(angle) * reach };
    return pathOf(displace(start, end, 0.18, BRANCH_DEPTH, random));
  });
  return { main: pathOf(main), branches };
};
