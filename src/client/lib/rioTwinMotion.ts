/** Rio's dedicated motion beats. These match the CSS in rio-twin-magic.css. */
export const RIO_CIRCLES_OPEN_MS = 350;
export const RIO_CHARGE_APPROACH_MS = 420;
export const RIO_CHARGE_RECOVERY_MS = 220;
export const RIO_BOLT_TRAVEL_MS = 175;
export const RIO_BOLT_IMPACT_MS = 125;

export type RioSide = 'left' | 'right';
export type RioCharge = { side: RioSide; impact: boolean };
export type RioBolt = { uid: number; side: RioSide; key: string; pair?: import('../../shared/game/rioAir').RioSealPair };

const BOLT_POINTS = [[0, 0], [.18, .024], [.30, -.075], [.48, .041], [.56, -.04], [.74, .028], [.83, -.019], [1, 0]] as const;

/** A single broken lightning stroke from the exact seal center to the POV anchor. */
export function rioBoltPath(from: { x: number; y: number }, to: { x: number; y: number }, side: RioSide): string {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const sign = side === 'left' ? 1 : -1;
  return BOLT_POINTS.map(([along, across], index) =>
    `${index ? 'L' : 'M'} ${Math.round(from.x + dx * along - dy * across * sign)} ${Math.round(from.y + dy * along + dx * across * sign)}`
  ).join(' ');
}

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/** Fixed, normalized arena anchors. Give each seal a touch more room for its
 * glow, target ring, and Shock chip while keeping the pair inside the field. */
export function rioLightningAnchorPair(centerX: number, naturalSpread: number) {
  const spread = clamp(naturalSpread + .035, .17, .25);
  const center = clamp(centerX, spread + .12, .88 - spread);
  return { left: center - spread, right: center + spread };
}
