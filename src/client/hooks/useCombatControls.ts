import { isRioSealUid } from '../../shared/game/rioAir';
// ===================================================================
// USE COMBAT CONTROLS
// Controls for a fight. Two ways to play a card, both safe in the feed:
//   TAP   Tap a card. Self-only cards play at once; offensive cards are
//         held. Tap a glowing hero or your portrait to play the held card.
//         Tap the held card again to let the game aim it: it plays at
//         the toughest hero it would kill, else the weakest (for a
//         Target N card, the best N; see autoTargets). So a double tap
//         plays a card in one go.
//   DRAG  Press a card and drag up. How it aims depends on who it hits:
//         ONE HERO  an arrow appears and snaps to a legal hero; drop to
//                   play. (With a self effect too, the card also glows.)
//         AREA      no arrow; every hero it would hit turns red, the
//                   card glows brighter the higher it is pulled, and it
//                   plays once pulled PULL_TO_PLAY_PX up.
//         SELF      no arrow; the card glows the same way.
// While a card is held, legal heroes glow and illegal ones dim. Tapping
// or dropping on a hero focuses it (top HUD + camera lean).
// TARGET N cards take N picks before they fire: each drop on a hero (or
// tap on one while the card is held) adds a pick and keeps the card
// held, and the last pick plays it after LAST_PICK_HOLD_MS, so its mark
// is seen before the card fires. The same hero may be picked again.
// Dropping the card anywhere else (or tapping another card) cancels;
// nothing is spent until the card fires.
// IMBUE cards aim at another card in hand instead (see useImbuePick).
// ===================================================================

import { canMove } from '../../shared/game/movement';
import { openPlacementSlots, placeEffectOf } from '../../shared/game/fieldObjects';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FIELD_ATTR,
  movementAtSlot,
  useCardDrag,
  waitDragSlot,
  type CardBox,
  type CardDrag,
  type CardDrop,
  type HeroAnchor,
  type Point,
} from './useCardDrag';
import {
  affectsHeroes,
  affectsSelf,
  cardAreaTargets,
  targetRuleOf,
} from '../../shared/game/battlefield';
import { getCard, type CardId } from '../../shared/game/cards';
import {
  autoTargets,
  cardPicksRequired,
  repeatsRemaining,
  canPlayCard,
  canPlayCardOnSelf,
  SELF_TARGET_UID,
  aimHitChance,
  aimHasRangePenalty,
  aimCritChance,
  playDamageFactor,
  piercingPreviewTargets,
  cleaveTargetsOf,
  positionForCard,
  targetsFor,
  previewCardPlay,
  wouldFell,
  canReleaseWaitPlay,
  waitSkipCost,
  waitTargetsFor,
} from '../../shared/game/combat';
import {
  cardHasKeyword,
  imbueEffectOf,
  cardImbuesAt,
  imbuedEffects,
  imbueAimOf,
} from '../../shared/game/imbue';
import type { RunAction } from '../../shared/game/run';
import { useImbuePick } from './useImbuePick';
import { playSound } from '../lib/gameAudio';
import type { CombatState } from '../../shared/game/types';

// --- TYPES ---
/** How a hero should look given the card the player is holding. */
export type AimState =
  | 'idle'
  | 'legal'
  | 'locked'
  | 'illegal'
  /** In an area card's blast (red); `struck` once letting go plays it. */
  | 'marked'
  | 'struck';

const EMPTY_PICKS: number[] = [];

/** How a dragged card aims (see the header). */
type AimStyle = { hasArrow: boolean; hasGlow: boolean; isTargeted: boolean };

/** The heroes picked so far for a held Target N card, in order. */
type Picks = { handIndex: number; cardId: CardId; uids: number[] };

/**
 * A hero picked by a held Target N card: Melee marks it with slashes,
 * every other type with a crosshair; `count` is how often it was picked.
 */
export type PickMarker = { kind: 'crosshair' | 'slash'; count: number };

// --- CONSTANTS ---
/** How far (px) the finger must pull an arrowless card up to play it. */
const PULL_TO_PLAY_PX = 56;
/**
 * How long (ms) a Target N card holds after its last pick, so every
 * mark (the last one too) shows before it fires. Input waits meanwhile.
 */
const LAST_PICK_HOLD_MS = 1000;

