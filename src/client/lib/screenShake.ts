// SCREEN SHAKE
// A one-off jolt for big hits, played with Web Animations so it needs no state.

/** Shake distance per unit of hit scale, and how long one shake lasts. */
const SHAKE_PX_PER_SCALE = 6;
const SHAKE_MS = 360;

/** Shakes an element once, harder for a bigger hit (scale capped at 2). */
export const shakeElement = (element: HTMLElement | null | undefined, scale: number, options?: { pixelsPerScale?: number; durationMs?: number }) => {
  const px = Math.round((options?.pixelsPerScale ?? SHAKE_PX_PER_SCALE) * Math.min(2, scale));
  element?.animate(
    [
      { transform: 'translate(0, 0)' },
      { transform: `translate(${-px}px, ${px / 2}px)` },
      { transform: `translate(${px}px, ${-px / 2}px)` },
      { transform: `translate(${-px / 2}px, ${-px / 3}px)` },
      { transform: `translate(${px / 3}px, ${px / 4}px)` },
      { transform: 'translate(0, 0)' },
    ],
    { duration: options?.durationMs ?? SHAKE_MS, easing: 'ease-out' }
  );
};
