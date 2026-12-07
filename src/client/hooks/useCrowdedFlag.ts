import { useLayoutEffect, useRef } from 'react';

// ===================================================================
// CROWDED FLAG
// Marks a bar with data-crowded when its content does not fit, so CSS
// can hide optional controls. Measuring the real layout (instead of a
// fixed breakpoint) adapts to long location names and extra stats.
// ===================================================================

/** True when a box's content is wider than the box itself. */
const overflows = (node: Element) => node.scrollWidth > node.clientWidth + 1;

/**
 * Returns a ref for the bar. On every resize the flag is cleared first, so
 * the check measures the full layout with all optional controls shown.
 * `squeezed` is a selector for children that truncate instead of overflowing.
 */
export function useCrowdedFlag<T extends HTMLElement>(squeezed: string, contentKey: unknown) {
  const ref = useRef<T>(null);
  useLayoutEffect(() => {
    const bar = ref.current;
    if (!bar) return;
    // MEASURE: show everything, then flag the bar if anything spills or truncates.
    const check = () => {
      bar.removeAttribute('data-crowded');
      const crowded = overflows(bar) || Array.from(bar.querySelectorAll(squeezed)).some(overflows);
      if (crowded) bar.setAttribute('data-crowded', '');
    };
    check();
    const observer = new ResizeObserver(check);
    observer.observe(bar);
    return () => observer.disconnect();
  }, [squeezed, contentKey]);
  return ref;
}
