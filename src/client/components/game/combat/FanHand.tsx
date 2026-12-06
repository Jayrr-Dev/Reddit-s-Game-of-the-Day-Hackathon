// ===================================================================
// FAN HAND
// The hand as a fan along the bottom. Each card sits at an absolute
// spot worked out from its place in the fan (closer together when the
// hand is big, so cards overlap). When a card leaves, the rest slide to
// their new spots (CSS transition) instead of the row jumping, and a
// card let go without being played glides back from where it was dropped.
// ===================================================================

import { equipmentHandOwner, equipmentHandUsesSpent } from '../../../../shared/game/combat';
import { memo, useLayoutEffect, useMemo, useRef } from 'react';
import type { PointerEvent, ReactNode } from 'react';
import {
  CARD_FLIGHT_MS,
  DRAW_STAGGER_MS,
  HAND_ATTR,
  PILE_ATTR,
} from '../../../hooks/useCardFlights';
import { useDrawOrder } from '../../../hooks/useDrawOrder';
import { prefersReducedMotion } from '../../../lib/motion';
import { hasPlacementRoom, minimumPlacementCount, placeEffectOf } from '../../../../shared/game/fieldObjects';
import { buffLockedByMalaise, canPlayCard, canReleaseWaitPlay, handCardCost, canPlayCardOnSelf, positionForCard, soleTargetFor, waitSkipCost, channelPercentOf, liveCardX } from '../../../../shared/game/combat';
import { cardImbuesAt } from '../../../../shared/game/imbue';
import { canMove, movementBlockReason, movementCost, movementUsesRush, offeredMovements, PINNED_REASON } from '../../../../shared/game/movement';
import { getCard } from '../../../../shared/game/cards';
import type { CombatState } from '../../../../shared/game/types';
import { lastingPulsesLeft, repeatsRemaining } from '../../../../shared/game/combat';
import {
  movementDragSlot,
  waitDragSlot,
  HAND_SLOT_ATTR,
  HELD_CARD_ATTR,
  type CardBox,
} from '../../../hooks/useCardDrag';
import { useHandIds } from '../../../hooks/useHandIds';
import { CardView, MovementCard } from '../CardView';
import { LIFT_SCALE } from './DraggedCard';
import { WaitSeal } from './WaitSeal';
import { channelSealAmountsOf, channelStatOf } from '../../../lib/channelDamage';

// --- TYPES ---
export type FanHandProps = {
  combat: CombatState;
  heldIndex: number | null;
  /** Slots the raised Imbue card may imbue: they glow teal. */
  imbueSlots: readonly number[];
  /** The slot the imbue arrow points at: its glow pulses. */
  imbueAimedSlot: number | null;
  onTapCard: (handIndex: number) => void;
  onSkipWait: (waitId: string) => void;
  waitSkipDisabled: boolean;
  lastingGlow?: boolean;
  demonVolleyPlaying: boolean;
  releasingWaitId?: string | undefined;
  /** Pointer down on a card: may become a drag (see useCardDrag). */
  onPressCard: (handIndex: number, event: PointerEvent<HTMLElement>) => void;
  /** The card being dragged; its slot is left empty while it is lifted. */
  draggedIndex: number | null;
  /** Read the last position at release, without redrawing the hand on pointer movement. */
  getLastDraggedBox: () => CardBox | null;
};

// --- CONSTANTS ---
/** Fan steps stay shallow so even outer cards fit above the lower rim. */
const MAX_FAN_STEP = 4;
const TIGHT_HAND_COUNT = 5;
/** The held card is raised out of the fan, upright and enlarged. */
const HELD_TRANSFORM = 'translateY(var(--held-rise, -34px)) scale(var(--held-scale, 1.4))';
/** Widest gap between card centres; tighter when the hand is big. */
const SLOT_WIDTH = 'var(--table-slot-width, 4.25rem)';
/** How long a let-go card takes to glide back into its slot (ms). */
const RETURN_MS = 240;
/** A soft ease-out with no overshoot, so the card settles, not bounces. */
const RETURN_EASING = 'cubic-bezier(0.25, 0.8, 0.35, 1)';

// --- HELPERS ---
/**
 * Where a slot sits in the fan; the held card stands up out of it.
 * No tilt and whole-pixel steps only: a rotated card (or one on a
 * half pixel) rasterizes its small text blurry, so the fan is an
 * upright arc. The side cards drop by whole pixels inside the rail.
 */
const slotTransform = (offset: number, isHeld: boolean): string => {
  const step = Math.min(MAX_FAN_STEP, Math.round(Math.abs(offset)));
  const fan = isHeld ? HELD_TRANSFORM : `translateY(calc(${step} * var(--table-hand-drop, 1px)))`;
  return `translateX(-50%) ${fan}`;
};

