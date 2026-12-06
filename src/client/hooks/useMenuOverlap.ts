// ===================================================================
// USE MENU OVERLAP
// How far the title menu reaches up into the hero art, in px. On most
// screens the menu is centred on the hero's bottom edge, so its top half
// covers the art; on short screens it sits below. The title stage keeps
// that strip clear so the cast's feet always land just above the buttons.
// ===================================================================

import { useLayoutEffect, useState } from 'react';

/**
 * Measures the overlap and re-measures whenever either box resizes.
 * The boxes are tracked with callback refs (held in state) rather than
 * useRef: the title screen unmounts its menu while a sheet such as How to
 * play is open, and a mount-only effect would keep observing the old,
 * detached nodes (which measure 0) and leave a stale overlap behind.
 */
export const useMenuOverlap = () => {
  const [art, artRef] = useState<HTMLDivElement | null>(null);
  const [menu, menuRef] = useState<HTMLElement | null>(null);
  const [menuOverlap, setMenuOverlap] = useState(0);
  useLayoutEffect(() => {
    if (!art || !menu) return;
    // Overlap = art bottom minus menu top (never negative), plus a small
    // breath so the feet don't touch the first line of text.
    const measure = () => {
      const overlap =
        art.getBoundingClientRect().bottom - menu.getBoundingClientRect().top;
      setMenuOverlap(Math.max(0, Math.round(overlap)) + 6);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(art);
    observer.observe(menu);
    return () => observer.disconnect();
  }, [art, menu]);
  return { artRef, menuRef, menuOverlap };
};
