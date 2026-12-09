import { shuffle } from '../../shared/game/rng';
// ===================================================================
// USE PLAYER SHOTS
// Your Range and Magic cards fire before they land: an arrow or a
// magic bolt zips from the card itself (where it was released: the
// dragged card, or its slot in the hand) to each hero it hits, one per hit,
// staggered like the hits themselves (HIT_STAGGER_MS), so each impact
// lands as its shot arrives. The view waits PLAYER_SHOT_FLIGHT_MS
// before playing the card, then the hits pop on arrival.
// Melee cards swing instead: a silver cut crosses every hero the card
// hits, one per hit, each a different cut (see MeleeSweep and
// content/meleeSweeps.ts), MELEE_SWEEP_MS before the red slices land.
// ===================================================================

import { useCallback, useRef, useState } from 'react';
import { cardAreaTargets } from '../../shared/game/battlefield';
import { getCard, type CardId } from '../../shared/game/cards';
import { meteorDelayOf } from '../lib/meteorShower';
import { cleaveTargetsOf, playCardSteps } from '../../shared/game/combat';
import type { PlayCardAction } from '../../shared/game/run';
import type { CombatState, MagicElement } from '../../shared/game/types';
import { randomSweepStyle, sweepStyleFor, type SweepStyleId } from '../content/meleeSweeps';
import { sweepAcross, type SweepFlight } from '../lib/meleeSweep';
import { MOMENTUM_DUST_MS, MOMENTUM_SWEEP_GROWTH, momentumTierOf, type MomentumDust, type MomentumTier } from '../lib/momentumImpact';
import { seeded } from '../lib/seeded';
import { BANSHEE_GHOST_TAIL, fanRouteOf, isBansheeCurse, type BansheeCurse } from '../lib/hexVolley';
import type {
  ProjectileFlight,
  ProjectileKind,
} from '../components/game/combat/Projectile';
import {
  DRAGGED_CARD_ATTR,
  HAND_SLOT_ATTR,
  VILLAIN_ANCHOR_ATTR,
  type Point,
} from './useCardDrag';
import { HIT_STAGGER_MS } from './useCardHits';
import { afflictionPointOf, bodyPointOf } from './useHitPops';
import { FIREBALL_FALL_MS, HEX_LIGHTNING_FLIGHT_MS, HEX_SHOT_FLIGHT_MS, HEX_WAVE_FLIGHT_MS, isAreaFireSpell } from '../lib/combatFx';
import { DEMON_ARROW_FALL_MS } from '../lib/waitMotion';
import { DENSE_FIRE_TARGETS, fireballPowerOf } from '../lib/effectScale';

// --- TYPES ---
/** What a played Melee card swings: at whom, how many times. */
export type SweepPlan = {
  cardId: CardId;
  blunt: boolean;
  targetUids: number[];
  hits: number;
  /** Set when the blow spends Momentum: a wider swing and a dust burst. */
  momentumTier?: MomentumTier | undefined;
};

/** What a played card fires: which shot, at whom, how many times. */
export type ShotPlan = {
  kind: ProjectileKind;
  /** The played card's place in the hand (where its shots launch). */
  handIndex?: number;
  origin?: Point;
  targetUids: number[];
  hits: number;
  firePower?: ReadonlyMap<number, number> | undefined;
  /** Fly from each target back to your portrait (Consume Curses drawing the Hex out). */
  toVillain?: boolean | undefined;
  /** Each shot's flight time (ms), when slower than its kind's. */
  flightMs?: number | undefined;
  /** Banshees fan out along wide curves from their source (Doom, Consume Curses; see fanRouteOf). */
  fanRoute?: boolean | undefined;
  /** Banshees start small and grow as they fly (Consume Curses drawing the Hex out). */
  grow?: boolean | undefined;
  /** When the hits land, if later than one flight (a swarm, ms). */
  landsAfterMs?: number | undefined;
  /** Which curse each wave of banshees carries (wave = hit index). */
  curses?: readonly BansheeCurse[] | undefined;
  /** How much each wave's curse sends (sizes its banshee and trail). */
  curseAmounts?: readonly number[] | undefined;
  meteorShower?: boolean | undefined;
  /** Launch all targets in one hit together, then stagger the next hit. */
  waveStaggerMs?: number;
  startDelayMs?: number;
  /** A Magic card's element (its bolts' colours). */
  element?: MagicElement | undefined;
};