// --- HELPERS ---
/** Works out whether a card shows an arrow, a glow, or both. */
const aimStyleOf = (cardId: CardId, hasAutomaticAim = false): AimStyle => {
  const isTargeted = !hasAutomaticAim && targetRuleOf(cardId) !== 'none';
  const isArea = !isTargeted && affectsHeroes(cardId);
  return {
    hasArrow: isTargeted,
    hasGlow: affectsSelf(cardId) || isArea,
    isTargeted,
  };
};

/** How brightly a card glows: 0 at rest, 1 once it would play. */
const glowOf = (style: AimStyle, lift: number): number =>
  style.hasGlow ? Math.min(1, lift / PULL_TO_PLAY_PX) : 0;
/** The focused hero if alive, else the first front-row hero. */
const resolveFocus = (combat: CombatState, chosenUid: number | null) => {
  const isAlive = combat.heroes.some((unit) => unit.uid === chosenUid);
  if (isAlive) return chosenUid;
  const front = combat.heroes.find((unit) => unit.row === 'front');
  return front?.uid ?? combat.heroes[0]?.uid ?? null;
};

/**
 * The hero a drag snaps to: the nearest legal hero to the tip, but only
 * while the tip is over the battlefield (back in the hand = no target).
 */
const snapTarget = (
  drag: Pick<CardDrag, 'nearHeroes' | 'isOverField'>,
  legalUids: number[]
): HeroAnchor | null =>
  drag.isOverField
    ? (drag.nearHeroes.find((hero) => legalUids.includes(hero.uid)) ?? null)
    : null;

/** Find the nearest visible empty tile, but never snap from the hand or outside the field. */
function fieldSpotAt(pointer: Point) {
  const underPointer = document.elementFromPoint(pointer.x, pointer.y);
  if (!underPointer || underPointer.closest('.table-console')) return undefined;
  const field = underPointer.closest('.dueling-table')?.querySelector('[' + FIELD_ATTR + ']');
  if (!field) return undefined;
  const bounds = field.getBoundingClientRect();
  if (pointer.x < bounds.left || pointer.x > bounds.right || pointer.y < bounds.top || pointer.y > bounds.bottom) return undefined;
  let nearest: { slot: number; center: Point; distance: number } | undefined;
  for (const spot of field.querySelectorAll<HTMLButtonElement>('button[data-field-slot]')) {
    const box = spot.getBoundingClientRect();
    const center = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    const distance = (center.x - pointer.x) ** 2 + (center.y - pointer.y) ** 2;
    if (!nearest || distance < nearest.distance) nearest = { slot: Number(spot.dataset.fieldSlot), center, distance };
  }
  return nearest;
}

