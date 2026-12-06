// FUNERAL METEOR
// Funeral Star drops one huge meteor, after Sam's reference: a craggy rock whose leading face
// burns white-hot, dragging a long streaking plasma trail, angled in from the upper left.
import { useId, type CSSProperties } from 'react';
import './funeral-meteor.css';

// --- TRAIL ---
/** Streak lines in the trail: [offset across the trail, length share, width]. Varied so it reads as plasma, not a cone. */
const TRAIL_STREAKS = [[-34, .78, 3], [-22, 1, 5], [-10, .9, 4], [0, 1, 7], [10, .95, 4], [22, .85, 5], [32, .7, 3], [-28, .6, 2], [28, .55, 2]] as const;
/** The authored trail points up-right before the whole meteor art is mirrored. */
const TRAIL_DIR = { x: .7, y: -.72 };
const TRAIL_LENGTH = 330;

/** One streak, offset sideways from the trail's centre line. */
function TrailStreak({ offset, share, width, gradient }: { offset: number; share: number; width: number; gradient: string }) {
  const side = { x: -TRAIL_DIR.y * offset, y: TRAIL_DIR.x * offset };
  const length = TRAIL_LENGTH * share;
  return <line className="funeral-meteor-streak" x1={side.x * .5} y1={side.y * .5} x2={side.x + TRAIL_DIR.x * length} y2={side.y + TRAIL_DIR.y * length}
    stroke={gradient} strokeWidth={width} strokeLinecap="round" />;
}

// --- ROCK ---
/** The meteor: a bumpy boulder lit white-hot on its leading face, inside its plasma trail. */
function MeteorArt() {
  const id = useId();
  const paint = (name: string) => 'url(#' + id + name + ')';
  return (
    <svg className="funeral-meteor-art" viewBox="-100 -320 420 420" aria-hidden="true">
      <defs>
        <linearGradient id={id + 'streak'} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={TRAIL_DIR.x * TRAIL_LENGTH} y2={TRAIL_DIR.y * TRAIL_LENGTH}>
          <stop offset="0" stopColor="#ffffff" />
          <stop offset=".15" stopColor="#fff2b0" />
          <stop offset=".4" stopColor="#ffb04a" stopOpacity=".85" />
          <stop offset=".75" stopColor="#ff5a1a" stopOpacity=".35" />
          <stop offset="1" stopColor="#ff3a00" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={id + 'sheath'} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={TRAIL_DIR.x * 260} y2={TRAIL_DIR.y * 260}>
          <stop offset="0" stopColor="#fff6d0" stopOpacity=".95" />
          <stop offset=".35" stopColor="#ff9a3a" stopOpacity=".55" />
          <stop offset="1" stopColor="#ff4a00" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={id + 'rock'} cx=".2" cy=".85" r=".95">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset=".22" stopColor="#ffe9a0" />
          <stop offset=".45" stopColor="#ff9a3a" />
          <stop offset=".7" stopColor="#b2521e" />
          <stop offset="1" stopColor="#5a2a14" />
        </radialGradient>
        <radialGradient id={id + 'bloom'}>
          <stop offset="0" stopColor="#ffffff" />
          <stop offset=".35" stopColor="#fff2c0" stopOpacity=".85" />
          <stop offset="1" stopColor="#ffb04a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g transform="scale(-1 1)">
      {/* SHEATH: the wide glow of the trail, then the plasma streaks over it. */}
      <path className="funeral-meteor-sheath" fill={paint('sheath')} d="M-62 10 C 0 -60 120 -170 250 -300 C 160 -150 90 -40 -10 64 Z" />
      <g className="funeral-meteor-trail">
        {TRAIL_STREAKS.map(([offset, share, width], index) => <TrailStreak key={index} offset={offset} share={share} width={width} gradient={paint('streak')} />)}
      </g>
      {/* ROCK: a craggy boulder with pitted craters on its cooler back. */}
      <g transform="scale(1.25)">
        <polygon fill={paint('rock')}
          points="-52,4 -46,-18 -30,-34 -12,-38 2,-48 22,-42 38,-46 50,-28 46,-12 56,6 46,24 30,30 22,46 0,44 -16,52 -36,40 -48,26" />
        <g fill="#6a2c12" opacity=".55">
          <ellipse cx="20" cy="-26" rx="9" ry="6" />
          <ellipse cx="38" cy="-8" rx="6" ry="5" />
          <ellipse cx="2" cy="-30" rx="5" ry="4" />
          <ellipse cx="34" cy="16" rx="5" ry="4" />
        </g>
        <g fill="none" stroke="#ffe9a0" strokeWidth="2" opacity=".7">
          <path d="M-30 -20 Q -16 -30 -4 -26" />
          <path d="M-40 10 Q -30 0 -18 4" />
        </g>
      </g>
      {/* BLOOM: the white-hot leading face where the air burns. */}
      <circle className="funeral-meteor-bloom" cx="-36" cy="34" r="62" fill={paint('bloom')} />
      </g>
    </svg>
  );
}

// --- FALL ---
/** One meteor diving onto `point` over `duration` ms; `size` is its width. */
export function FuneralMeteor({ x, y, size, duration }: { x: number; y: number; size: number; duration: number }) {
  const style = { left: x, top: y, width: size, '--meteor-ms': duration + 'ms' } as CSSProperties;
  return <span className="funeral-meteor" style={style}><MeteorArt /></span>;
}
