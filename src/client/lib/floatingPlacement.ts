// ===================================================================
// FLOATING PLACEMENT
// Where to put a floating panel (tooltip, popover) for a trigger: above
// it, centred, kept inside the screen; underneath when there isn't room
// above. Shared so every floating panel lines up the same way.
// ===================================================================

// --- TYPES ---
export type FloatingPlacement = {
  left: number;
  top: number;
  /** The trigger's centre, from the panel's left edge (for an arrow). */
  arrowLeft: number;
  isAbove: boolean;
};

// --- CONSTANTS ---
/** Space kept from the screen edges and from the trigger (px). */
const EDGE_GAP = 8;
export const TRIGGER_GAP = 6;

// --- FUNCTIONS ---
/**
 * Places a panel `width` px wide for a trigger at `rect`, above it when
 * at least `minRoomAbove` px are free there, `triggerGap` px clear of it.
 */
export const placeFloating = (
  rect: DOMRect,
  width: number,
  minRoomAbove: number,
  triggerGap = TRIGGER_GAP
): FloatingPlacement => {
  const centre = rect.left + rect.width / 2;
  const maxLeft = window.innerWidth - width - EDGE_GAP;
  const left = Math.min(maxLeft, Math.max(EDGE_GAP, centre - width / 2));
  const isAbove = rect.top >= minRoomAbove;
  return {
    left,
    top: isAbove ? rect.top - triggerGap : rect.bottom + triggerGap,
    arrowLeft: centre - left,
    isAbove,
  };
};

export type FloatingViewport = { left: number; top: number; right: number; bottom: number };
export type MeasuredFloatingPlacement = FloatingPlacement & { maxHeight: number };

/** Fit the measured box on the preferred side, or use a scrollable box on the roomier side. */
export const placeMeasuredFloating = (
  rect: Pick<DOMRect, 'left' | 'width' | 'top' | 'bottom'>,
  width: number,
  height: number,
  viewport: FloatingViewport,
  gap = TRIGGER_GAP,
): MeasuredFloatingPlacement => {
  const topEdge = viewport.top + EDGE_GAP;
  const bottomEdge = Math.max(topEdge, viewport.bottom - EDGE_GAP);
  const aboveEdge = Math.max(topEdge, Math.min(bottomEdge, rect.top - gap));
  const belowEdge = Math.max(topEdge, Math.min(bottomEdge, rect.bottom + gap));
  const roomAbove = aboveEdge - topEdge;
  const roomBelow = bottomEdge - belowEdge;
  const isAbove = height <= roomAbove || (height > roomBelow && roomAbove >= roomBelow);
  const maxHeight = isAbove ? roomAbove : roomBelow;
  const centre = rect.left + rect.width / 2;
  const minLeft = viewport.left + EDGE_GAP;
  const maxLeft = Math.max(minLeft, viewport.right - width - EDGE_GAP);
  const left = Math.min(maxLeft, Math.max(minLeft, centre - width / 2));
  return { left, top: isAbove ? aboveEdge - Math.min(height, maxHeight) : belowEdge,
    arrowLeft: Math.min(Math.max(4, width - 4), Math.max(4, centre - left)), isAbove, maxHeight };
};