/**
 * A slot's `left`: the fan's middle plus its offset in slot widths,
 * snapped to a whole pixel so the card's text sits on the pixel grid.
 */
const slotLeft = (offset: number): string =>
  `round(calc(50% + ${offset} * var(--slot)), 1px)`;

/** A drawn card leaves the draw pile this small, and grows into place. */
const DRAWN_START_SCALE = 0.3;
/** A gentle ease-out, so a drawn card lands softly in its slot. */
const DRAW_EASING = 'cubic-bezier(0.2, 0.75, 0.3, 1)';

/**
 * Flies a just-drawn slot in from the draw pile: it starts small over
 * the pile and grows into its fan pose, `delayMs` after the draw. It
 * waits hidden over the pile until then (fill: backwards). Imperative:
 * a one-off animation started when the card mounts.
 */
const flyInFromDrawPile = (
  slot: HTMLElement,
  transform: string,
  delayMs: number
) => {
  const pile = document.querySelector(`[${PILE_ATTR}="draw"]`);
  const hand = slot.offsetParent;
  if (!pile || !hand || prefersReducedMotion()) return;
  const pileBox = pile.getBoundingClientRect();
  const handBox = hand.getBoundingClientRect();
  // From the slot's own centre (layout box, before its fan pose).
  const dx =
    pileBox.left + pileBox.width / 2 - (handBox.left + slot.offsetLeft);
  const dy =
    pileBox.top +
    pileBox.height / 2 -
    (handBox.top + slot.offsetTop + slot.offsetHeight / 2);
  const start = `translateX(-50%) translate(${dx}px, ${dy}px) scale(${DRAWN_START_SCALE})`;
  slot.animate(
    [
      { transform: start, opacity: 0 },
      { opacity: 1, offset: 0.25 },
      { transform, opacity: 1 },
    ],
    {
      duration: CARD_FLIGHT_MS,
      delay: delayMs,
      easing: DRAW_EASING,
      fill: 'backwards',
    }
  );
};

// --- SUBCOMPONENTS ---
type HandSlotProps = {
  /** Its card's place in the hand (shots launch from the played slot). */
  handIndex: number;
  offset: number;
  isHeld: boolean;
  isLifted: boolean;
  getLastDraggedBox: () => CardBox | null;
  /** For a card just drawn: how long after the draw it flies in (ms). */
  drawDelayMs: number | null;
  onPress: (event: PointerEvent<HTMLElement>) => void;
  waitId?: string | undefined;
  isReleasing?: boolean | undefined;
  children: ReactNode;
};

/**
 * One spot in the fan. While its card is lifted it remembers where the
 * card is drawn; when the card comes back (let go, not played) it plays
 * a short glide from that spot into the slot. Imperative on purpose:
 * this is a one-off animation started by an event (the release).
 */
const HandSlot = ({
  handIndex,
  offset,
  isHeld,
  isLifted,
  getLastDraggedBox,
  drawDelayMs,
  onPress,
  waitId,
  isReleasing,
  children,
}: HandSlotProps) => {
  const slotRef = useRef<HTMLDivElement>(null);
  const wasLiftedRef = useRef(false);
  // While its card is lifted the slot stays in the fan pose (never the
  // raised "held" pose), so letting go starts no second transition.
  const transform = slotTransform(offset, isHeld && !isLifted);

  // DRAW: a just-drawn card flies in from the draw pile (mount only).
  const drawDelayRef = useRef(drawDelayMs);
  const mountTransformRef = useRef(transform);
  useLayoutEffect(() => {
    const delayMs = drawDelayRef.current;
    if (slotRef.current && delayMs !== null)
      flyInFromDrawPile(slotRef.current, mountTransformRef.current, delayMs);
  }, []);

  // RETURN GLIDE: runs before paint, so the card never flashes in place.
  useLayoutEffect(() => {
    if (isLifted) {
      wasLiftedRef.current = true;
      return;
    }
    if (!wasLiftedRef.current) return;
    wasLiftedRef.current = false;
    const from = getLastDraggedBox();
    const slot = slotRef.current;
    const hand = slot?.offsetParent;
    if (!from || !slot || !hand) return;
    // Where the slot's centre sits before its fan tilt, from layout
    // boxes (not the transformed box, which a running transition skews).
    const handBox = hand.getBoundingClientRect();
    const dx = from.center.x - (handBox.left + slot.offsetLeft);
    const dy =
      from.center.y - (handBox.top + slot.offsetTop + slot.offsetHeight / 2);
    // Start exactly where the lifted copy was drawn (same size, upright).
    const start = `translateX(-50%) translate(${dx}px, ${dy}px) scale(${LIFT_SCALE})`;
    slot.animate([{ transform: start }, { transform }], {
      duration: RETURN_MS,
      easing: RETURN_EASING,
    });
  }, [isLifted, getLastDraggedBox, transform]);

  return (
    <div
      ref={slotRef}
      // touch-none: a press on a card drags it instead of scrolling.
      className={`absolute bottom-3 flex origin-bottom touch-none select-none justify-center transition-[left,transform] duration-200 ${isHeld ? 'z-10' : ''} ${isLifted || isReleasing ? 'opacity-0' : ''}`}
      data-wait-slot={waitId}
      onPointerDown={onPress}
      style={{ left: slotLeft(offset), transform }}
      {...(handIndex >= 0 ? { [HAND_SLOT_ATTR]: handIndex } : {})}
      {...(isHeld && !isLifted ? { [HELD_CARD_ATTR]: true } : {})}
    >
      {children}
    </div>
  );
};

