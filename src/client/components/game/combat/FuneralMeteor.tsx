// FUNERAL METEOR
// Funeral Star drops one huge burning meteor: a dark cratered rock split by magma cracks,
// trailing a long flame tail, angled in from the upper right onto the middle of the field.
import type { CSSProperties } from 'react';
import './funeral-meteor.css';

// --- ROCK ---
/** The meteor itself (front at the bottom-left), with its flame tail streaming behind it. */
function MeteorArt() {
  return (
    <svg className="funeral-meteor-art" viewBox="-100 -320 420 420" aria-hidden="true">
      <defs>
        <linearGradient id="funeral-meteor-tail" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#fff1c8" />
          <stop offset=".18" stopColor="#ffb04a" />
          <stop offset=".45" stopColor="#ff4a00" stopOpacity=".85" />
          <stop offset=".8" stopColor="#7a1a08" stopOpacity=".35" />
          <stop offset="1" stopColor="#2a0a06" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="funeral-meteor-rock" cx=".35" cy=".7" r=".8">
          <stop offset="0" stopColor="#6a3020" />
          <stop offset=".55" stopColor="#2c1712" />
          <stop offset="1" stopColor="#120806" />
        </radialGradient>
      </defs>
      {/* TAIL: two flame sheets streaming up and back from the rock. */}
      <path className="funeral-meteor-tail" fill="url(#funeral-meteor-tail)" d="M-70 -20 C 20 -90 140 -170 320 -320 C 220 -150 130 -40 40 70 Z" />
      <path className="funeral-meteor-tail funeral-meteor-tail-inner" fill="url(#funeral-meteor-tail)" d="M-40 -10 C 40 -70 120 -130 250 -260 C 170 -140 100 -40 20 40 Z" />
      {/* ROCK: a jagged boulder with a molten leading edge. */}
      <g transform="scale(1.7)">
      <polygon fill="url(#funeral-meteor-rock)" stroke="#ff7a1a" strokeWidth="3"
        points="-50,10 -40,-22 -14,-46 18,-50 44,-34 56,-6 48,24 22,46 -12,50 -40,36" />
      <g className="funeral-meteor-cracks" fill="none" stroke="#ffb04a" strokeWidth="3" strokeLinecap="round">
        <path d="M-38 6 L-16 -4 L-2 10 L20 2 L40 12" />
        <path d="M-16 -4 L-10 -26 L8 -34" />
        <path d="M-2 10 L-8 32" />
        <path d="M20 2 L30 -20" />
      </g>
      <circle cx="-18" cy="22" r="14" fill="#1a0a08" opacity=".7" />
      <circle cx="22" cy="-22" r="9" fill="#1a0a08" opacity=".6" />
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