// --- CONSTANTS ---
/** A shot's flight time (matches --animate-hero-shot). */
const PLAYER_SHOT_FLIGHT_MS = 220;
export const flightTimeOf = (kind: ProjectileKind) =>
  kind === 'fireball' ? FIREBALL_FALL_MS : kind === 'hex' ? HEX_SHOT_FLIGHT_MS : kind === 'hexLightning' ? HEX_LIGHTNING_FLIGHT_MS : kind === 'hexWave' ? HEX_WAVE_FLIGHT_MS : kind === 'demonArrow' ? DEMON_ARROW_FALL_MS : PLAYER_SHOT_FLIGHT_MS;
/** A melee swing crosses its targets in this long, then the hits land. */
export const MELEE_SWEEP_MS = 200;
/**
 * How long a sweep stays mounted: .melee-sweep (340 ms, index.css) plus
 * the latest stroke delay in SWEEP_STYLES (the cross's 90 ms).
 */
const SWEEP_LIFETIME_MS = 460;

// --- HELPERS ---
/**
 * What a card fires when played this way, or null for a card that
 * fires nothing (Melee, curses, buffs, or no damage at all).
 */
/** Reuse the pre-Wait seeded target order for both flight and impact. */
export const meteorTargetOrder = (combat: CombatState, targets: readonly number[]): number[] =>
  shuffle(combat.rng ^ combat.turn ^ (combat.discardPile.length * 7919), [...targets])[0];

/** Resolve the same seeded aim as the engine before the meteor falls. */
const randomFireTarget = (combat: CombatState, first?: CombatState): number[] => {
  const target = first?.heroes.find(unit => {
    const previous = combat.heroes.find(hero => hero.uid === unit.uid);
    return previous && (previous.hp !== unit.hp || previous.guard !== unit.guard ||
      previous.missedShots !== unit.missedShots || previous.armorSoaked !== unit.armorSoaked);
  });
  return target ? [target.uid] : [];
};

/**
 * A curse card that fires nothing else sends its curses as banshees, one
 * per curse it lays (each curse its own look, in card order), from the card
 * to each target; Reap shoots purple lightning; a Hex card that shoves sends
 * a pressure wave. A damaging card keeps its own swing or shot, and randomly
 * aimed curses are skipped (their target is only known once the card resolves).
 */
const curseShotPlanOf = (combat: CombatState, action: PlayCardAction, cardId: CardId): ShotPlan | null => {
  const { effects } = getCard(cardId);
  const aimed = action.targetUids ?? [action.targetUid ?? -1];
  // Doom now rolls random curses, but it still uses its original authored swarm.
  // Route it before the fixed-curse filter, which cannot see randomCurses.
  if (cardId === 'doom') return doomSwarmPlan(action.handIndex, aimed);
  const randomCurses = effects.find(effect => effect.kind === 'randomCurses');
  if (randomCurses && randomCurses.amount > 0) {
    const hits = Math.min(DOOM_SWARM_SIZE, randomCurses.amount);
    return { kind: 'hex', handIndex: action.handIndex, targetUids: aimed, hits,
      waveStaggerMs: DOOM_SWARM_GAP_MS, flightMs: DOOM_SWARM_FLIGHT_MS, fanRoute: hits > 1,
      landsAfterMs: (hits - 1) * DOOM_SWARM_GAP_MS + DOOM_SWARM_FLIGHT_MS };
  }
  // Reap calls purple lightning, like its card art, down on its target.
  const reapEffect = effects.find((effect) => effect.kind === 'reap');
  if (reapEffect) {
    // Force Reap has no aim: a bolt falls on every enemy its area reaches (the Frontline).
    const struck = reapEffect.target === 'all'
      ? cardAreaTargets(combat.heroes.filter(unit => unit.hp > 0), cardId).map(unit => unit.uid) : aimed;
    return { kind: 'hexLightning', handIndex: action.handIndex, targetUids: struck, hits: 1 };
  }
  if (effects.some((effect) => effect.kind === 'damage')) return null;
  const consume = effects.find((effect) => effect.kind === 'consumeHex');
  if (consume) return consumeHexPlan(combat, action, cardId, consume.target === 'all');
  const curses = effects.flatMap((effect) => isBansheeCurse(effect.kind) && 'target' in effect && effect.target !== 'random' ? [effect] : []);
  const lead = curses[0];
  if (!lead) return null;
  const targetUids = 'target' in lead && lead.target === 'all'
    ? cardAreaTargets(combat.heroes, cardId).map((unit) => unit.uid)
    : aimed;
  const hex = effects.find((effect) => effect.kind === 'hex');
  // A Hex card that shoves (Force Push, Divergence) sends a purple pressure wave instead.
  if (hex && effects.some((effect) => effect.kind === 'push'))
    return { kind: 'hexWave', handIndex: action.handIndex, targetUids, hits: 1 };
  const kinds = curses.map((effect) => effect.kind as BansheeCurse);
  // How much each curse sends sizes its banshee (Doom's Hex 33 is huge).
  const curseAmounts = curses.map((effect) => ('amount' in effect ? effect.amount : 1));
  return { kind: 'hex', handIndex: action.handIndex, targetUids, hits: kinds.length, curses: kinds, curseAmounts };
};

