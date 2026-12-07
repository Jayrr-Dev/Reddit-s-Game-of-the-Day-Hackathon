// ===================================================================
// PARRY FLASH
// Drawn over a unit when Parry blocks a physical hit (Sam, 2026-12-07):
// a white clash flash, then three sharp white streaks fired one after
// another at different angles. Angles come from the pop id, so each
// parry in a row crosses differently but never jumps on re-render.
// ===================================================================

import type { CSSProperties } from 'react';
import { spread } from '../../../lib/seeded';
import './parry-flash.css';

// --- CONSTANTS ---
/** How many streaks cross per parry, and the gap between them. */
const STREAK_COUNT = 3;
const STREAK_STAGGER_MS = 70;
/** Base tilt of each streak, so they always fan out into a star, plus a seeded wobble. */
const STREAK_BASE_ANGLES = [-35, 25, 80] as const;
const STREAK_WOBBLE_DEG = 18;

// --- COMPONENT ---
/** Staggered white steel streaks for one parried blow. */
export const ParryFlash = ({ id }: { id: number }) => {
  const turn = spread(id, 0) * 40;
  return <span className="parry-flash" data-parry-flash aria-hidden="true">
    <span className="parry-flash-burst" />
    {Array.from({ length: STREAK_COUNT }, (_, index) => {
      const angle = (STREAK_BASE_ANGLES[index] ?? 0) + turn + spread(id, index + 1) * STREAK_WOBBLE_DEG;
      const style = { '--parry-angle': angle + 'deg', '--parry-delay': index * STREAK_STAGGER_MS + 'ms' } as CSSProperties;
      return <span key={index} className="parry-flash-streak" style={style} />;
    })}
  </span>;
};
