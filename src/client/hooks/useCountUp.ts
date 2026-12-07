// ===================================================================
// USE COUNT UP
// Animates a number from 0 to its target once, after an optional delay,
// reporting each whole-number step so callers can tick a sound.
// ===================================================================

import { useEffect, useState } from 'react';

// --- TYPES ---
export type CountUpOptions = {
  /** Milliseconds to wait before counting starts (for staggered rows). */
  delayMs?: number;
  /** Milliseconds the count takes once started. */
  durationMs?: number;
  /** Called on each frame the shown value changes, with progress 0..1. */
  onStep?: (progress: number) => void;
  /** Called once when the final value lands. */
  onDone?: () => void;
};

// --- HELPERS ---
/** Ease-out cubic: fast start, slow settle, so the last digits "land". */
const easeOut = (t: number) => 1 - (1 - t) ** 3;

/** Reduced-motion players see the final number at once. */
const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// --- HOOK ---
/** Returns the value to show this frame and whether counting has finished. */
export function useCountUp(target: number, { delayMs = 0, durationMs = 900, onStep, onDone }: CountUpOptions = {}) {
  const [value, setValue] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    // INSTANT PATH: nothing to count, or motion is reduced.
    if (target <= 0 || prefersReducedMotion()) {
      const timer = window.setTimeout(() => { setValue(target); setDone(true); onDone?.(); }, delayMs);
      return () => window.clearTimeout(timer);
    }
    let frame = 0;
    let shown = 0;
    let start: number | undefined;
    // ANIMATED PATH: each frame maps elapsed time to an eased value.
    const step = (now: number) => {
      start ??= now + delayMs;
      const progress = Math.min(1, Math.max(0, (now - start) / durationMs));
      const next = Math.round(easeOut(progress) * target);
      if (next !== shown) {
        shown = next;
        setValue(next);
        onStep?.(progress);
      }
      if (progress < 1) { frame = requestAnimationFrame(step); return; }
      setDone(true);
      onDone?.();
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  // Pass stable (module-level or memoised) callbacks, or each re-render restarts the count.
  }, [target, delayMs, durationMs, onStep, onDone]);

  return { value, done };
}
