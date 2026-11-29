// ===================================================================
// FROST TINT (DATA + PURE MATH)
// A frozen unit's sprite turns bluer with every Frost stack. The look
// is one SVG colour matrix, blended from "no change" (identity) toward
// "ice" (the sprite's brightness re-coloured in the Frost tone) by how
// many stacks it holds. One formula covers every level, so there is
// no per-level colour table. Drawn by FrostTintFilter (HeroOnField).
// ===================================================================

// --- TUNING ---
/** Stacks at which the tint reaches full strength (Frost Bolt lays 2). */
export const FROST_TINT_FULL_STACKS = 6;
/**
 * The most of the ice look ever mixed in, so even a fully frozen unit
 * keeps a little of its own colour and stays readable.
 */
const FROST_TINT_MAX_MIX = 0.7;
/**
 * The Frost tone as 0-1 RGB. Mirrors --color-frost (#8fd8ff) in
 * index.css: an SVG matrix needs numbers, not a CSS variable.
 */
const FROST_TONE_RGB = [0x8f / 255, 0xd8 / 255, 0xff / 255] as const;
/** Rec. 709 luminance weights: how bright each channel looks. */
const LUMINANCE_WEIGHTS = [0.2126, 0.7152, 0.0722] as const;
/** Lifts the ice look a touch so frozen sprites do not go muddy. */
const FROST_BRIGHTNESS_LIFT = 1.1;

// --- STRENGTH ---
/** How strong the tint is for a stack count: 0 (none) to 1 (full), linear. */
export const frostTintStrength = (stacks: number): number =>
  Math.min(1, Math.max(0, stacks) / FROST_TINT_FULL_STACKS);

// --- FILTER ID & STYLE ---
/** The SVG filter's element id for a unit (unique per uid on the field). */
export const frostFilterIdOf = (uid: number): string => `frost-tint-${uid}`;

/** The CSS that points a sprite at its unit's Frost filter (none at 0 Frost). */
export const frostTintStyleOf = (uid: number, stacks: number): { filter: string } | undefined =>
  stacks > 0 ? { filter: `url(#${frostFilterIdOf(uid)})` } : undefined;

// --- MATRIX ---
/** The identity 4x5 feColorMatrix: leaves every pixel as it is. */
const IDENTITY_MATRIX = [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0] as const;

/** The full ice matrix: each output channel = brightness x Frost tone. */
const ICE_MATRIX: readonly number[] = [
  ...FROST_TONE_RGB.flatMap((tone) => [...LUMINANCE_WEIGHTS.map((weight) => weight * tone * FROST_BRIGHTNESS_LIFT), 0, 0]),
  0, 0, 0, 1, 0,
];

/**
 * The feColorMatrix values for a stack count: identity blended toward
 * the ice matrix by strength x max mix. 0 stacks returns the identity.
 */
export const frostTintMatrix = (stacks: number): number[] => {
  const mix = frostTintStrength(stacks) * FROST_TINT_MAX_MIX;
  return IDENTITY_MATRIX.map((identity, i) => identity + ((ICE_MATRIX[i] ?? identity) - identity) * mix);
};