/**
 * CONSUME HEX: the Hex is drawn out of each target as banshees flying
 * back to your portrait, more the more Hex it held (one per
 * HEX_PER_DRAWN_BANSHEE, up to MAX_DRAWN_BANSHEES each); the heal plays
 * once the last one reaches you.
 */
const HEX_PER_DRAWN_BANSHEE = 3;
const MAX_DRAWN_BANSHEES = 12;
/** Even a little Hex draws out a visible stream, never a lone banshee. */
const MIN_DRAWN_BANSHEES = 4;
/** Gap between drawn-out banshees leaving a target (ms): wide enough to see each one emerge. */
const DRAWN_BANSHEE_GAP_MS = 110;
/** Each drawn-out banshee's flight (ms): slow enough to watch it grow on the way to you. */
const DRAWN_BANSHEE_FLIGHT_MS = 750;
const consumeHexPlan = (combat: CombatState, action: PlayCardAction, cardId: CardId, all: boolean): ShotPlan | null => {
  const targetUids = all ? cardAreaTargets(combat.heroes, cardId).map((unit) => unit.uid) : (action.targetUids ?? [action.targetUid ?? -1]);
  const hex = Math.max(0, ...targetUids.map((uid) => combat.heroes.find((unit) => unit.uid === uid)?.statuses.hex ?? 0));
  if (!hex) return null;
  const count = Math.min(MAX_DRAWN_BANSHEES, Math.max(MIN_DRAWN_BANSHEES, Math.ceil(hex / HEX_PER_DRAWN_BANSHEE)));
  const curseAmounts = Array.from({ length: count }, () => Math.max(1, Math.round(hex / count)));
  return {
    kind: 'hex', handIndex: action.handIndex, targetUids, hits: count, waveStaggerMs: DRAWN_BANSHEE_GAP_MS,
    curses: curseAmounts.map(() => 'hex'), curseAmounts, toVillain: true, fanRoute: true, grow: true,
    flightMs: DRAWN_BANSHEE_FLIGHT_MS,
    landsAfterMs: (count - 1) * DRAWN_BANSHEE_GAP_MS + DRAWN_BANSHEE_FLIGHT_MS,
  };
};

/**
 * DOOM SWARM: Doom looses DOOM_SWARM_SIZE banshees from the card, a
 * quick stream of spirits from tiny to large (most small) ending in one huge one
 * carrying all 33 Hex; the hit lands as the last arrives.
 */
const DOOM_SWARM_SIZE = 20;
/** Gap between Doom's banshees leaving the card (ms). */
const DOOM_SWARM_GAP_MS = 90;
/** Each of Doom's banshees takes this long to reach the target: slow, so the swarm lingers. */
const DOOM_SWARM_FLIGHT_MS = 900;
const doomSwarmPlan = (handIndex: number, targetUids: number[]): ShotPlan => {
  const curseAmounts = Array.from({ length: DOOM_SWARM_SIZE }, (_, i) =>
    i === DOOM_SWARM_SIZE - 1 ? 33 : 1 + Math.round(seeded(i, 33) ** 2 * 19));
  return {
    kind: 'hex', handIndex, targetUids, hits: DOOM_SWARM_SIZE, waveStaggerMs: DOOM_SWARM_GAP_MS,
    curses: curseAmounts.map(() => 'hex'), curseAmounts, flightMs: DOOM_SWARM_FLIGHT_MS, fanRoute: true,
    landsAfterMs: (DOOM_SWARM_SIZE - 1) * DOOM_SWARM_GAP_MS + DOOM_SWARM_FLIGHT_MS,
  };
};

