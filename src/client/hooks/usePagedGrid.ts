// ===================================================================
// USE PAGED GRID
// Splits a list into pages that each fill one card grid exactly, so a
// picker never scrolls. The grid's own box is measured live: columns =
// how many cards of at least the grid's readable width fit across, rows
// = how many of those cards (at card aspect 13:20) fit down. Page size
// follows the box on resize, and the shown page is clamped so a shrink
// never strands the player on an empty page.
// ===================================================================

import { useLayoutEffect, useRef, useState } from 'react';

// --- CONSTANTS ---
/** Card face width:height, shared with .stash-card's aspect-ratio. */
const CARD_ASPECT = 13 / 20;

// --- PURE MATH ---
/** Cards that fit in a box, given the min card width and the grid gap (all px). */
export function gridCapacity(width: number, height: number, minCardWidth: number, gap: number): number {
  const columns = Math.max(1, Math.floor((width + gap) / (minCardWidth + gap)));
  const cardHeight = ((width - gap * (columns - 1)) / columns) / CARD_ASPECT;
  const rows = Math.max(1, Math.floor((height + gap) / (cardHeight + gap)));
  return columns * rows;
}

// --- HOOK ---
/**
 * Ref for the grid element plus the visible slice and page controls.
 * The grid's CSS sets its fixed height and `--paged-grid-min` card width.
 */
export function usePagedGrid<T>(items: readonly T[]) {
  const gridRef = useRef<HTMLUListElement>(null);
  const [pageSize, setPageSize] = useState(items.length || 1);
  const [page, setPage] = useState(0);

  // MEASURE THE GRID WHENEVER IT RESIZES
  useLayoutEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;
    const measure = () => {
      const style = getComputedStyle(grid);
      const padX = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
      const padY = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
      const minCard = parseFloat(style.getPropertyValue('--paged-grid-min')) * parseFloat(getComputedStyle(document.documentElement).fontSize);
      const gap = parseFloat(style.rowGap) || 0;
      if (!(minCard > 0)) return;
      setPageSize(gridCapacity(grid.clientWidth - padX, grid.clientHeight - padY, minCard, gap));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(grid);
    return () => observer.disconnect();
  }, []);

  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  const shownPage = Math.min(page, pageCount - 1);
  const pageItems = items.slice(shownPage * pageSize, (shownPage + 1) * pageSize);
  return { gridRef, pageItems, page: shownPage, pageCount, setPage } as const;
}
