// ===================================================================
// HEX VOLLEY
// When a Lasting (or sealed) Hex card goes off on its own, between
// your plays, its banshees fly in from off screen to every unit it cursed,
// one wave per impact frame, so the trigger is obvious (Sam, 2026-12-05).
// ===================================================================

import { getCard, type CardId } from '../../shared/game/cards';
import type { CombatState } from '../../shared/game/types';
import { seeded } from './seeded';

// --- HELPERS ---
/** True for an effect kind that sends a banshee. */
export const isBansheeCurse = (kind: string): kind is BansheeCurse => (BANSHEE_CURSES as readonly string[]).includes(kind);

/** True for a card that lays Hex. */
export const laysHex = (cardId: CardId | undefined): boolean =>
  !!cardId && getCard(cardId).effects.some((effect) => effect.kind === 'hex');

// --- TYPES ---
/** The curses that send a banshee of their own when a card lays them. */
export const BANSHEE_CURSES = ['hex', 'vex', 'disrupt', 'enfeeble', 'weaken', 'malaise'] as const;
export type BansheeCurse = (typeof BANSHEE_CURSES)[number];

/** One banshee's mark: the unit it curses and how much Hex it carries. */
export type HexHit = { uid: number; sent: number };

/** Units the step from `before` to `after` cursed (more Hex, or a Hex burst), with the Hex each gained. */
const hexedBetween = (before: CombatState, after: CombatState): HexHit[] =>
  after.heroes.filter((unit) => {
    const old = before.heroes.find((hero) => hero.uid === unit.uid);
    return !!old && (unit.statuses.hex > old.statuses.hex || (unit.hexDamageTaken ?? 0) > (old.hexDamageTaken ?? 0));
  }).map((unit) => ({
    uid: unit.uid,
    // Hex added this frame (at least 1: a burst alone still sends a banshee).
    sent: Math.max(1, unit.statuses.hex - (before.heroes.find((hero) => hero.uid === unit.uid)?.statuses.hex ?? 0)),
  }));

/** The units each impact frame cursed, in order (each frame against the one before it). */
export const hexVolleyWaves = (before: CombatState, impacts: readonly CombatState[]): HexHit[][] =>
  impacts.map((impact, index) => hexedBetween(impacts[index - 1] ?? before, impact));

/** How far past the screen's edge a banshee starts (px), so it flies in from out of view. */
const OFFSCREEN_MARGIN = 60;

/** A random point just outside one of the screen's four edges. */
export const offscreenPoint = (random: () => number = Math.random): { x: number; y: number } => {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const along = random();
  switch (Math.floor(random() * 4)) {
    case 0: return { x: along * width, y: -OFFSCREEN_MARGIN };
    case 1: return { x: width + OFFSCREEN_MARGIN, y: along * height };
    case 2: return { x: along * width, y: height + OFFSCREEN_MARGIN };
    default: return { x: -OFFSCREEN_MARGIN, y: along * height };
  }
};

// --- BANSHEE INK ---
/**
 * The banshee's colour ramp by the target's Hex: purple when light, red
 * by 10 stacks, near black by 20 (Sam: "the stronger the hex the darker
 * and redder"). Each stop is [stacks, r, g, b].
 */
const BANSHEE_RAMP = [[0, 0x7b, 0x2f, 0xc0], [10, 0xb3, 0x13, 0x2b], [20, 0x14, 0x00, 0x0a]] as const;

/** The banshee's body colour for a Hex strength of `stacks` (linear between ramp stops). */
export const bansheeInkOf = (stacks: number): string => {
  const upper = BANSHEE_RAMP.findIndex(([at]) => stacks <= at);
  if (upper <= 0) return rgb(BANSHEE_RAMP[upper === 0 ? 0 : BANSHEE_RAMP.length - 1]!);
  const low = BANSHEE_RAMP[upper - 1]!;
  const high = BANSHEE_RAMP[upper]!;
  const t = (stacks - low[0]) / (high[0] - low[0]);
  return rgb([0, ...[1, 2, 3].map((i) => Math.round(low[i]! + (high[i]! - low[i]!) * t))] as unknown as readonly number[]);
};

const rgb = (stop: readonly number[]): string => `rgb(${stop[1]} ${stop[2]} ${stop[3]})`;