export const shotPlanOf = (
  combat: CombatState,
  action: PlayCardAction
): ShotPlan | null => {
  const cardId = combat.hand[action.handIndex];
  if (cardId === undefined) return null;
  const card = getCard(cardId);
  const { type, effects, element } = card;
  const damage = effects.find((effect) => effect.kind === 'damage');
  const fire = type === 'magic' && element === 'fire';
  const fireball = isAreaFireSpell(card);
  const burn = element === 'fire' ? effects.find(effect => effect.kind === 'burn') : undefined;
  const payload = damage ?? (burn?.self ? undefined : burn);
  if (!payload || (type !== 'range' && type !== 'magic')) return curseShotPlanOf(combat, action, cardId);
  // A seeded preview includes the Burn rider, even if it lands after the hit.
  const fireSteps = fireball || (fire && payload.target === 'random') ? playCardSteps(
    combat, action.handIndex, action.targetUid, action.targetUids, action.imbueIndex,
  ) : undefined;
  const firePower = fireball && fireSteps ? new Map(combat.heroes.map(unit => {
    const resolved = fireSteps.findLast(step => step.heroes.some(hero => hero.uid === unit.uid))
      ?.heroes.find(hero => hero.uid === unit.uid);
    if (!resolved) return [unit.uid, 0];
    // Keep the fire hit and immediate Burn, not extra damage from chained afflictions.
    const extra = (resolved.shockDamageTaken ?? 0) - (unit.shockDamageTaken ?? 0) +
      (resolved.hexDamageTaken ?? 0) - (unit.hexDamageTaken ?? 0) +
      (resolved.poisonDamageTaken ?? 0) - (unit.poisonDamageTaken ?? 0) +
      (resolved.bleedTaken ?? 0) - (unit.bleedTaken ?? 0);
    return [unit.uid, fireballPowerOf(unit.statuses.burn, resolved.statuses.burn, resolved.damageTaken - unit.damageTaken - extra, unit.maxHp)];
  })) : undefined;
  const meteorShower = fireball && !damage && payload.kind === 'burn' && payload.target === 'all';
  const targetUids =
    payload.target === 'all'
      ? cardAreaTargets(combat.heroes, cardId).map((unit) => unit.uid)
      : fire && payload.target === 'random' ? randomFireTarget(combat, fireSteps?.[0])
        : (action.targetUids ?? [action.targetUid ?? -1]);
  return {
    kind: fireball ? 'fireball' : type === 'range' ? 'arrow' : 'bolt',
    handIndex: action.handIndex,
    targetUids: meteorShower ? meteorTargetOrder(combat, targetUids) : targetUids,
    hits: damage?.hits ?? 1,
    meteorShower,
    firePower,
    element,
  };
};

/**
 * What a Melee card's swing crosses when played this way (every hero it
 * hits, once per hit), or null for any other card or one with no damage.
 */
export const sweepPlanOf = (
  combat: CombatState,
  action: PlayCardAction
): SweepPlan | null => {
  const cardId = combat.hand[action.handIndex];
  if (cardId === undefined) return null;
  const { type, effects, edge } = getCard(cardId);
  const damage = effects.find((effect) => effect.kind === 'damage');
  const bleedBurst = effects.some(effect => effect.kind === 'reap' && effect.consumeBleed);
  const payload = damage ?? effects.find(effect => effect.kind === 'burn') ?? (bleedBurst ? { target: 'one' as const } : undefined);
  if (!payload || type !== 'melee') return null;
  const cleave = cleaveTargetsOf(combat, cardId);
  const targetUids =
    payload.target === 'all'
      ? cardAreaTargets(combat.heroes, cardId).map((unit) => unit.uid)
      : cleave
        ? cleave.map((unit) => unit.uid)
        : (action.targetUids ?? [action.targetUid ?? -1]);
  return { cardId, targetUids, hits: combat.player.statuses.hitLimit > 0 ? 1 : damage?.hits ?? 1, blunt: edge === 'blunt',
    momentumTier: momentumTierOf(combat.player) };
};

/**
 * Where a card's shots leave from, nearest first: the card being
 * dragged, else that card's own slot in the hand (held or not: an area
 * card plays on a single tap, never held), else your portrait as a last
 * resort. Read as the card is released, so it is still where you let go.
 */
