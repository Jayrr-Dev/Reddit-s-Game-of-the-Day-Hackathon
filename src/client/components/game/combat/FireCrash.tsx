// ===================================================================
// FIRE CRASH
// What a landed fire spell looks like on its target: a fireball drops
// from above, crashes into the ground at the unit's feet (the same
// cracked-ground slam a blunt blow makes), and leaves flames burning
// there for the rest of the pop. Colours come from ELEMENT_LOOK.fire.
// ===================================================================

import type { CSSProperties } from 'react';
import { ELEMENT_LOOK } from '../../../content/visuals';
import { effectTierOf, fireballScaleOf } from '../../../lib/effectScale';
import { BurnEffect } from './BurnEffect';
import { CombatFx } from './CombatFx';
import { MagicBurst } from './MagicBurst';
import './fire-crash.css';

/** The vertically falling projectile, anchored to a target's feet. */
export const FallingFireball = ({ x, y, delay, duration, damage }: {
  x: number; y: number; delay: number; duration: number; damage: number;
}) => (
  <span className="fire-crash-ball" data-projectile-kind="fireball" data-fireball-tier={effectTierOf(damage)} style={{
    '--fireball-scale': fireballScaleOf(damage),
    left: x, top: y, animationDuration: duration + 'ms', animationDelay: delay + 'ms',
    '--fire-crash-core': ELEMENT_LOOK.fire.core,
    '--fire-crash-energy': ELEMENT_LOOK.fire.energy,
  } as CSSProperties} />
);

/** Fire lingers on the hit layer even if its target dies. */
export const GroundFire = ({ stacks = 5 }: { stacks?: number }) => (
  <span className="fire-crash-flames"><BurnEffect stacks={stacks} impact /></span>
);

/** The crater and flames begin at impact, after the projectile lands. */
export const FireCrash = ({ stacks = 5, damage, id }: { stacks?: number; damage: number; id: number }) => (
  <span className="fire-crash">
    <span className="absolute left-1/2 top-1/2 w-[142%] -translate-1/2">
      <CombatFx kind="ground-slam" />
    </span>
    {damage > 0 && <span className="absolute left-1/2 top-1/2 size-20 -translate-1/2">
      <MagicBurst id={id} element="fire" damage={damage} />
    </span>}
    <GroundFire stacks={stacks} />
  </span>
);
