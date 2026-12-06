// ===================================================================
// CARD BACK (ATOM)
// The one face-down card design: a hellfire-red card in a gold frame,
// with a horned diamond holding the Villain's flame and six gold studs
// around it, one for each Sin. Every face-down card uses it: the combat
// piles, the backs flying between piles and hand, the Remove flip and
// the shop's mystery card. Pure SVG so it stays sharp at any size;
// colours come from the card-back tokens (cardBack.css).
// ===================================================================

import { useId } from 'react';
import './cardBack.css';

// --- TYPES ---
/** How lit the back is: a live deck, a spent discard, or a card removed from play. */
export type CardBackTone = 'deck' | 'discard' | 'removed';

export type CardBackProps = {
  tone?: CardBackTone;
  className?: string;
};

// --- CONSTANTS ---
/** The card's centre in the 54 x 80 viewBox. */
const CENTER = { x: 27, y: 41 } as const;
/** The six Sin studs ring the diamond at this radius. */
const SIN_RING_RADIUS = 19;
const SIN_COUNT = 6;
/** Frame and diamond shapes (viewBox units). */
const INNER_FRAME =
  'M8 15a7 7 0 0 0 7-7h24a7 7 0 0 0 7 7v52a7 7 0 0 0-7 7H15a7 7 0 0 0-7-7Z';
const DIAMOND = 'M27 25l12 16-12 16-12-16Z';
const HORNS =
  'M23.5 29.5c-3-2-4.5-6-3.5-10.5 1.5 3 3.5 5 6 6.5M30.5 29.5c3-2 4.5-6 3.5-10.5-1.5 3-3.5 5-6 6.5';
const FLAME =
  'M27 51c-4 0-6.5-3-6.5-6.5 0-3 1.5-4.5 3-6 0 2 .7 3 1.5 3.6 0-4.5 3-7.5 3.6-10.5 3.6 3.6 1.5 7.4 3.6 9.6l1.4-2.2c.8 2.2.8 3.6.8 5.1 0 3.6-3.4 6.9-7.4 6.9Z';
const CORNER_TICKS = 'M27 5v4m0 62v4M5 41h3m38 0h3';

// --- HELPERS ---
/** Stud positions for the six Sins, starting at the right and going clockwise (clear of the horns and diamond tips). */
const sinStuds = Array.from({ length: SIN_COUNT }, (_, index) => {
  const angle = (index / SIN_COUNT) * Math.PI * 2;
  return {
    x: CENTER.x + Math.cos(angle) * SIN_RING_RADIUS,
    y: CENTER.y + Math.sin(angle) * SIN_RING_RADIUS,
  };
});

// --- COMPONENT ---
/** Draws one face-down card that fills its box. */
export function CardBack({ tone = 'deck', className = '' }: CardBackProps) {
  // SVG gradient ids are page-global, so each back needs its own.
  const glowId = `card-back-glow-${useId().replace(/:/g, '')}`;
  return (
    <svg
      className={`card-back card-back-${tone} ${className}`}
      viewBox="0 0 54 80"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={glowId} cx="50%" cy="52%" r="65%">
          <stop offset="0%" className="card-back-stop-core" />
          <stop offset="100%" className="card-back-stop-edge" />
        </radialGradient>
      </defs>
      <rect
        className="card-back-paper"
        x="1.5"
        y="1.5"
        width="51"
        height="77"
        rx="5"
        fill={`url(#${glowId})`}
      />
      <path className="card-back-line" d={INNER_FRAME} />
      <path className="card-back-line" d={CORNER_TICKS} />
      {sinStuds.map(({ x, y }) => (
        <circle
          key={`${x}-${y}`}
          className="card-back-gold"
          cx={x}
          cy={y}
          r="1.6"
        />
      ))}
      <path className="card-back-line card-back-horns" d={HORNS} />
      <path className="card-back-diamond" d={DIAMOND} />
      <path className="card-back-gold" d={FLAME} />
    </svg>
  );
}