const shotOriginSelectors = (handIndex: number): readonly string[] => [
  `[${DRAGGED_CARD_ATTR}]`,
  `[${HAND_SLOT_ATTR}="${handIndex}"]`,
  `[${VILLAIN_ANCHOR_ATTR}]`,
];

/** The centre of the first shot origin on screen, or null. */
const launchPoint = (handIndex: number): Point | null => centreOf(shotOriginSelectors(handIndex)
  .map((selector) => document.querySelector(selector))
  .find((element) => element !== null));

/** The centre of an element on screen, or null when it isn't there. */
/** The launching card's box on screen (same search as launchPoint), or null. */
const launchRect = (handIndex: number): DOMRect | null => shotOriginSelectors(handIndex)
  .map((selector) => document.querySelector(selector))
  .find((element) => element !== null)?.getBoundingClientRect() ?? null;

/**
 * PERSPECTIVE: how small a banshee ends, for how far up the field (so
 * how far back) its target stands: 1 beside the card, down to 0.35 at the
 * top of the screen. Its own size still scales with the curse it carries.
 */
const depthOf = (start: Point, end: Point): number =>
  Math.min(1, Math.max(0.35, 0.35 + 0.65 * (end.y / Math.max(1, start.y))));

/** How wide a unit's body spreads the banshees drawn out of it (px). */
const UNIT_ROUTE_SPREAD_PX = 36;

const centreOf = (element: Element | null | undefined): Point | null => {
  const rect = element?.getBoundingClientRect();
  return rect ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 } : null;
};

