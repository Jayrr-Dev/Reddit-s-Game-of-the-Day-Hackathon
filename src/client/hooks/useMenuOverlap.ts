// ===================================================================
// USE MENU OVERLAP
// How far the title menu reaches up into the hero art, in px. On most
// screens the menu is centred on the hero's bottom edge, so its top half
// covers the art; on short screens it sits below. The title stage keeps
// that strip clear so the cast's feet always land just above the buttons.
// ===================================================================

import { useLayoutEffect, useRef, useState } from 'react';

/** Measures the overlap and re-measures whenever either box resizes. */
export const useMenuOverlap = () => {
  const artRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLElement>(null);
  const [menuOverlap, setMenuOverlap] = useState(0);
  useLayoutEffect(() => {
    const art = artRef.current;
    const menu = menuRef.current;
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
  }, []);
  return { artRef, menuRef, menuOverlap };
};