/** A drawn card's fly-in delay: one stagger step per card before it. */
const drawDelayOf = (order: number | undefined): number | null =>
  order === undefined ? null : order * DRAW_STAGGER_MS;

// --- COMPONENT ---
/** Renders the fanned hand. */
export const FanHand = memo(function FanHand({
  combat,
  heldIndex,
  imbueSlots,
  imbueAimedSlot,
  onTapCard,
  onSkipWait,
  waitSkipDisabled,
  lastingGlow,
  demonVolleyPlaying,
  releasingWaitId,
  onPressCard,
  draggedIndex,
  getLastDraggedBox,
}: FanHandProps) {
  const handlers = useRef({ onTapCard, onPressCard });
  useLayoutEffect(() => { handlers.current = { onTapCard, onPressCard }; }, [onTapCard, onPressCard]);
  const keys = useHandIds(combat.hand, combat.turn);
  const drawOrder = useDrawOrder(keys);
  const moves = useMemo(() => offeredMovements(combat), [combat]);
  const waitCount = combat.pendingWaitPlays?.length ?? 0;
  // Never show a stack that will not go off: a Lasting card leaves once its last pulse has landed.
  const visibleLasting = combat.lastingPlays?.filter(spell => lastingPulsesLeft(spell, combat.turn, demonVolleyPlaying) > 0);
  const waitingCount = waitCount + (visibleLasting?.length ?? 0);
  const count = waitingCount + combat.hand.length + moves.length;
  const middle = (count - 1) / 2;
  // --slot: the gap between card centres, tighter when the hand is big.
  const slotWidth = `clamp(0px, calc((100% - var(--table-card-width, 68px) * 1.4 - 8px) / ${Math.max(count - 1, 1)}), ${SLOT_WIDTH})`;
  return useMemo(() => (
    <div
      className="relative z-20 h-32 shrink-0"
      style={{ ['--slot' as string]: slotWidth }}
      data-tight-hand={count >= TIGHT_HAND_COUNT || undefined}
      {...{ [HAND_ATTR]: true }}
    >
      {combat.pendingWaitPlays?.map((spell, index) => {
        const turns = Math.max(0, spell.resolvesOnTurn - combat.turn);
        const cost = waitSkipCost(combat, spell);
        const slot = waitDragSlot(index);
        const blockedByPlacement = !canReleaseWaitPlay(combat, spell);
        const canRelease = cost <= combat.energy && !blockedByPlacement;
        const disabled = waitSkipDisabled || !canRelease || imbueSlots.length > 0;
        return (
          <HandSlot key={'wait:' + spell.id} handIndex={slot} waitId={spell.id} offset={index - middle}
            isHeld={false} isLifted={draggedIndex === slot} isReleasing={releasingWaitId === spell.id}
            getLastDraggedBox={getLastDraggedBox} drawDelayMs={null}
            onPress={event => { if (!disabled) handlers.current.onPressCard(slot, event); }}>
            <CardView cardId={spell.cardId} size="fan" imbues={spell.imbues} isDisabled={!canRelease} liveX={liveCardX(spell.cardId, combat)} hideEnergy />
            <WaitSeal element={getCard(spell.cardId).element} channel={getCard(spell.cardId).keywords.includes('channel')} spiritBomb={spell.cardId === 'spiritBomb'} channelStat={channelStatOf(spell.cardId)} channelBonusPercent={channelPercentOf(spell, combat.turn)} channelDamage={channelSealAmountsOf(spell, combat).now} channelNextDamage={channelSealAmountsOf(spell, combat).next} turns={turns} cost={cost} blockedByPlacement={blockedByPlacement} canRelease={canRelease} interactionDisabled={disabled} bloom
              onSkip={() => onSkipWait(spell.id)} />
          </HandSlot>
        );
      })}
      {visibleLasting?.map((spell, index) => {
        const turns = lastingPulsesLeft(spell, combat.turn, demonVolleyPlaying);
        return (
          <HandSlot key={'lasting:' + spell.cardId} handIndex={-1} offset={waitCount + index - middle}
            isHeld={false} isLifted={false} getLastDraggedBox={getLastDraggedBox} drawDelayMs={null} onPress={() => {}}>
            <div data-lasting-card={spell.cardId} aria-label={getCard(spell.cardId).name + ', ' + turns + ' turns remaining'}>
              <CardView cardId={spell.cardId} size="fan" isDisabled hideEnergy imbues={spell.imbues} />
              <WaitSeal element={getCard(spell.cardId).element} channel={getCard(spell.cardId).keywords.includes('channel')} turns={turns} cost={0} canRelease bloom lasting lastingGlow={!!lastingGlow} />
            </div>
          </HandSlot>
        );
      })}
      {combat.hand.map((cardId, index) => {
        const isLifted = index === draggedIndex;
        const place = placeEffectOf(getCard(cardId));
        const lackOfSpace = place && !hasPlacementRoom(combat, place);
        const neededTiles = place ? minimumPlacementCount(place) : 0;
        const malaiseLocked = imbueSlots.length === 0 && buffLockedByMalaise(combat, cardId);
        const pinnedMovement = imbueSlots.length === 0 && combat.player.statuses.pin > 0 && getCard(cardId).type === 'movement' && !canPlayCard(combat, index);
        return (
          <HandSlot
            key={keys[index]}
            handIndex={index}
            offset={waitingCount + index - middle}
            isHeld={index === heldIndex}
            isLifted={isLifted}
            getLastDraggedBox={getLastDraggedBox}
            drawDelayMs={drawDelayOf(drawOrder.get(keys[index] ?? ''))}
            onPress={(event) => handlers.current.onPressCard(index, event)}
          >
            <CardView
              cardId={cardId}
              paidCost={handCardCost(combat, index)}
              killsThisTurn={combat.killsThisTurn ?? 0} followUpReady={combat.followUpReady}
              attacker={equipmentHandOwner(combat, index, positionForCard(combat, cardId, index).player)}
              target={soleTargetFor(combat, cardId, index)}
              liveX={liveCardX(cardId, combat)}
              size="fan"
              isSelected={index === heldIndex}
              imbues={cardImbuesAt(combat, index)}
              usesSpent={equipmentHandUsesSpent(combat, index)}
              repeatRemaining={repeatsRemaining(combat, cardId, combat.copies?.hand[index])}
              isImbueTarget={imbueSlots.includes(index)}
              isImbueAimed={index === imbueAimedSlot}
              // While an Imbue aims, the cards it can't go on fade back.
              isFaded={
                imbueSlots.length > 0 &&
                index !== heldIndex &&
                !imbueSlots.includes(index)
              }
              // While imbuing, every card can be tapped (to pick or let go).
              isDisabled={
                imbueSlots.length === 0 && !canPlayCard(combat, index) && !canPlayCardOnSelf(combat, index)
              }
              disabledReason={malaiseLocked ? 'Malaise: Buff cards are locked' : pinnedMovement ? PINNED_REASON : lackOfSpace ? `Needs ${neededTiles} open ${neededTiles === 1 ? 'tile' : 'tiles'}` : undefined}
              onClick={() => handlers.current.onTapCard(index)}
            />
          </HandSlot>
        );
      })}
      {moves.map((move, index) => {
        const slot = movementDragSlot(move);
        return <HandSlot key={move} handIndex={slot} offset={waitingCount + combat.hand.length + index - middle} isHeld={false}
          isLifted={draggedIndex === slot} getLastDraggedBox={getLastDraggedBox}
          drawDelayMs={null} onPress={event => { if (canMove(combat, move) && !imbueSlots.length) handlers.current.onPressCard(slot, event); }}>
          <MovementCard move={move} cost={movementCost(combat, move)} usesRush={movementUsesRush(combat, move)}
            disabled={!canMove(combat, move) || imbueSlots.length > 0}
            blockReason={movementBlockReason(combat, move)} onPlay={() => handlers.current.onTapCard(slot)} />
        </HandSlot>;
      })}
    </div>
  ), [combat, count, draggedIndex, drawOrder, getLastDraggedBox, heldIndex, imbueAimedSlot, imbueSlots, keys, middle, moves, onSkipWait, releasingWaitId, slotWidth, waitCount, waitingCount, lastingGlow, waitSkipDisabled, visibleLasting, demonVolleyPlaying]);
});
