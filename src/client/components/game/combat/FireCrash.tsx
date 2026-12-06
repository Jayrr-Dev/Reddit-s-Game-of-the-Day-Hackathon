// ===================================================================
// FIRE CRASH
// What a landed fire spell looks like on its target: a fireball drops
// from above, crashes into the ground at the unit's feet (the same
// cracked-ground slam a blunt blow makes), and leaves flames burning
// there for the rest of the pop. Colours come from ELEMENT_LOOK.fire.
// ===================================================================

import { memo, useEffect, useId, useRef, type CSSProperties } from 'react';
import { playSound } from '../../../lib/gameAudio';
import { effectTierOf, fireballScaleOf } from '../../../lib/effectScale';
import { BarrelBlast } from './BattlefieldObjects';
import { BurnEffect } from './BurnEffect';
import { CombatFx } from './CombatFx';
import './fire-crash.css';

/** Original vector layers: smoke, shearing flames, sparks and a hot meteor core. */
const FireballArt = () => {
  const id = useId();
  const ink = (name: string) => `url(#${id}-${name})`;
  return <svg className="fireball-art" viewBox="0 0 180 355" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <linearGradient id={id + '-smoke'} x2="0" y2="1">
        <stop stopColor="#312329" stopOpacity="0" /><stop offset=".42" stopColor="#402526" stopOpacity=".45" />
        <stop offset="1" stopColor="#9a2712" stopOpacity=".72" />
      </linearGradient>
      <linearGradient id={id + '-flame'} x2="0" y2="1">
        <stop stopColor="#db260f" stopOpacity="0" /><stop offset=".34" stopColor="#b9280d" stopOpacity=".76" />
        <stop offset=".68" stopColor="#ff5417" /><stop offset=".92" stopColor="#ffc052" />
        <stop offset="1" stopColor="#ff6d15" />
      </linearGradient>
      <linearGradient id={id + '-tongue'} x2="0" y2="1">
        <stop stopColor="#ff4818" stopOpacity="0" /><stop offset=".42" stopColor="#ff741d" stopOpacity=".82" />
        <stop offset=".85" stopColor="#fff2ad" /><stop offset="1" stopColor="#fff8dc" />
      </linearGradient>
      <radialGradient id={id + '-halo'}>
        <stop offset=".25" stopColor="#fff0a0" stopOpacity=".8" /><stop offset=".55" stopColor="#ff8c20" stopOpacity=".66" />
        <stop offset=".83" stopColor="#f65311" stopOpacity=".23" /><stop offset="1" stopColor="#f14710" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={id + '-core'} cx=".46" cy=".72" r=".68">
        <stop offset=".25" stopColor="#fffae4" /><stop offset=".53" stopColor="#fff0a2" />
        <stop offset=".78" stopColor="#ffad3a" /><stop offset="1" stopColor="#f66016" />
      </radialGradient>
    </defs>
    <path fill={ink('smoke')} d="M48 278C11 250 41 216 23 180 8 145 48 153 36 113 19 83 52 67 39 33 69 48 55 89 72 93 88 51 84 45 101 5c-2 54 30 67 15 111 24-6 27-38 39-52-11 53 20 60-1 96-18 39 16 38 1 81l-28 51Z"/>
    <path fill={ink('flame')} d="M90 349c-37 0-59-30-54-62 1-22 20-37 15-62-4-24 4-44-7-68 22 19 24 38 27 59 8-26 1-54 6-75 5-25 22-32 23-66 13 30 2 60 0 88-1 17 9 28 8 44 11-12 7-52 33-75-11 35 8 51-1 81-8 29 16 41 10 73-3 35-25 63-60 63Z"/>
    <path className="fireball-hot-trail" fill={ink('tongue')} d="M88 341c-22 0-40-18-39-47 0-22 14-30 15-54 3 11 4 21 6 27 18-30 8-49 11-73 3-15 11-25 14-49 6 33-5 54 10 86 5-20 12-27 20-37-7 31 7 50 6 69 9-10 13-15 17-27-4 24 2 38-11 61-12 24-25 44-49 44Z"/>
    <ellipse fill={ink('halo')} cx="90" cy="303" rx="84" ry="49"/>
    <path fill={ink('core')} d="M89 334c-20 0-39-13-38-31 1-19 18-22 26-39 3 9 2 15 4 20 9-7 19-17 21-30 3 11 4 24 11 30 15 10 20 18 16 29-6 13-23 21-40 21Z" />
    <path fill="#fffbea" opacity=".88" d="M67 309q8-6 12-17 3 6 6 7l11-12 1 13 10-3q11 7 14 13-12 13-29 14-18 1-25-15Z"/>
    <g className="fireball-sparks" fill="none" stroke="#ffd46d" strokeWidth="2" strokeLinecap="round">
      <path opacity=".85" d="M27 263l-4-15m21-36-3-17m92 37 3-16m23 52 4-13m-112-91 1-15m80 29 5-10M28 231l-3-6m123 22 3-7" />
      <path opacity=".45" d="m28 196-6-14m127-2 4-9m-98-50-4-12m71 23 5-15" />
    </g>
  </svg>;
};

/** The vertically falling projectile, anchored to a target's feet. */
export const FallingFireball = memo(function FallingFireball({ x, y, delay, duration, power, compact, scaleOverride }: {
  x: number; y: number; delay: number; duration: number; power: number; compact: boolean; scaleOverride?: number;
}) {
  return <span className="fire-crash-ball" data-compact-fire={compact || undefined} data-projectile-kind="fireball" data-fireball-tier={effectTierOf(power)} data-fireball-power={power} style={{
    '--fireball-scale': scaleOverride ?? fireballScaleOf(power),
    '--fireball-travel': Math.max(74, y - 90) + 'px',
    left: x, top: y, animationDuration: duration + 'ms', animationDelay: delay + 'ms',
  } as CSSProperties}><FireballArt /></span>;
});

/** Fire lingers on the hit layer even if its target dies. */
export const GroundFire = memo(({ stacks = 5, compact = false }: { stacks?: number; compact?: boolean }) => (
  <span className="fire-crash-flames"><BurnEffect stacks={stacks} compact={compact} impact /></span>
));

/** The crater and flames begin at impact, after the projectile lands. */
export const FireCrash = memo(function FireCrash({ stacks = 5, damage, compact = false, barrel = false }: { stacks?: number; damage: number; compact?: boolean; barrel?: boolean }) {
  const played = useRef(false);
  // Start on the actual impact even if CSS animation events are disabled.
  useEffect(() => {
    if (played.current) return;
    played.current = true;
    playSound('meteorExplosion', 1, compact ? .86 : 1);
    // FIREBALL: the exploding barrel's boom on top of the meteor crash.
    if (barrel) playSound('barrelExplosion', 1, .9);
  }, [compact, barrel]);
  return <span className="fire-crash">
    {compact ? <span className="fire-crash-compact-ring" /> : <span className="absolute left-1/2 top-1/2 w-[142%] -translate-1/2">
      <CombatFx kind="ground-slam" />
    </span>}
    <span className="fire-crash-burst" data-fire-crash-burst
      style={{ '--meteor-burst-scale': .72 + .18 * effectTierOf(Math.max(stacks, damage)) } as CSSProperties} />
    <GroundFire stacks={stacks} compact={compact} />
    {barrel && <span className="fire-crash-barrel"><BarrelBlast uid={-1} /></span>}
  </span>;
});
