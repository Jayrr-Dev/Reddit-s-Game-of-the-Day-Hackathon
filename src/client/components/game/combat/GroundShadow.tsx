// ===================================================================
// GROUND SHADOW
// The shadow a unit casts on the spot it is stationed on. It is drawn
// apart from the unit: never inside the body's animated wrappers (sway,
// lunge, flinch, flight), so it stays on the ground while the body
// moves. It reads one number, the unit's lift (index.css, UNIT LIFT),
// and shrinks and fades as the unit rises off its spot for any reason.
// ===================================================================

import type { CSSProperties } from 'react';
import type { HeroUnit } from '../../../../shared/game/types';
import { groundShadowOf, isBoss } from '../../../content/heroLooks';
import { activeRows, combatRowOf, isAloft, isObstacle } from '../../../../shared/game/battlefield';
import { rowGroundBottom } from './rowPerspective';
import './rio-floor-shadow.css';

// --- TYPES ---
export type GroundShadowProps = {
  unit: HeroUnit;
  /**
   * The body's box at rest (HeroOnField, bodyStyleOf): its bottom edge
   * is the ground point the unit is stationed on, its width sizes the
   * shadow.
   */
  restStyle: CSSProperties;
  /** When a marching hero sets off (ms); the shadow walks in with it. */
  marchDelayMs: number;
  timedMarch: boolean;
};

// --- HELPERS ---
/**
 * The shadow's size and how it answers lift, as CSS variables read by
 * .ground-shadow (index.css).
 */
const shadowVars = (unit: HeroUnit): CSSProperties => {
  const { halfWidthShare, opacity, liftedScale, liftedFade } = groundShadowOf(
    unit.heroId
  );
  return {
    width: unit.heroId === 'kemor' ? '54%' : `${halfWidthShare * 200}%`,
    ['--shadow-opacity' as string]: unit.heroId === 'kemor' ? .62 : opacity,
    ['--shadow-lifted-scale' as string]: liftedScale,
    ['--shadow-lifted-fade' as string]: liftedFade,
  };
};

// --- COMPONENT ---
/**
 * The unit's ground shadow. A boss's lands with it (its entrance is a
 * lift); a hero's walks in with its march, which travels the ground.
 */
export const GroundShadow = ({
  unit,
  restStyle,
  marchDelayMs,
  timedMarch,
}: GroundShadowProps) => {
  // Obstacles are already standing: their shadow never walks in.
  const isMarching = !isBoss(unit) && !isObstacle(unit);
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 origin-bottom ${isMarching ? timedMarch ? 'formation-unit-arrival' : 'animate-hero-march' : ''}`}
      style={isMarching ? { animationDelay: `${marchDelayMs}ms` } : undefined}
    >
      <div
        className="absolute bottom-0 left-1/2 -translate-x-1/2"
        style={restStyle}
      >
        <div
          data-kemor-foot-shadow={unit.heroId === 'kemor' ? '' : undefined}
          className={`ground-shadow absolute left-1/2 ${unit.heroId === 'kemor' ? 'kemor-foot-shadow' : '-translate-x-1/2'} ${unit.heroId === 'sloth' ? '-bottom-[10%] h-[42%]' : unit.heroId === 'kemor' ? '' : 'bottom-0 h-[9%]'}`}
          style={shadowVars(unit)}
        />
      </div>
    </div>
  );
};

/** Rio's single shadow projects onto the same grounded lane used by his planted sprite. */
export const RioFloorShadow = ({ unit, slot, restStyle }: { unit: HeroUnit; slot: CSSProperties; restStyle: CSSProperties }) => {
  const aloft = isAloft(unit);
  const lane = combatRowOf(unit);
  if (aloft && lane === activeRows().at(-1)) return null;
  return <div aria-hidden="true" className="rio-floor-shadow-anchor" style={{
    left: slot.left, width: slot.width, height: slot.height, bottom: rowGroundBottom(unit.row),
  }}>
    <div className="rio-floor-shadow-rest" style={restStyle}>
      <div data-rio-floor-shadow="" data-rio-shadow-aloft={aloft || undefined} data-rio-shadow-lane={lane}
        className="ground-shadow rio-floor-shadow" style={shadowVars(unit)} />
    </div>
  </div>;
};

/** Project an airborne boss's shadow onto the actual floor, independently of its body. */
export const MikhaelFloorShadow = ({
  unit,
  slot,
  top,
}: {
  unit: HeroUnit;
  slot: CSSProperties;
  top: number;
}) => (
  <div
    aria-hidden="true"
    className="pointer-events-none absolute h-0 transition-[top,left,width] duration-500 ease-in-out motion-reduce:transition-none"
    style={{ left: slot.left, width: slot.width, top: `${top}%` }}
  >
    <div
      data-mikhael-floor-shadow={unit.heroId === 'archangelMikhael' ? '' : undefined}
      data-kemor-floor-shadow={unit.heroId === 'kemor' ? '' : undefined}
      className="ground-shadow absolute left-1/2 -translate-1/2"
      style={{
        ...shadowVars(unit),
        width: unit.heroId === 'kemor' ? 'min(46%, 8rem)' : 'min(72%, 13rem)',
        ...(unit.heroId === 'kemor' && { '--shadow-opacity': .33 }),
        aspectRatio: '7 / 1',
        minHeight: '5px',
        maxHeight: '21px',
        ['--aloft-height' as string]: 1,
      }}
    />
  </div>
);
