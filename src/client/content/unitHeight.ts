import type { HeroId } from '../../shared/game/heroes.ts';

export type UnitHeight = Readonly<{ feet: number; inches: number }>;

/** Ground and anatomical crown positions in the same coordinate system as every authored pose. */
export type UnitHeightArt = Readonly<{
  canvasHeight: number;
  /** Omit only for a square authored canvas. */
  canvasWidth?: number;
  soleY: number;
  crownY: number;
}>;

export type UnitHeightCalibration = Readonly<{ height: UnitHeight; art: UnitHeightArt }>;

/**
 * Presentation reference only, not a canonical height for the Squire.
 * Measurements are from the standing (leftmost) Lowlands Squire atlas tile.
 * Its field sprite uses 106% of the standard humanoid box height.
 */
export const UNIT_HEIGHT_REFERENCE = {
  heroId: 'squire',
  heightInches: 72,
  art: { canvasWidth: 632, canvasHeight: 624, soleY: 605, crownY: 57 },
  boxHeightMultiplier: 1.06,
} as const;

/** Only opt in with an explicit height and a measured, shared idle/action frame canvas. */
const UNIT_HEIGHTS: Readonly<Partial<Record<HeroId, UnitHeightCalibration>>> = {
};

export const unitHeightOf = (heroId: HeroId): UnitHeightCalibration | undefined =>
  Object.hasOwn(UNIT_HEIGHTS, heroId) ? UNIT_HEIGHTS[heroId] : undefined;

export function heightInchesOf({ feet, inches }: UnitHeight): number | undefined {
  if (!Number.isSafeInteger(feet) || feet < 0 || !Number.isFinite(inches) || inches < 0 || inches >= 12) return undefined;
  const total = feet * 12 + inches;
  return total > 0 && total <= Number.MAX_SAFE_INTEGER ? total : undefined;
}

/** Measure the neutral anatomy, not padding or visible effects, and reuse this share across every pose. */
export function bodyHeightShare({ canvasHeight, soleY, crownY }: UnitHeightArt): number {
  if (!Number.isFinite(canvasHeight) || canvasHeight <= 0 ||
    !Number.isFinite(soleY) || !Number.isFinite(crownY) ||
    crownY < 0 || soleY > canvasHeight || soleY <= crownY) return 0;
  return (soleY - crownY) / canvasHeight;
}

export const artSoleOffsetShare = (art: UnitHeightArt): number =>
  bodyHeightShare(art) ? (art.canvasHeight - art.soleY) / art.canvasHeight : 0;

export const REFERENCE_BODY_HEIGHT_SHARE =
  bodyHeightShare(UNIT_HEIGHT_REFERENCE.art) * UNIT_HEIGHT_REFERENCE.boxHeightMultiplier;

/** Apply this once to the common same-lane box, never to a per-frame opaque bounding box. */
export function calibratedHeightScale(calibration: UnitHeightCalibration, legacyScale = 1): number {
  const height = heightInchesOf(calibration.height);
  const share = bodyHeightShare(calibration.art);
  return height === undefined || share <= 0
    ? legacyScale
    : height / UNIT_HEIGHT_REFERENCE.heightInches * REFERENCE_BODY_HEIGHT_SHARE / share;
}

export function unitHeightScaleOf(heroId: HeroId, legacyScale = 1): number {
  const calibration = unitHeightOf(heroId);
  return calibration ? calibratedHeightScale(calibration, legacyScale) : legacyScale;
}