// --- HOOK ---
/** Your shots in flight, and fire() to loose a card's shots. */
export const usePlayerShots = () => {
  const [shots, setShots] = useState<ProjectileFlight[]>([]);
  const [sweeps, setSweeps] = useState<SweepFlight[]>([]);
  const [dusts, setDusts] = useState<MomentumDust[]>([]);
  const nextIdRef = useRef(0);
  // The last cut drawn, so the next swing never repeats it.
  const lastStyleRef = useRef<SweepStyleId | null>(null);

  /** Mounts one sweep, and unmounts it when it has played. */
  const showSweep = useCallback((sweep: SweepFlight) => {
    setSweeps((current) => [...current, sweep]);
    window.setTimeout(
      () => setSweeps((current) => current.filter((s) => s.id !== sweep.id)),
      SWEEP_LIFETIME_MS
    );
  }, []);

  /**
   * Swings a Melee card across its targets, one cut per hit (staggered
   * like the hits), each a different cut from the last; returns true if
   * the swing could be placed (false when no target is on screen).
   */
  /** MOMENTUM DUST: one burst under each target as the boosted blow lands. */
  const raiseDust = useCallback((plan: SweepPlan) => {
    const { momentumTier: tier } = plan;
    if (!tier) return;
    const bursts = plan.targetUids.map(uid => bodyPointOf(uid)).filter((point): point is Point => point !== null)
      .map(point => ({ id: nextIdRef.current++, point, tier }));
    if (!bursts.length) return;
    window.setTimeout(() => {
      setDusts(current => [...current, ...bursts]);
      window.setTimeout(() => setDusts(current => current.filter(dust => !bursts.includes(dust))), MOMENTUM_DUST_MS);
    }, MELEE_SWEEP_MS);
  }, []);

  const swing = useCallback(
    (plan: SweepPlan): boolean => {
      raiseDust(plan);
      // Keep the existing timing without drawing a sword swing for a blunt blow.
      if (plan.blunt) return plan.targetUids.some(uid => bodyPointOf(uid) !== null);
      let placed = false;
      Array.from({ length: plan.hits }, (_, hitIndex) => {
        const points = plan.targetUids.map(uid => bodyPointOf(uid, hitIndex)).filter((point): point is Point => point !== null);
        const id = nextIdRef.current++;
        const style = sweepStyleFor(
          plan.cardId,
          hitIndex,
          lastStyleRef.current,
          seeded(id, hitIndex)
        );
        lastStyleRef.current = style;
        const drawn = sweepAcross(id, points, style);
        if (!drawn) return;
        // A Momentum blow draws a wider cut, wider at each tier.
        const sweep = plan.momentumTier ? { ...drawn, width: drawn.width * (1 + MOMENTUM_SWEEP_GROWTH * plan.momentumTier) } : drawn;
        placed = true;
        if (hitIndex === 0) return showSweep(sweep);
        window.setTimeout(() => showSweep(sweep), hitIndex * HIT_STAGGER_MS);
      });
      return placed;
    },
    [raiseDust, showSweep]
  );

  /** SLASHED: a hero's blade lands on you, so a cut crosses your portrait. */
  const slashVillain = useCallback(() => {
    const id = nextIdRef.current++;
    const style = randomSweepStyle(lastStyleRef.current, seeded(id, 0));
    lastStyleRef.current = style;
    const portrait = centreOf(document.querySelector(`[${VILLAIN_ANCHOR_ATTR}]`));
    const drawn = portrait && sweepAcross(id, [portrait], style);
    if (drawn) showSweep(drawn);
  }, [showSweep]);

  /**
   * Looses a card's shots, hit by hit (each hit at every target), and
   * returns true if any flew (false when nothing could be placed).
   */
  const fire = useCallback((plan: ShotPlan): ReadonlyMap<number, Point> | null => {
    const isFireball = plan.kind === 'fireball';
    const fallingArrow = plan.kind === 'demonArrow';
    const villain = plan.toVillain ? centreOf(document.querySelector(`[${VILLAIN_ANCHOR_ATTR}]`)) : null;
    const from = isFireball ? null : villain ?? plan.origin ?? (fallingArrow ? null : launchPoint(plan.handIndex ?? -1));
    if (!isFireball && !fallingArrow && !from) return null;
    // FAN ROUTES leave from along the card's top edge (from under the
    // card, per Sam's sketch), or from the unit's body when drawn out.
    const card = plan.fanRoute && !villain ? launchRect(plan.handIndex ?? -1) : null;
    const routeOf = (id: number, start: Point, end: Point): string | undefined => !plan.fanRoute ? undefined
      : card ? fanRouteOf(id, { x: card.left + card.width / 2, y: card.top + card.height * 0.2 }, card.width * 0.7, end, window.innerWidth)
        : fanRouteOf(id, start, UNIT_ROUTE_SPREAD_PX, end, window.innerWidth);
    const destinations = new Map<number, Point>();
    const aims = Array.from(
      { length: plan.hits },
      () => plan.targetUids
    ).flat();
    const flights = aims.flatMap((uid, index): ProjectileFlight[] => {
      const to = isFireball ? afflictionPointOf(uid, 1)
        : plan.element === 'lightning' || plan.kind === 'hexLightning' ? afflictionPointOf(uid) ?? bodyPointOf(uid)
          : bodyPointOf(uid, index);
      if (!to) return [];
      if (isFireball) destinations.set(uid, to);
      const id = nextIdRef.current++;
      // Drawn-out banshees fly the other way: from the target to your portrait.
      const start = villain ? to : from ?? (fallingArrow ? { x: to.x - 85, y: Math.max(0, to.y - 260) } : to);
      const end = villain ?? to;
      return [
        {
          id,
          kind: plan.kind,
          from: start,
          to: end,
          route: routeOf(id, start, end),
          depth: plan.kind === 'hex' && !villain ? depthOf(start, end) : undefined,
          grow: plan.grow,
          delayMs: (plan.startDelayMs ?? 0) + (plan.meteorShower ? meteorDelayOf(index)
            : plan.waveStaggerMs !== undefined ? Math.floor(index / plan.targetUids.length) * plan.waveStaggerMs
            : (isFireball ? Math.floor(index / plan.targetUids.length) : index) * HIT_STAGGER_MS),
          element: plan.element,
          firePower: plan.firePower?.get(uid),
          curse: plan.curses?.[Math.floor(index / Math.max(1, plan.targetUids.length))],
          durationMs: plan.flightMs,
          curseSent: plan.curseAmounts?.[Math.floor(index / Math.max(1, plan.targetUids.length))],
          compactFire: isFireball && plan.targetUids.length >= DENSE_FIRE_TARGETS,
        },
      ];
    });
    if (flights.length === 0) return null;
    setShots((current) => [...current, ...flights]);
    const ids = new Set(flights.map((flight) => flight.id));
    const lastLandsMs =
      (flights.at(-1)?.delayMs ?? 0) + (plan.flightMs ?? flightTimeOf(plan.kind)) * (plan.kind === 'hex' ? 1 + BANSHEE_GHOST_TAIL : 1) + 50;
    window.setTimeout(
      () => setShots((current) => current.filter((s) => !ids.has(s.id))),
      lastLandsMs
    );
    return destinations;
  }, []);

  return { shots, sweeps, dusts, fire, swing, slashVillain } as const;
};
