// CRIMSON BURST: the layered blast where Crimson Explosion's column meets the ground.
// After Sam's reference gif: a white-hot dome of fire swells on the ground, then rises into
// a glowing sphere with a halo ring while smoke billows round its base. Flattened shockwave
// rings, speed lines, debris and a scorch mark sit on the ground plane. Every layer is
// timed from the strike frame (--strike-ms).
import type { CSSProperties } from 'react';
import smokeStrip from '../../../assets/combat-fx/explosion-smoke-strip.webp';
import './combat-fx.css';
import './crimson-burst.css';

// --- LAYOUT DATA ---
/** Smoke puffs around the blast: offset and size as shares of the blast width, plus a delay. */
const SMOKE_PUFFS = [
  { x: -.4, y: -.02, size: .62, delay: 300 },
  { x: .4, y: -.03, size: .62, delay: 340 },
  { x: -.2, y: -.06, size: .75, delay: 400 },
  { x: .22, y: -.07, size: .72, delay: 440 },
  { x: 0, y: -.02, size: .8, delay: 500 },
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
  const style = { '--smoke-strip': `url(${smokeStrip})` } as CSSProperties;
  return (
    <div className="crimson-burst" style={style} aria-hidden="true">

      <span className="crimson-burst-ring" />
      <span className="crimson-burst-ring crimson-burst-ring-late" />
      <span className="crimson-burst-ring crimson-burst-ring-aftershock" />
      <SpeedLines />
      <Debris />
      <span className="crimson-burst-dome" />
      <Smoke />
      <span className="crimson-burst-sphere"><span className="crimson-burst-halo" /></span>
    </div>
  );
}
