// ===================================================================
// USE XP FILL
// Plays an XP bar's level-up passes one after another: the bar fills,
// wraps to empty on each new level, and keeps filling to the final XP.
// ===================================================================

import { useEffect, useState } from 'react';
import { prefersReducedMotion } from '../lib/motion';
import type { XpFillSegment } from '../lib/xpFill';

// --- TYPES ---
export type XpFillOptions = {
  /** Milliseconds before the first pass starts (lets the dialog settle). */
  delayMs?: number;
  /** Milliseconds a full empty-to-full pass takes; shorter passes scale down. */
  fullPassMs?: number;
  /** Called at each eighth of a pass (for a tick sound), with that pass's progress 0..1. */
  onStep?: (progress: number) => void;
  /** Called when a pass reaches the top and the bar wraps to a new level. */
  onLevel?: (level: number) => void;
};

/** What the bar shows this frame. */
export type XpFillFrame = { level: number; fraction: number; done: boolean };

// --- HELPERS ---
/** Tick cues per pass: enough to feel the count, few enough not to buzz. */
const TICKS_PER_PASS = 8;

/** Ease-in-out so each pass speeds up through the middle and settles at the end. */
const easeInOut = (t: number) => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;

/** Short passes still read as motion; full ones don't drag. */
const passMs = (segment: XpFillSegment, fullPassMs: number) =>
  Math.max(fullPassMs * .35, fullPassMs * (segment.to - segment.from));

/** The resting frame once every pass has played. */
const finalFrame = (segments: XpFillSegment[]): XpFillFrame => {
  const last = segments.at(-1);
  return { level: last?.level ?? 1, fraction: last?.to ?? 0, done: true };
};

// --- HOOK ---
/** Returns the level and fill fraction to draw this frame. Pass stable segments and callbacks. */
export function useXpFill(segments: XpFillSegment[], { delayMs = 0, fullPassMs = 900, onStep, onLevel }: XpFillOptions = {}) {
  const first = segments[0];
  // Reduced motion (or nothing to play) starts on the final bar and never animates.
  const [frame, setFrame] = useState<XpFillFrame>(() => !first || prefersReducedMotion()
    ? finalFrame(segments) : { level: first.level, fraction: first.from, done: false });

  useEffect(() => {
    if (segments.length === 0 || prefersReducedMotion()) return;
    let animation = 0;
    let index = 0;
    let passStart: number | undefined;
    let ticks = 0;
    // ANIMATED PATH: walk the passes in order; finishing a pass that is not the last wraps the level.
    const step = (now: number) => {
      const segment = segments[index]!;
      passStart ??= now + (index === 0 ? delayMs : 0);
      const progress = Math.min(1, Math.max(0, (now - passStart) / passMs(segment, fullPassMs)));
      setFrame({ level: segment.level, fraction: segment.from + (segment.to - segment.from) * easeInOut(progress), done: false });
      const eighths = Math.floor(progress * TICKS_PER_PASS);
      if (eighths > ticks) { ticks = eighths; onStep?.(progress); }
      if (progress < 1) { animation = requestAnimationFrame(step); return; }
      const next = segments[index + 1];
      if (!next) { setFrame(finalFrame(segments)); return; }
      index += 1;
      passStart = undefined;
      ticks = 0;
      onLevel?.(next.level);
      animation = requestAnimationFrame(step);
    };
    animation = requestAnimationFrame(step);
    return () => cancelAnimationFrame(animation);
  }, [segments, delayMs, fullPassMs, onStep, onLevel]);

  return frame;
}