// --- HOOK ---
/** Selection, focus and tap handlers for one fight. */
export const useCombatControls = (
  combat: CombatState,
  submitAction: (action: RunAction, origin?: CardBox) => void,
  isResolving = false,
) => {
  const repeatAim = useRef<{ id: CardId; slot: number; copy: number | undefined; turn: number; returns: number; uid: number } | undefined>(undefined);
  const onAction = useCallback((action: RunAction, origin?: CardBox) => {
    if (action.type === 'playCard') {
      const id = combat.hand[action.handIndex];
      const copy = combat.copies?.hand[action.handIndex];
      const returns = id ? repeatsRemaining(combat, id, copy) : 0;
      repeatAim.current = id && returns > 0 && getCard(id).repeatAfterPlay?.name === 'Reload' && !getCard(id).waitTurns
        ? { id, slot: action.handIndex, copy, turn: combat.turn, returns: returns - 1, uid: action.targetUid }
        : undefined;
    } else if (action.type === 'endTurn') repeatAim.current = undefined;
    submitAction(action, origin);
  }, [combat, submitAction]);
  const [chosenUid, setChosenUid] = useState<number | null>(null);
  const [heldIndex, setHeldIndex] = useState<number | null>(null);
  const [picks, setPicks] = useState<Picks | null>(null);
  // Set while a Target N card waits to fire after its last pick.
  const [isFiring, setIsFiring] = useState(false);
  const fireTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (fireTimer.current) clearTimeout(fireTimer.current);
    },
    []
  );
  const focusUid = resolveFocus(combat, chosenUid);
  const imbue = useImbuePick(combat, onAction);

  // A held card is only valid while it is still in hand and playable.
  const heldCard = heldIndex === null ? undefined : combat.hand[heldIndex];
  const canPlayHeld = useMemo(() => heldIndex !== null && canPlayCard(combat, heldIndex), [combat, heldIndex]);
  const canSelfTargetHeld = useMemo(() => heldIndex !== null && canPlayCardOnSelf(combat, heldIndex), [combat, heldIndex]);
  const isHolding = heldCard !== undefined && (canPlayHeld || canSelfTargetHeld);
  const placement = isHolding && canPlayHeld ? placeEffectOf(getCard(heldCard)) : undefined;
  // Picks only count while their card is still the one held.
  const pickedUids =
    picks &&
    isHolding &&
    picks.handIndex === heldIndex &&
    picks.cardId === heldCard
      ? picks.uids
      : EMPTY_PICKS;

  const legalUids = useMemo(() => isHolding && !placement
    ? targetsFor(combat, heldCard, heldIndex ?? undefined, pickedUids).map((unit) => unit.uid)
    : [], [combat, heldCard, heldIndex, isHolding, placement, pickedUids]);

  const { placementSlots, pickedPlacementSlots } = useMemo(() => {
    if (!placement) return { placementSlots: EMPTY_PICKS, pickedPlacementSlots: EMPTY_PICKS };
    const open = openPlacementSlots(combat, placement);
    return {
      placementSlots: open.filter(slot => !pickedUids.includes(slot)),
      pickedPlacementSlots: pickedUids.filter(slot => open.includes(slot)),
    };
  }, [combat, placement, pickedUids]);

  /** Plays an untargeted card (aimed at the focus) or a targeted one. */
  const playAt = (handIndex: number, targetUid: number | null) =>
    onAction({ type: 'playCard', handIndex, targetUid: targetUid ?? 0 });

  /** Lets go of the held card and forgets its picks. */
  const release = () => {
    setHeldIndex(null);
    setPicks(null);
  };

  /** Reserve one tile; only commit the card when every required tile is selected. */
  function addPlacement(handIndex: number, slot: number, origin?: CardBox) {
    const cardId = combat.hand[handIndex];
    if (!cardId || !canPlayCard(combat, handIndex)) return;
    const effect = placeEffectOf(getCard(cardId));
    if (!effect) return;
    const open = openPlacementSlots(combat, effect);
    if (effect.object === 'iceWall' && open.includes(slot)) {
      release();
      onAction({ type: 'playCard', handIndex, targetUid: slot }, origin);
      return;
    }
    const previous = picks?.handIndex === handIndex && picks.cardId === cardId
      ? picks.uids.filter(uid => open.includes(uid)) : [];
    if (!open.includes(slot) || previous.includes(slot)) return;
    const uids = [...previous, slot];
    if (uids.length < effect.count) {
      setHeldIndex(handIndex);
      setPicks({ handIndex, cardId, uids });
      return;
    }
    release();
    onAction({ type: 'playCard', handIndex, targetUid: uids[0]!, targetUids: uids }, origin);
  }

  /**
   * Fires a Target N card at every picked hero in order, after holding
   * LAST_PICK_HOLD_MS with all its marks showing.
   */
  const fireAfterHold = (handIndex: number, cardId: CardId, uids: number[]) => {
    setPicks({ handIndex, cardId, uids });
    setHeldIndex(handIndex);
    setIsFiring(true);
    fireTimer.current = setTimeout(() => {
      fireTimer.current = null;
      setIsFiring(false);
      release();
      onAction({
        type: 'playCard',
        handIndex,
        targetUid: uids[0] ?? 0,
        targetUids: uids,
      });
    }, LAST_PICK_HOLD_MS);
  };

  /**
   * Adds a pick for the card in `handIndex`. Until the last pick the
   * card stays held; a one-target card then plays at once, a Target N
   * card holds a moment first (see fireAfterHold).
   */
  const addPick = (handIndex: number, uid: number) => {
    const cardId = combat.hand[handIndex];
    if (cardId === undefined) return;
    const isSameCard =
      picks?.handIndex === handIndex && picks.cardId === cardId;
    const uids = [...(isSameCard ? picks.uids : []), uid];
    const targets = cardPicksRequired(combat, cardId);
    if (uids.length < targets) {
      setPicks({ handIndex, cardId, uids });
      setHeldIndex(handIndex);
      return;
    }
    if (targets > 1) return fireAfterHold(handIndex, cardId, uids);
    release();
    playAt(handIndex, uid);
  };

  /**
   * Would letting go play the card, and at whom? Targeted cards need a
   * snapped hero; area and self cards need a pull of PULL_TO_PLAY_PX. `isAimed` says the
   * arrow has a target; a pull-back keeps that aim (for the shrinking
   * arrow) but cancels the drop.
   */
  const resolveDrop = (
    cardId: CardId,
    drop: Omit<CardDrop, 'handIndex'>,
    legal: number[],
    hasAutomaticAim = false
  ): { isLive: boolean; isAimed: boolean; target: HeroAnchor | null } => {
    if (placeEffectOf(getCard(cardId))) return { isLive: false, isAimed: false, target: null };
    const style = aimStyleOf(cardId, hasAutomaticAim);
    if (!style.hasArrow) {
      const isLive = drop.lift >= PULL_TO_PLAY_PX;
      return { isLive, isAimed: false, target: null };
    }
    const target = snapTarget(drop, legal);
    const isAimed = target !== null;
    return { isLive: isAimed && drop.pullBack === 0, isAimed, target };
  };

  const playMovement = (move: NonNullable<ReturnType<typeof movementAtSlot>>) => {
    if (move && canMove(combat, move) && !imbue.isImbuing && !isFiring) {
      release();
      onAction({ type: 'move', move });
    }
  };

  /** Map reserved negative drag slots to paid cards, not real hand indexes. */
  const waitAt = (slot: number) => combat.pendingWaitPlays?.[waitDragSlot(slot)];
  const canSkip = (slot: number) => {
    const spell = waitAt(slot);
    return !!spell && canReleaseWaitPlay(combat, spell) && waitSkipCost(combat, spell) <= combat.energy;
  };
  const waitDropState = (slot: number, drop: Omit<CardDrop, 'handIndex'>) => {
    const spell = waitAt(slot);
    if (!spell || !canSkip(slot)) return { isLive: false, isAimed: false, target: null };
    return resolveDrop(spell.cardId, drop, waitTargetsFor(combat, spell).map(unit => unit.uid));
  };

  /** Drop: play the card if the drop is live, else put it back. */
  const dropCard = ({ handIndex, ...drop }: CardDrop) => {
    if (isFiring) return;
    const move = movementAtSlot(handIndex);
    if (move) {
      if (drop.lift >= PULL_TO_PLAY_PX) playMovement(move);
      return;
    }
    const spell = waitAt(handIndex);
    if (spell) {
      const { isLive, target } = waitDropState(handIndex, drop);
      release();
      if (!isLive) return;
      if (target) setChosenUid(target.uid);
      return onAction({ type: 'skipWait', waitId: spell.id, ...(target && { targetUid: target.uid }) }, drop.card);
    }
    const cardId = combat.hand[handIndex];
    if (cardId === undefined) return release();
    // A dragged Imbue card imbues the glowing card it is let go over.
    if (imbueEffectOf(cardId)) {
      release();
      return imbue.drop();
    }
    const place = placeEffectOf(getCard(cardId));
    if (place) {
      const slot = place.object === 'iceWall'
        ? drop.isOverField && drop.pullBack === 0 ? openPlacementSlots(combat, place)[0] : undefined
        : fieldSpotAt(drop.pointer)?.slot;
      if (slot !== undefined) addPlacement(handIndex, slot, drop.card);
      else if (!pickedPlacementSlots.length) release();
      return;
    }
    if (drop.selfPoint) {
      release();
      if (canPlayCardOnSelf(combat, handIndex)) playAt(handIndex, SELF_TARGET_UID);
      return;
    }
    if (!canPlayCard(combat, handIndex)) return release();
    const legal = targetsFor(combat, cardId, handIndex, handIndex === heldIndex ? pickedUids : []).map((unit) => unit.uid);
    const { isLive, target } = resolveDrop(cardId, drop, legal, !!imbueAimOf(combat, handIndex));
    if (!isLive) return release();
    if (!target) {
      release();
      return playAt(handIndex, focusUid);
    }
    setChosenUid(target.uid);
    addPick(handIndex, target.uid);
  };

  /** Drag start: hold the card so legal heroes light up. */
  const startDrag = (handIndex: number) => {
    if (isFiring) return;
    if (movementAtSlot(handIndex) || waitAt(handIndex)) return release();
    if (picks && picks.handIndex !== handIndex) setPicks(null);
    setHeldIndex(canPlayCard(combat, handIndex) || canPlayCardOnSelf(combat, handIndex) ? handIndex : null);
  };

  const drags = useCardDrag(startDrag, dropCard);
  const { drag, wasDrag } = drags;
  /**
   * Pointer down on a card: no drag while an Imbue card is choosing, but
   * the press still clears the last drag (the Imbue card's own drag), or
   * its click would be thrown away as a post-drag click.
   */
  const pressCard: typeof drags.pressCard = (handIndex, event) => {
    if (imbue.isImbuing) return drags.pressWithoutDrag();
    drags.pressCard(handIndex, event);
  };
  // SNAPPING AND GLOW: worked out fresh from the live drag each render.
  const draggedWait = drag ? waitAt(drag.handIndex) : undefined;
  const dragCard = draggedWait?.cardId ?? (drag ? combat.hand[drag.handIndex] : undefined);
  const dragStyle = dragCard === undefined ? null : aimStyleOf(dragCard, !!imbueAimOf(combat, drag?.handIndex));
  // IMBUE DRAG: an Imbue card being dragged aims at cards in hand.
  const imbueDragIndex =
    drag && dragCard !== undefined && imbueEffectOf(dragCard)
      ? drag.handIndex
      : null;
  const { followDrag } = imbue;
  useEffect(() => followDrag(imbueDragIndex), [followDrag, imbueDragIndex]);
  const selfTargetAvailable =
    !isFiring && !imbue.isImbuing && heldIndex !== null && isHolding &&
    canSelfTargetHeld;
  const selfTargetLocked = !!drag?.selfPoint && drag.handIndex === heldIndex && selfTargetAvailable;
  const isDraggingPlacement = !!drag && dragCard !== undefined && !!placeEffectOf(getCard(dragCard));
  const chosenSpot = drag && isDraggingPlacement ? fieldSpotAt(drag.pointer) : undefined;
  const activePlacementSlot = chosenSpot && placementSlots.includes(chosenSpot.slot) ? chosenSpot.slot : undefined;
  const dropState = isDraggingPlacement
    ? { isLive: placement?.object === 'iceWall'
      ? Boolean(drag?.isOverField && !drag.pullBack && placementSlots.length)
      : activePlacementSlot !== undefined, isAimed: true, target: null }
    : draggedWait && drag ? waitDropState(drag.handIndex, drag) : selfTargetLocked
    ? { isLive: true, isAimed: true, target: null }
    : drag && !drag.selfPoint && dragCard !== undefined && drag.handIndex === heldIndex && canPlayHeld
      ? resolveDrop(dragCard, drag, legalUids, !!imbueAimOf(combat, drag.handIndex))
      : { isLive: false, isAimed: false, target: null };
  const isDropLive = dropState.isLive;
  // The lock lets go as soon as a pull-back starts.
  const hoverUid = isDropLive ? (dropState.target?.uid ?? null) : null;
  // TARGET PICK: a crisp click each time the aim locks onto a new target.
  useEffect(() => { if (hoverUid !== null) playSound('targetPick', 1, .6); }, [hoverUid]);
  /**
   * True when letting go here would kill the locked hero: the picks
   * already made for this card plus this one, run through the engine.
   */
  const dragIndex = drag?.handIndex;
  const priorPicks = dragIndex === heldIndex ? pickedUids : EMPTY_PICKS;
  // One preview for both the main lock and every piercing arrow.
  const dragForecast = useMemo(() => dragIndex !== undefined && hoverUid !== null
    ? previewCardPlay(combat, dragIndex, [...priorPicks, hoverUid])
    : null, [combat, dragIndex, priorPicks, hoverUid]);
  const isLethal = hoverUid !== null && (dragForecast?.felled.has(hoverUid) ?? false);
  /** Use the same combat preview for a raised card, a drag or a piercing lock. */
  const aimModifiersOn = useCallback((index: number | null | undefined, uid: number | null) => {
    if (index == null || uid === null) return {};
    const cardId = combat.hand[index];
    const unit = combat.heroes.find(hero => hero.uid === uid);
    if (cardId === undefined || !unit) return {};
    const card = getCard(cardId);
    const imbues = cardImbuesAt(combat, index);
    const dealsDamage = [...card.effects, ...imbuedEffects(imbues)].some(
      effect => effect.kind === 'damage' || effect.kind === 'reap'
    );
    return {
      isOutOfRange: !!combat.player.legacyRangeRules && aimHasRangePenalty(combat, index, unit),
      hitChance: aimHitChance(combat, index, unit),
      critChance: aimCritChance(combat, index, unit),
      ...(card.type === 'magic' && { critColor: 'var(--color-magic)' }),
      damageFactor: dealsDamage
        ? playDamageFactor(positionForCard(combat, cardId, index).player, unit, card, cardHasKeyword(cardId, imbues, 'rampage'))
        : 1,
    };
  }, [combat]);
  const dragModifiersOn = useCallback((uid: number | null) => ({
    ...aimModifiersOn(dragIndex, uid),
    bleedDamage: uid === null ? 0 : dragForecast?.bleedDamage.get(uid) ?? 0,
  }), [aimModifiersOn, dragIndex, dragForecast]);
  const aimModifiers = useMemo(() => dragModifiersOn(hoverUid), [dragModifiersOn, hoverUid]);
  /**
   * PREVIEW: while a card is raised (tapped, not dragged), the heroes a
   * second tap would hit (see autoTargets), each once, and which of
   * them it would kill. Picks already made are left out: they show
   * their own marks.
   */
  const autoAimUids =
    isHolding && heldIndex !== null && targetRuleOf(heldCard) !== 'none' && !imbueAimOf(combat, heldIndex) && !drag && !isFiring
      ? [...new Set(autoTargets(combat, heldIndex, pickedUids))].filter(
          (uid) => !pickedUids.includes(uid)
        )
      : [];
  /** True when the raised card's previewed hit on `uid` would kill. */
  const isAutoAimLethal = (uid: number, primaryUid = uid): boolean =>
    heldIndex !== null && wouldFell(combat, heldIndex, [primaryUid], uid);
  /** How far the arrow has shrunk back toward the card (0..1). */
  const arrowRetract = selfTargetLocked ? 0 : drag?.pullBack ?? 0;
  /** How brightly the dragged card glows (self cards only). */
  const selfGlow = drag && movementAtSlot(drag.handIndex) ? Math.min(1, drag.lift / PULL_TO_PLAY_PX) : drag && dragStyle ? glowOf(dragStyle, drag.lift) : 0;
  /**
   * Where the arrow points: the snapped hero (or the tip, for untargeted
   * cards). Null while nothing is aimed at, or for self-only cards, so
   * the arrow stays hidden until it has somewhere to fly to.
   */
  const aimPoint: Point | null = isDraggingPlacement && drag
    ? activePlacementSlot !== undefined ? chosenSpot?.center ?? drag.pointer : drag.pointer
    : dropState.isAimed
    ? (selfTargetLocked ? drag?.selfPoint ?? null : dropState.target?.point ?? drag?.tip ?? null)
    : null;

  // PIERCING: connect the hit order, not the pointer-distance order of nearHeroes.
  const pierceUids = useMemo(() => dragIndex !== undefined && hoverUid !== null
    ? piercingPreviewTargets(combat, dragIndex, hoverUid).map(unit => unit.uid) : [], [combat, dragIndex, hoverUid]);
  const pierceModifiers = useMemo(() => new Map(pierceUids.map(uid => [
    uid, dragModifiersOn(uid),
  ])), [pierceUids, dragModifiersOn]);
  const pierceAimPoints = pierceUids.flatMap(uid => {
    const anchor = drag?.nearHeroes.find(hero => hero.uid === uid);
    return anchor ? [{
      ...anchor,
      modifiers: pierceModifiers.get(uid) ?? {},
      isLethal: dragForecast?.felled.has(uid) ?? false,
    }] : [];
  });
  const autoAimChains = new Map(autoAimUids.map(uid => [uid, heldIndex === null ? [] :
    piercingPreviewTargets(combat, heldIndex, uid).map(unit => unit.uid)]));

  // AREA CARDS: the heroes in the blast, shown red while it is held.
  const blastUids = useMemo(() =>
    isHolding && (targetRuleOf(heldCard) === 'none' || !!imbueAimOf(combat, heldIndex ?? undefined))
      ? cardAreaTargets(combat.heroes, heldCard).map((unit) => unit.uid)
      : [], [combat.heroes, heldCard, isHolding]);
  const isArea = blastUids.length > 0;
  // SHOCKWAVE CLEAVE: every hero the held strike will hit.
  const cleaveUids = useMemo(() => isHolding
    ? (cleaveTargetsOf(combat, heldCard) ?? []).map((unit) => unit.uid)
    : [], [combat, heldCard, isHolding]);
  const isCleaveAimed = isDropLive && cleaveUids.some((uid) => uid === dropState.target?.uid);

  /** How a hero should look given the held card and the drag. */
  const waitLegalUids = useMemo(() => draggedWait
    ? new Set(waitTargetsFor(combat, draggedWait).map(unit => unit.uid))
    : null, [combat, draggedWait]);
  const aimOf = useCallback((uid: number): AimState => {
    if (draggedWait && affectsHeroes(draggedWait.cardId)) {
      if (targetRuleOf(draggedWait.cardId) === 'none') return isDropLive ? 'struck' : 'marked';
      if (uid === hoverUid) return 'locked';
      return waitLegalUids?.has(uid) ? 'legal' : 'illegal';
    }
    if (isHolding && getCard(heldCard).effects.some(effect => effect.kind === 'repair'))
      return legalUids.includes(uid) ? (uid === hoverUid ? 'locked' : 'legal') : 'idle';
    // Self-only cards (guard, draw ...) leave every hero alone.
    const isAimingHeroes = isHolding && affectsHeroes(heldCard);
    if (!isAimingHeroes || selfTargetLocked) return 'idle';
    if (isArea) {
      if (!blastUids.includes(uid)) return 'illegal';
      return isDropLive ? 'struck' : 'marked';
    }
    if (pierceUids.includes(uid)) return 'locked';
    if (isCleaveAimed && cleaveUids.includes(uid))
      return 'locked'; // SHOCKWAVE: the whole Cleave lights up together
    if (!legalUids.includes(uid)) return 'illegal';
    return uid === hoverUid ? 'locked' : 'legal';
  }, [draggedWait, waitLegalUids, isDropLive, hoverUid, isHolding, heldCard, legalUids,
    selfTargetLocked, isArea, blastUids, pierceUids, isCleaveAimed, cleaveUids]);

  /** Plays the card at the heroes the game picks (see autoTargets). */
  const autoPlay = (handIndex: number, cardId: CardId) => {
    const selectedSeal = chosenUid !== null && isRioSealUid(chosenUid) && targetsFor(combat, cardId, handIndex).some(unit => unit.uid === chosenUid);
    const uids = autoTargets(combat, handIndex, selectedSeal && !pickedUids.length ? [chosenUid] : pickedUids);
    if (uids.length === 0) return release();
    if (uids.length > 1) return fireAfterHold(handIndex, cardId, uids);
    release();
    playAt(handIndex, uids[0] ?? null);
  };

  /**
   * Card tap: play untargeted cards, otherwise hold it; tapping the held
   * card again plays it at the best target (autoPlay).
   */
  const tapCard = (handIndex: number) => {
    if (wasDrag() || isFiring || isResolving) return; // a post-drag click, or mid-fire
    const move = movementAtSlot(handIndex);
    if (move) return playMovement(move);
    if (imbue.isImbuing) {
      if (handIndex === imbue.imbuingIndex) return imbue.cancel();
      return imbue.pick(handIndex);
    }
    const cardId = combat.hand[handIndex];
    if (cardId === undefined) return;
    const canPlayNormally = canPlayCard(combat, handIndex);
    if (!canPlayNormally && !canPlayCardOnSelf(combat, handIndex)) return;
    const repeat = repeatAim.current;
    const copy = combat.copies?.hand[handIndex];
    if (canPlayNormally && heldIndex === null && repeat?.id === cardId && repeat.turn === combat.turn &&
        (copy !== undefined ? repeat.copy === copy : repeat.slot === handIndex) && repeatsRemaining(combat, cardId, copy) === repeat.returns) {
      const remembered = targetsFor(combat, cardId, handIndex).some(unit => unit.uid === repeat.uid) ? repeat.uid : undefined;
      const uid = remembered ?? autoTargets(combat, handIndex)[0];
      if (uid !== undefined) return playAt(handIndex, uid);
    }
    if (imbueEffectOf(cardId)) {
      release();
      return imbue.begin(handIndex);
    }
    const placementEffect = placeEffectOf(getCard(cardId));
    if (placementEffect) {
      const open = openPlacementSlots(combat, placementEffect);
      release();
      const first = open[0];
      if (canPlayNormally && placementEffect.object === 'iceWall' && first !== undefined) {
        return onAction({ type: 'playCard', handIndex, targetUid: first });
      }
      if (canPlayNormally && heldIndex === handIndex && first !== undefined) {
        const ready = pickedPlacementSlots.filter(slot => open.includes(slot));
        const slots = [...ready, ...open.filter(slot => !ready.includes(slot))].slice(0, placementEffect.count);
        const targetUid = slots[0];
        if (targetUid !== undefined) return onAction({ type: 'playCard', handIndex, targetUid, targetUids: slots });
      }
      if (canPlayNormally) setHeldIndex(handIndex);
      return;
    }
    if ((targetRuleOf(cardId) === 'none' || !!imbueAimOf(combat, handIndex)) && (!affectsHeroes(cardId) || heldIndex === handIndex) && canPlayNormally) {
      release();
      return playAt(handIndex, focusUid);
    }
    if (heldIndex === handIndex) {
      if (canPlayNormally) return autoPlay(handIndex, cardId);
      return release();
    }
    release();
    setHeldIndex(handIndex);
  };

  /** Portrait tap while a card is raised: aim at yourself rather than an enemy. */
  const tapSelf = () => {
    if (!selfTargetAvailable || heldIndex === null) return;
    release();
    playAt(heldIndex, SELF_TARGET_UID);
  };

  /** Hero tap: focus it, and pick it for the held card if it may hit it. */
  const tapHero = (uid: number) => {
    if (isFiring) return;
    setChosenUid(uid);
    if (isHolding && heldIndex !== null && legalUids.includes(uid))
      addPick(heldIndex, uid);
  };

  /** Ends the turn and drops any held card. */
  const endTurn = () => {
    if (isFiring) return;
    release();
    imbue.cancel();
    onAction({ type: 'endTurn' });
  };

  /** The pick marker on a hero for the held card, or null if unpicked. */
  const pickMarkerOf = useCallback((uid: number): PickMarker | null => {
    const count = pickedUids.filter((picked) => picked === uid).length;
    if (count === 0 || heldCard === undefined) return null;
    const kind = getCard(heldCard).type === 'melee' ? 'slash' : 'crosshair';
    return { kind, count };
  }, [heldCard, pickedUids]);

  return {
    // Focus stays put while dragging, so the camera never slides a hero
    // out from under the finger; the drop focuses the target.
    focusUid,
    selectedUid: chosenUid,
    /** The hero the drag has locked onto, if any (for the top plate). */
    hoverUid,
    heldIndex: imbue.isImbuing
      ? imbue.imbuingIndex
      : isHolding
        ? heldIndex
        : null,
    /** Hand slots the raised Imbue card may imbue (empty otherwise). */
    imbueSlots: imbue.slots,
    imbueArrow: imbue.arrow,
    /** The slot the live imbue arrow points at (it pulses), or null. */
    imbueAimedSlot: imbue.arrow?.isLive ? imbue.arrow.slot : null,
    drag,
    draggedWait,
    disarmTrap: (uid: number) => {
      if (isFiring) return;
      release();
      onAction({ type: 'disarmTrap', uid });
    },
    tapWait: (waitId: string) => { if (!wasDrag() && !isFiring && !imbue.isImbuing) onAction({ type: 'skipWait', waitId }); },
    aimPoint,
    /** Arrows to the heroes a locked Piercing card also hits. */
    pierceAimPoints,
    isDropLive,
    isLethal,
    aimModifiers,
    autoAimUids,
    autoAimChains,
    isAutoAimLethal,
    autoAimModifiersOn: (uid: number) => aimModifiersOn(heldIndex, uid),
    arrowRetract,
    selfGlow,
    aimOf,
    pickMarkerOf,
    pressCard,
    getLastDraggedBox: drags.getLastDraggedBox,
    tapCard,
    tapHero,
    placementKind: placement?.object,
    placementSlots,
    pickedPlacementSlots,
    activePlacementSlot,
    placeAt: (slot: number) => {
      if (heldIndex === null || !placementSlots.includes(slot) || isFiring) return;
      addPlacement(heldIndex, slot);
    },
    tapSelf,
    selfTargetAvailable,
    selfTargetLocked,
    endTurn,
  } as const;
};
