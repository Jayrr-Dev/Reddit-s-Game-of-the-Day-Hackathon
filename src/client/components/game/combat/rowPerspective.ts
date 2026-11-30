import { activeRows, rowDepth } from '../../../../shared/game/battlefield';
import type { HeroRow } from '../../../../shared/game/types';

/** Project equally deep ground strips, with the far edge twice as distant as the near edge. */
const project = (t: number) => t / (2 - t);

const FRONT_HUD_CLEARANCE_PX = 74;

/** The horizon row uses three broad slots across the middle two-thirds of the field. */
const HORIZON_SLOT_SPAN = 2 / 3;

/** Ground coordinates measured downward from the horizon within the enemy area. */
export const rowPerspective = (row: HeroRow) => {
  const count = activeRows().length;
  const nearEdge = count - rowDepth(row);
  const feet = project((nearEdge - 0.08) / count);
  return { farBoundary: project((nearEdge - 1) / count), boundary: project(nearEdge / count), feet };
};

/** Feet of a grounded unit, measured up from the bottom of the battlefield. */
export const rowGroundBottom = (row: HeroRow, airborne = false) => {
  const normal = row === 'front' ? FRONT_HUD_CLEARANCE_PX + 'px'
    : `max(0%, calc(${100 * (1 - rowPerspective(row).feet)}% - min(3%, 8px)))`;
  if (airborne) return normal;
  const halfGround = 'var(--arena-half-ground, 0)';
  // The standard row layer spans 20% to 73.33% of the stage. Its bottom
  // 43.75% is the ground below the stage midpoint; leave room for ground FX.
  const edge = 'max(0px, calc(43.75% - 20px))';
  const near = `min(${FRONT_HUD_CLEARANCE_PX}px, calc(${edge} * .45))`;
  const front = rowPerspective('front').feet;
  const furthest = rowPerspective(activeRows().at(-1) ?? 'front').feet;
  const depth = front === furthest ? 0 : (front - rowPerspective(row).feet) / (front - furthest);
  const grounded = `(${near} + (${edge} - ${near}) * ${depth})`;
  return `calc(${normal} * (1 - ${halfGround}) + ${grounded} * ${halfGround})`;
};

/** Width of a row’s projected formation relative to the field. */
export const rowFormationSpan = (row: HeroRow) => row === 'horizon' ? HORIZON_SLOT_SPAN : rowPerspective(row).feet;

/** How much smaller a grounded unit is at this distance versus the Frontline. */
export const rowDistanceScale = (row: HeroRow) => rowPerspective(row).feet / rowPerspective('front').feet;
