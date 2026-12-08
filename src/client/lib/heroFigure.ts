// ===================================================================
// HERO FIGURE GEOMETRY
// Proportions of the hero drawings, shared by the drawing itself
// (HeroFigure) and the battlefield layout that fits and anchors it.
// ===================================================================

import type { HeroSize } from '../../shared/game/types';

// --- CONSTANTS ---
/** Body width in viewBox units per hero size (height stays BODY_HEIGHT). */
export const BODY_WIDTH: Record<HeroSize, number> = { 1: 60, 1.5: 85, 2: 110, 3: 150 };
/** Height of the drawing in viewBox units. */
export const BODY_HEIGHT = 100;
/** Intrinsic viewport of the Angel Assassin wing rig. */
export const ASSASSIN_ART = { width: 488, height: 650 } as const;

// Sway reads more strongly on lean figures; broad figures keep the full motion.
const SLIM_FIGURE_ASPECT = 0.6;
const FULL_SWAY_ASPECT = 0.85;
const SLIM_SWAY_SCALE = 0.45;

// --- HELPERS ---
/** Width / height of a hero's drawing, for laying it out. */
export const figureAspect = (size: HeroSize): number =>
  BODY_WIDTH[size] / BODY_HEIGHT;

/** Scale idle travel, tilt and bob by visible silhouette, not battlefield footprint. */
export const idleSwayScaleOf = (size: HeroSize, visible?: {width: number; height: number}): number => {
  const aspect = visible ? visible.width / visible.height : figureAspect(size);
  const blend = Math.max(0, Math.min(1, (aspect - SLIM_FIGURE_ASPECT) / (FULL_SWAY_ASPECT - SLIM_FIGURE_ASPECT)));
  return SLIM_SWAY_SCALE + blend * (1 - SLIM_SWAY_SCALE);
};

/**
 * Helmet radius in viewBox units (bigger heroes, bigger heads). Kept a
 * little small for the body, so heroes stand tall like armoured
 * knights, but not so small that the headgear stops reading.
 */
export const headRadiusOf = (size: HeroSize): number => 8.5 + size * 1.7;

/** Helmet centre height in viewBox units. */
export const headCentreOf = (size: HeroSize): number =>
  30 - headRadiusOf(size) * 0.6;

/** How far down the drawing (0..1) the top of the helmet sits. */
export const headTopShare = (size: HeroSize): number =>
  (headCentreOf(size) - headRadiusOf(size)) / BODY_HEIGHT;
