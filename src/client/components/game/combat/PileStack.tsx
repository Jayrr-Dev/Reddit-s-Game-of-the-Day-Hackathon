// ===================================================================
// PILE STACK (ATOM)
// A card pile drawn as a small stack: the top card shows the count,
// and more card edges peek out behind it as the pile grows, so you can
// read how full it is at a glance. An empty pile keeps its solid face and shows zero.
// Used for the draw pile (right), the discard and Remove piles (left). Tapping
// it opens the pile to see its cards (PileDialog). Every card is the
// shared CardBack, dimmer for the discard and Remove piles.
// ===================================================================

import { PILE_ATTR } from '../../../hooks/useCardFlights';
import { CardBack, type CardBackTone } from '../../ui/CardBack';
import { Tooltip } from '../../ui/Tooltip';
import type { PileId } from './PileDialog';

// --- TYPES ---
export type PileStackProps = {
  count: number;
  /** Tooltip and screen-reader name, e.g. "Cards left to draw". */
  label: string;
  /** How lit the card backs are (live deck, spent discard, removed). */
  tone: CardBackTone;
  /** Which way the back cards fan out, so the two piles mirror. */
  side: 'left' | 'right';
  /** Which pile this is (cards fly to and from it). */
  pile: PileId;
  /** Opens the pile to see its cards. */
  onOpen: () => void;
};

// --- CONSTANTS ---
/** Pile sizes at which one more card edge shows behind the top card. */
const LAYER_THRESHOLDS = [2, 5, 9] as const;
/** Shift (px) between stacked cards. */
const LAYER_SHIFT_PX = 2;
const CARD_CLASS = 'h-8 w-6 rounded-sm';

// --- HELPERS ---
/** How many back cards a pile shows: 0-1 -> 0, 2-4 -> 1, 5-8 -> 2, 9+ -> 3. */
const backCardsFor = (count: number): number =>
  LAYER_THRESHOLDS.filter((threshold) => count >= threshold).length;

// --- COMPONENT ---
/** Renders one pile with its count. */
export const PileStack = ({
  count,
  label,
  tone,
  side,
  pile,
  onOpen,
}: PileStackProps) => {
  const backCards = backCardsFor(count);
  // Back cards fan up and toward the nearer screen edge, so the piles mirror.
  const shiftX = side === 'left' ? -LAYER_SHIFT_PX : LAYER_SHIFT_PX;
  return (
    <Tooltip content={{ title: label }}>
      <button
        type="button"
        onClick={onOpen}
        {...{ [PILE_ATTR]: pile }}
        aria-label={`${label}: ${count}. Show the cards`}
        className="relative mb-0.5 block shrink-0 active:scale-95"
      >
        {Array.from({ length: backCards }, (_, index) => {
          const depth = backCards - index;
          return (
            <span
              key={depth}
              aria-hidden="true"
              className={`absolute inset-0 ${CARD_CLASS} brightness-75`}
              style={{
                transform: `translate(${shiftX * depth}px, ${-LAYER_SHIFT_PX * depth}px)`,
              }}
            >
              <CardBack tone={tone} />
            </span>
          );
        })}
        <span
          className={`relative grid place-items-center font-display text-xs font-black ${CARD_CLASS} text-ink shadow-sm`}
        >
          <CardBack tone={tone} className="absolute inset-0" />
          <span className="num-center relative [text-shadow:0_0_3px_var(--color-surface-sunken),0_1px_2px_var(--color-surface-sunken)]">{count}</span>
        </span>
      </button>
    </Tooltip>
  );
};
