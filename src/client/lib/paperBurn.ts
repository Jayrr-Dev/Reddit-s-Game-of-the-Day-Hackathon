// ===================================================================
// PAPER BURN (pure field maths)
// The standard dissolve technique from game shaders, done on a small
// grid: every cell gets a BURN TIME from fractal noise plus where fire
// starts (the middle, for a hole, and the edges, so the rim chars
// first). A threshold sweeps up over time. Cells under it are gone;
// a thin band just above it is the glowing ember line; a wider band
// above that is scorched brown to black. (Refs: Sam's two burning-paper
// photos; noise-threshold dissolve with an emissive edge band.)
// ===================================================================

// --- TYPES ---
/** A burn field: one burn time (0 = first to go, ~1 = last) per cell, row by row. */
export type BurnField = { width: number; height: number; times: Float32Array };

// --- CONSTANTS ---
/** How much noise roughens the burn front (the rest is where fire starts). */
const NOISE_SHARE = 0.42;
/** Edges catch a little later than the middle hole, so both read. */
const EDGE_LAG = 0.12;

// --- NOISE ---
/** A stable pseudo-random value in [0, 1) for a lattice point. */
const hash = (x: number, y: number, seed: number): number => {
  const h = Math.imul(x * 374761393 + y * 668265263 + seed * 2147483647, 1274126177) >>> 0;
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
};

/** Smooth value noise at (x, y). */
const valueNoise = (x: number, y: number, seed: number): number => {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const top = hash(x0, y0, seed) + (hash(x0 + 1, y0, seed) - hash(x0, y0, seed)) * sx;
  const bottom = hash(x0, y0 + 1, seed) + (hash(x0 + 1, y0 + 1, seed) - hash(x0, y0 + 1, seed)) * sx;
  return top + (bottom - top) * sy;
};

/** Fractal noise: four octaves, each finer and fainter, for ragged paper-like fronts. */
const fbm = (x: number, y: number, seed: number): number => {
  let sum = 0;
  let amplitude = 0.5;
  let frequency = 1;
  for (let octave = 0; octave < 4; octave++) {
    sum += amplitude * valueNoise(x * frequency, y * frequency, seed + octave);
    amplitude /= 2;
    frequency *= 2;
  }
  return sum / 0.9375;
};

// --- FIELD ---
/** Burn times for a card `width` x `height` cells; `seed` varies the tear. */
export const buildBurnField = (width: number, height: number, seed: number): BurnField => {
  const times = new Float32Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const u = x / (width - 1);
      const v = y / (height - 1);
      // Fire starts in the middle (a hole) and at the edges (charred rim).
      const fromMiddle = Math.hypot((u - 0.5) / 0.5, (v - 0.55) / 0.5) / Math.SQRT2;
      const fromEdge = 1 - Math.min(u, 1 - u, v, 1 - v) * 2 + EDGE_LAG;
      const start = Math.min(fromMiddle, 1.15 - fromEdge * 0.9);
      const noise = fbm(u * 5, v * 7, seed);
      times[y * width + x] = start * (1 - NOISE_SHARE) + noise * NOISE_SHARE;
    }
  }
  return { width, height, times };
};
