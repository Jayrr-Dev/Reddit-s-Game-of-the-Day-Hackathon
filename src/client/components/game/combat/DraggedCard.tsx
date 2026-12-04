// ===================================================================
// DRAGGED CARD
// The card lifted out of the hand while it is being dragged. It is
// drawn on a fixed, click-through layer at the finger, slightly
// enlarged, while its slot in the hand stays empty. Cards that act on
// the villain glow gold, brighter the higher they are pulled. While it
// is aimed at a hero, its text shows the damage that hero would take.
// ===================================================================

import { memo, type ReactNode } from 'react';
import type { CardId } from '../../../../shared/game/cards';
import type { Combatant, HeroUnit, Imbue } from '../../../../shared/game/types';
import { DRAGGED_CARD_ATTR, type CardBox } from '../../../hooks/useCardDrag';
import { CardView } from '../CardView';

// --- TYPES ---
export type DraggedCardProps = {
  cardId?: CardId | undefined;
  children?: ReactNode;
  attacker: Combatant;
  killsThisTurn: number;
  /** The current cost, including any discounts or Fatigue. */
  paidCost?: number | undefined;
  usesSpent: number;
  followUpReady?: boolean | undefined;
  /** The hero the drag is locked onto, so the numbers fit that hero. */
  target?: HeroUnit | undefined;
  boardBurn?: number | undefined;
  imbues?: readonly Imbue[] | undefined;
  box: CardBox;
  /** 0 (no glow) to 1 (pulled high enough to play). */
  glow: number;
};

// --- CONSTANTS ---
/** How much bigger the lifted card is drawn. */
export const LIFT_SCALE = 1.08;

const DragCardFace = memo(CardView);
const ignoreClick = () => {};

// --- COMPONENT ---
/** Renders the lifted card centred on its drag position. */
export const DraggedCard = ({
  cardId,
  children,
  attacker,
  killsThisTurn,
  paidCost,
  usesSpent,
  followUpReady,
  target,
  boardBurn,
  imbues = [],
  box,
  glow,
}: DraggedCardProps) => (
  <div
    {...{ [DRAGGED_CARD_ATTR]: true }}
    className="pointer-events-none fixed left-0 top-0 z-40 will-change-transform"
    style={{
      width: box.width,
      height: box.height,
      ['--table-card-height' as string]: `${box.height}px`,
      transform: `translate3d(${box.center.x}px, ${box.center.y}px, 0) translate(-50%, -50%) scale(${LIFT_SCALE})`,
    }}
  >
    {/* Fixed shadows with animated opacity avoid filtering the entire card on each move. */}
    <div aria-hidden className="drag-card-shadow" />
    {glow > 0 && <div aria-hidden className="drag-card-glow" style={{ opacity: glow }} />}
    {children ?? (cardId && <DragCardFace
      cardId={cardId}
      usesSpent={usesSpent}
      attacker={attacker} killsThisTurn={killsThisTurn} followUpReady={followUpReady} paidCost={paidCost}
      target={target}
      boardBurn={boardBurn}
      imbues={imbues}
      size="fan" isSelected
      onClick={ignoreClick}
    />)}
  </div>
);
