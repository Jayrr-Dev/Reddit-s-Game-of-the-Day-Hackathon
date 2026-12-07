// ===================================================================
// TURN CORNER
// The bottom-right corner: the hourglass that ends your turn.
// ===================================================================

import { Glyph } from '../../ui/Glyph';

// --- TYPES ---
export type TurnCornerProps = {
  onEndTurn: () => void;
};

// --- COMPONENT ---
/** Renders the End Turn hourglass. */
export const TurnCorner = ({ onEndTurn }: TurnCornerProps) => (
  <button
    type="button"
    onClick={onEndTurn}
    aria-label="End turn"
    className="table-end grid size-14 place-items-center rounded-full bg-deck text-accent shadow-lg ring-2 ring-accent/70 active:scale-95"
  >
    <Glyph name="hourglass" className="size-7" />
    <span>End Turn</span>
  </button>
);
