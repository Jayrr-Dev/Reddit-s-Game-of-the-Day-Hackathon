// ===================================================================
// FIRE CRASH
// What a landed fire spell looks like on its target: a fireball drops
// from above, crashes into the ground at the unit's feet (the same
// cracked-ground slam a blunt blow makes), and leaves flames burning
// there for the rest of the pop. Colours come from ELEMENT_LOOK.fire.
// ===================================================================

import type { CSSProperties } from 'react';
import { ELEMENT_LOOK } from '../../../content/visuals';
import { BurnEffect } from './BurnEffect';
import { CombatFx } from './CombatFx';
import './fire-crash.css';

// --- TIMING ---
/** How long the fireball falls before it hits the ground (ms). The
 * ground crack and the flames both start at this moment. */
const FIRE_CRASH_FALL_MS = 220;

// --- SUBCOMPONENTS ---
/**
 * Flames left burning on the ground, lit after `delayMs`. Drawn in the
 * hit-number layer, not on the unit, so they outlast a unit that dies.
 */
export const GroundFire = ({ delayMs = 0 }: { delayMs?: number }) => (
  <span
    className="fire-crash-flames"
    style={{ '--fire-crash-fall-ms': delayMs + 'ms' } as CSSProperties}
  >
    <BurnEffect impact />
  </span>
);

// --- COMPONENT ---
/** Fireball drop, ground crack on impact, then lingering ground fire. */
export const FireCrash = () => {
  const fire = ELEMENT_LOOK.fire;
  const style = {
    '--fire-crash-fall-ms': FIRE_CRASH_FALL_MS + 'ms',
    '--fire-crash-energy': fire.energy,
    '--fire-crash-core': fire.core,
  } as CSSProperties;
  return (
    <span className="fire-crash" style={style}>
      <span className="fire-crash-ball" />
      <span className="absolute left-1/2 top-[63%] w-[142%] -translate-x-1/2 -translate-y-1/2">
        <CombatFx kind="ground-slam" delayMs={FIRE_CRASH_FALL_MS} />
      </span>
      <GroundFire delayMs={FIRE_CRASH_FALL_MS} />
    </span>
  );
};