// --- BANSHEE SIZE ---
/**
 * How big a banshee is for the curse it carries: 1 for a light curse,
 * growing with the log of the amount (Hex 3 = 1.45x, Hex 33 = 2.5x), so
 * Doom's banshee is huge without filling the screen.
 */
export const bansheeScaleOf = (sent: number): number => 0.75 + 0.35 * Math.log2(1 + Math.max(0, sent));

/** How many afterimages trail a banshee: 3 for a light curse, up to 6 for Doom's Hex 33. */
export const bansheeGhostsOf = (sent: number): number => Math.min(6, 2 + Math.round(Math.log2(1 + Math.max(0, sent))));
/** Each afterimage follows this share of the flight time behind the one ahead. */
export const BANSHEE_GHOST_LAG = 0.06;
/** The longest afterimage trail, as a share of flight time (removal must wait for it). */
export const BANSHEE_GHOST_TAIL = 6 * BANSHEE_GHOST_LAG;

// --- BANSHEE PATHS ---
/** How a banshee flies: straight, bowing to one side, or zigzagging. */
export type BansheePath = { style: 'straight' | 'curve' | 'zigzag'; swing: number };

/**
 * A banshee's flight path, stable for its id: about 3 in 10 fly straight,
 * 4 in 10 curve to one side or the other, 3 in 10 zigzag. `swing` is how
 * far it strays sideways (px, signed).
 */
export const bansheePathOf = (id: number): BansheePath => {
  const roll = seeded(id, 11);
  const side = seeded(id, 12) < 0.5 ? -1 : 1;
  const reach = 25 + seeded(id, 13) * 45;
  if (roll < 0.3) return { style: 'straight', swing: 0 };
  return { style: roll < 0.7 ? 'curve' : 'zigzag', swing: Math.round(side * (roll < 0.7 ? reach : reach * 0.45)) };
};

// --- FAN ROUTES ---
/** A point on screen (px). */
type RoutePoint = { x: number; y: number };
/** How far a fan route may stray from the screen edge (px). */
const ROUTE_EDGE_PX = 16;

/**
 * FAN ROUTE (Sam's Doom sketch): a banshee leaves somewhere along the
 * spread of its source (the card's width, or a unit's body) and flies
 * a cubic curve to the target, stable for its id. About 1 in 4 fly
 * nearly straight, 2 in 4 swing out in a wide arc to one side, 1 in 4
 * snake through an S-curve, so a swarm fans out and converges like a
 * bouquet instead of flying in one line. Returns an SVG path in screen
 * coordinates for CSS offset-path, so the banshee's head turns along
 * the curve (offset-rotate: auto) instead of pointing one fixed way.
 */
export const fanRouteOf = (id: number, from: RoutePoint, spreadPx: number, to: RoutePoint, viewWidth: number): string => {
  const start = { x: from.x + (seeded(id, 41) - 0.5) * spreadPx, y: from.y };
  const dx = to.x - start.x;
  const dy = to.y - start.y;
  const length = Math.hypot(dx, dy) || 1;
  // Unit normal to the straight line: the side a curve swings toward.
  const nx = -dy / length;
  const ny = dx / length;
  const roll = seeded(id, 42);
  // Alternate sides banshee by banshee, so the fan opens both ways.
  const side = id % 2 === 0 ? -1 : 1;
  const bow = length * (0.35 + seeded(id, 44) * 0.45);
  // Signed sideways reach of each control point (px).
  const [bend1, bend2] = roll < 0.25 ? [side * length * 0.08, side * length * 0.04]
    : roll < 0.75 ? [side * bow, side * bow * 0.7]
    : [side * bow * 0.7, -side * bow * 0.6];
  const clampX = (x: number) => Math.min(viewWidth - ROUTE_EDGE_PX, Math.max(ROUTE_EDGE_PX, x));
  const c1 = { x: clampX(start.x + dx * 0.25 + nx * bend1), y: start.y + dy * 0.25 + ny * bend1 };
  const c2 = { x: clampX(start.x + dx * 0.7 + nx * bend2), y: start.y + dy * 0.7 + ny * bend2 };
  const r = (n: number) => Math.round(n);
  return `M${r(start.x)} ${r(start.y)}C${r(c1.x)} ${r(c1.y)} ${r(c2.x)} ${r(c2.y)} ${r(to.x)} ${r(to.y)}`;
};
