// ===================================================================
// SCENE EMBERS
// Glowing embers drifting up across the whole title screen, in a mix of
// sizes and speeds. Purely decorative: it ignores the pointer, sits over
// the scene and menu, and hides for reduced motion (see sceneEmbers.css).
// ===================================================================

import type { CSSProperties } from 'react';
import type { SpellAtmosphereElement } from '../../../hooks/useSpellAtmosphere';
import './sceneEmbers.css';

// --- CONSTANTS ---
/** How many embers float at once. */
const EMBER_COUNT = 44;
/** Fixed seed, so every visit gets the same, hand-tuned-looking spread. */
const EMBER_SEED = 0x5e1f;
/** A light breeze carries every ember this far to the right over its rise (px). */
const WIND_PX = 90;
/** Share of embers that never fade: they keep glowing until they float off the top. */
const STEADY_SHARE = 0.25;

// --- TYPES ---
type Ember = {
  /** Horizontal start, % of the screen width. */
  x: number;
  /** Diameter in px: mostly sparks, a few large glowing cinders. */
  size: number;
  /** Seconds the ember lives (its whole rise): 12 to 40, so they burn out at different times. */
  speed: number;
  /** Negative delay, so the screen opens already full of embers. */
  phase: number;
  /** Sideways travel over the rise, in px: mostly with the wind, a few straight up or slightly against it, so their angles differ. */
  drift: number;
  /** How far up it gets before burning out, % of the screen height. */
  rise: number;
  /** Never fades or shrinks; rises all the way off the top instead. */
  isSteady: boolean;
  /** Wandering: seconds per wobble and the two points it eases between (px). */
  wobble: number;
  wander: readonly [number, number, number, number];
};

// --- HELPERS ---
/** Small seeded random generator (mulberry32): same numbers every load. */
const seededRandom = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/**
 * Builds the ember field once. Sizes skew hard to small (4th power), so most
 * are sparks and big cinders stay rare. Each ember burns out at its own
 * height and wanders on its own slow, uneven wobble.
 */
const buildEmbers = (): readonly Ember[] => {
  const random = seededRandom(EMBER_SEED);
  return Array.from({ length: EMBER_COUNT }, () => {
    const speed = 12 + random() * 28;
    return {
      x: random() * 100,
      size: 1.5 + random() ** 4 * 5,
      speed,
      phase: -random() * speed,
      drift: WIND_PX * (-0.3 + random() * 1.6),
      rise: 45 + random() * 65,
      isSteady: random() < STEADY_SHARE,
      wobble: 3 + random() * 5,
      wander: [
        (random() - 0.5) * 24,
        (random() - 0.5) * 14,
        (random() - 0.5) * 24,
        (random() - 0.5) * 14,
      ],
    };
  });
};
const EMBERS = buildEmbers();

// --- COMPONENT ---
/** Draws the ember layer; fills its positioned parent. */
export const SceneEmbers = ({ battlefield, burst = false, element = 'fire' }: { battlefield?: number; burst?: boolean; element?: SpellAtmosphereElement } = {}) => (
  <div className="scene-embers" data-element={battlefield === undefined ? undefined : element} data-battlefield-embers={battlefield === undefined ? undefined : burst ? 'burst' : 'channel'} aria-hidden="true">
    {EMBERS.slice(0, battlefield === undefined ? EMBER_COUNT : Math.min(36, 6 + Math.round(battlefield * 4))).map((ember, index) => (
      <i
        key={index}
        className={ember.isSteady && battlefield === undefined ? 'is-steady' : undefined}
        style={
          {
            '--x': `${ember.x}%`,
            '--size': `${ember.size * (battlefield === undefined ? 1 : Math.min(1.2, .62 + battlefield * .075))}px`,
            '--speed': `${battlefield === undefined ? ember.speed : 2.7 + ember.speed * .058}s`,
            '--phase': `${battlefield === undefined ? ember.phase : burst ? (index % 8) * .073 : ember.phase * .13}s`,
            '--ember-start': battlefield === undefined ? '100%' : `${64 + (index * 19 % 37)}%`,
            '--drift': `${ember.drift}px`,
            '--rise': `${ember.rise}cqh`,
            '--spark-angle': (index * 73 % 180 - 90) + 'deg',
            '--wobble': `${ember.wobble}s`,
            '--wx1': `${ember.wander[0]}px`,
            '--wy1': `${ember.wander[1]}px`,
            '--wx2': `${ember.wander[2]}px`,
            '--wy2': `${ember.wander[3]}px`,
          } as CSSProperties
        }
      >
        <b />
        {battlefield !== undefined && element === 'lightning' && index % 4 === 0 && <em /> }
      </i>
    ))}
  </div>
);
