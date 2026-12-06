// ===================================================================
// CARD FLIP
// A Removed card is only out for this fight, so it does not burn (burning
// is for copies Destroyed for the run). It flips face-down where it was
// played, then shrinks away; the card-back flight to the Removed pile
// (useCardFlights) carries it the rest of the way. Pure CSS (card-flip.css).
// ===================================================================

import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { CardBack } from '../../ui/CardBack';
import { CardView } from '../CardView';
import type { CardAshCue } from './CardAsh';
import './card-flip.css';

// --- CONSTANTS ---
/** How long the cue stays mounted: the flip, then the shrink (matches card-flip.css). */
const FLIP_CUE_MS = 760;

// --- COMPONENT ---
/** One removed card turning face-down over its hand slot. */
export function CardFlip({ cue, onEnd }: { cue: CardAshCue; onEnd: (id: number) => void }) {
  // LIFETIME: clear the cue once the card has flipped and shrunk away.
  useEffect(() => {
    const timer = window.setTimeout(() => onEnd(cue.id), FLIP_CUE_MS);
    return () => window.clearTimeout(timer);
  }, [cue.id, onEnd]);

  return createPortal(
    <div className="card-flip" aria-hidden="true" style={{ left: cue.box.center.x, top: cue.box.center.y, width: cue.box.width, height: cue.box.height }}>
      <div className="card-flip-inner">
        <div className="card-flip-face"><CardView cardId={cue.cardId} imbues={cue.imbues} size="fan" /></div>
        <div className="card-flip-back rounded-md"><CardBack tone="removed" /></div>
      </div>
    </div>,
    document.body,
  );
}
