// CRIMSON BURST: the layered blast where Crimson Explosion's laser meets the ground.
// Built like an anime explosion: a bright core, a billowing fireball flipbook, flattened
// shockwave rings and speed lines on the ground plane, flying debris, then smoke and a
// scorch mark that linger. Every layer is timed from the strike frame (--strike-ms).
import type { CSSProperties } from 'react';
import fireballStrip from '../../../assets/combat-fx/explosion-fireball-strip.webp';
import smokeStrip from '../../../assets/combat-fx/explosion-smoke-strip.webp';
import './combat-fx.css';
import './crimson-burst.css';

// --- LAYOUT DATA ---
/** Smoke puffs around the blast: offset and size as shares of the blast width, plus a delay. */
const SMOKE_PUFFS = [
  { x: -.28, y: -.18, size: .7, delay: 140 },
  { x: .3, y: -.22, size: .65, delay: 200 },
  { x: 0, y: -.48, size: .9, delay: 260 },
  { x: -.1, y: -.05, size: .55, delay: 320 },
] as const;

/** Debris direction (degrees, 0 = right, -90 = up) and throw distance as a share of the blast width. */
const DEBRIS = [-160, -140, -120, -105, -95, -80, -65, -50, -35, -20, -150, -30]
  .map((angle, index) => ({ angle, reach: .35 + (index % 4) * .09, isEmber: index % 3 === 0 }));

/** Radial speed lines drawn on the ground plane. */
const SPEED_LINE_COUNT = 18;

// --- HELPERS ---
/** The offset a debris chip flies to, as pixel factors of the blast width. */
function debrisOffset(angle: number, reach: number) {
  const radians = angle * Math.PI / 180;
  return { dx: Math.cos(radians) * reach, dy: Math.sin(radians) * reach };
}

// --- SPEED LINES ---
/** Thin rays fanning out from the impact, flattened so they lie on the field. */
function SpeedLines() {
  const rays = Array.from({ length: SPEED_LINE_COUNT }, (_, index) => (index / SPEED_LINE_COUNT) * 360);
  return (
    <svg className="crimson-burst-lines" viewBox="-100 -100 200 200" aria-hidden="true">
      {rays.map(degrees => (
        <line key={degrees} x1="22" y1="0" x2={degrees % 40 === 0 ? 98 : 78} y2="0" transform={`rotate(${degrees})`} />
      ))}
    </svg>
  );
}

// --- DEBRIS ---
/** Rock chips and embers thrown up and out, falling back under gravity. */
function Debris() {
  return (
    <>
      {DEBRIS.map(({ angle, reach, isEmber }, index) => {
        const { dx, dy } = debrisOffset(angle, reach);
        const style = { '--dx': dx, '--dy': dy, '--debris-delay': index * 12 + 'ms' } as CSSProperties;
        return <span key={angle + ':' + index} className={isEmber ? 'crimson-burst-ember' : 'crimson-burst-chip'} style={style} />;
      })}
    </>
  );
}

// --- SMOKE ---
/** Billowing smoke flipbooks that rise and thin out after the fireball. */
function Smoke() {
  return (
    <>
      {SMOKE_PUFFS.map(({ x, y, size, delay }) => {
        const style = { '--puff-x': x, '--puff-y': y, '--puff-size': size, '--puff-delay': delay + 'ms' } as CSSProperties;
        return <span key={delay} className="crimson-burst-smoke" style={style} />;
      })}
    </>
  );
}

// --- BURST ---
/** Every blast layer, anchored on the ground point under the laser. Back to front. */
export function CrimsonBurst() {
  const style = { '--fireball-strip': `url(${fireballStrip})`, '--smoke-strip': `url(${smokeStrip})` } as CSSProperties;
  return (
    <div className="crimson-burst" style={style} aria-hidden="true">
      <span className="crimson-burst-scorch" />
      <span className="crimson-burst-ring" />
      <span className="crimson-burst-ring crimson-burst-ring-late" />
      <SpeedLines />
      <Smoke />
      <span className="crimson-burst-fireball" />
      <Debris />
    </div>
  );
}
