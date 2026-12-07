// ===================================================================
// AIM ARROW
// The targeting line drawn while a card is dragged: a curved arrow from
// the dragged card to the aim tip. It starts thin at the card and grows
// thicker toward the head, drawn as a chain of dashes whose width
// increases along the curve. It turns gold (with a lock ring) when
// letting go would play the card, and stays grey when it would not.
// When the play would kill the locked hero, a skull replaces the ring.
// When the locked hero boosts the card's damage (a long-range shot), the
// bonus ("×1.25 dmg") appears in green below the tip. Penalties are red.
// Drawn in viewport pixels on a fixed, click-through layer.
// ===================================================================

import type { Point } from '../../../hooks/useCardDrag';
import { STATUS_LOOK } from '../../../content/visuals';
import { GAME_ICONS } from '../../../content/gameIcons';
import { EyeOffMark } from '../../ui/Glyph';

// --- TYPES ---
export type AimModifiers = {
  isOutOfRange?: boolean;
  damageFactor?: number;
  hitChance?: number;
  critChance?: number;
  critColor?: string;
  bleedDamage?: number;
};

export type AimArrowProps = AimModifiers & {
  from: Point;
  to: Point;
  /** True when dropping here would play the card. */
  isLive: boolean;
  /** True for a lock on an enemy, not a self-target or a card. */
  isEnemyTarget?: boolean;
  /** True when dropping here would kill the hero (skull, not ring). */
  isLethal?: boolean;
  /** 0 = full arrow; toward 1 it shrinks into the card and fades out. */
  retract?: number;
  /**
   * The path's shape: 'rise' leaves the card upward and bends gently
   * toward the target (aiming at heroes); 'lob' arcs up over the hand
   * and comes down onto the target (one card imbuing another).
   */
  arc?: ArrowArc;
  /** Draws the lock ring on a live target (off for card-to-card aims). */
  hasLockRing?: boolean;
};

export type ArrowArc = 'rise' | 'lob' | 'link';

type Dash = { start: Point; end: Point; width: number };

// --- CONSTANTS ---
const LIVE_COLOR = 'var(--color-accent)';
const IDLE_COLOR = 'var(--color-ink-muted)';
const PENALTY_COLOR = '#ff4b55';
const BONUS_COLOR = 'var(--color-heal)';
/** Number of steps the curve is cut into (every other one is drawn). */
const STEPS = 22;
/** Line width (px) at the card and at the head. */
const WIDTH_AT_CARD = 1.5;
const WIDTH_AT_HEAD = 9;
/** Arrow head length and half-width (px). */
const HEAD_LENGTH = 20;
const HEAD_HALF_WIDTH = 12;
/** How thin a fully pulled-back arrow gets (share of its width). */
const RETRACT_MIN_SCALE = 0.3;
/** Radius of the lock ring drawn on a live target (px). */
const LOCK_RING_RADIUS = 16;
const LABEL_GAP_PX = 12;
const LABEL_STEP_PX = 17;
const LABEL_EDGE_PX = 54;

// --- GEOMETRY ---
/** How far along the rise (share of the height) the bend sits. */
const BEND_RISE = 0.6;
/** How far toward the target's side (share of the width) it sits. */
const BEND_SIDE = 0.25;
/** How far (px) a lob's peak rises above the higher of its two ends. */
const LOB_HEIGHT_PX = 90;

/**
 * The curve's control point. It sits mostly above the card and only a
 * little toward the target's side, so the bend grows with the sideways
 * offset: a target straight above gets a straight line, one off to the
 * side gets a gentle arc. (Putting it level with the target made the
 * line rise then turn sharply sideways, with the head coming in flat.)
 */
const riseControlOf = (from: Point, to: Point): Point => ({
  x: from.x + (to.x - from.x) * BEND_SIDE,
  y: from.y + (to.y - from.y) * BEND_RISE,
});

/**
 * A lob's control point: midway across and well above both ends, so the
 * arrow climbs out of the card, peaks, and drops onto the target.
 */
const lobControlOf = (from: Point, to: Point): Point => ({
  x: (from.x + to.x) / 2,
  y: Math.min(from.y, to.y) - LOB_HEIGHT_PX,
});

/** Each arc's control point (see ArrowArc). */
const CONTROL_OF: Record<ArrowArc, (from: Point, to: Point) => Point> = {
  rise: riseControlOf,
  lob: lobControlOf,
  link: (from, to) => lerpPoint(from, to, .5),
};

/** A curve: its two ends and its control point. */
type Curve = { from: Point; to: Point; control: Point };

/** A point on the quadratic curve at t (0..1). */
const curveAt = ({ from, to, control }: Curve, t: number): Point => {
  const u = 1 - t;
  return {
    x: u * u * from.x + 2 * u * t * control.x + t * t * to.x,
    y: u * u * from.y + 2 * u * t * control.y + t * t * to.y,
  };
};

/** Linear blend between two numbers. */
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** Linear blend between two points. */
const lerpPoint = (a: Point, b: Point, t: number): Point => ({
  x: lerp(a.x, b.x, t),
  y: lerp(a.y, b.y, t),
});

/**
 * Where the body stops (t), so it ends at the head's base. The curve's
 * length is roughly the path through its control point.
 */
const bodyEndT = ({ from, to, control }: Curve, headSize: number): number => {
  const length =
    (Math.hypot(control.x - from.x, control.y - from.y) +
      Math.hypot(to.x - control.x, to.y - control.y) +
      Math.hypot(to.x - from.x, to.y - from.y)) /
    2;
  return length > headSize ? 1 - headSize / length : 0;
};

/**
 * The dashes along the curve, stopping at the head. Every other step is
 * a gap; each dash is wider than the one before.
 */
const dashesFor = (curve: Curve, scale: number): Dash[] => {
  const endT = bodyEndT(curve, HEAD_LENGTH * scale);
  return Array.from({ length: STEPS }, (_, step) => step)
    .filter((step) => step % 2 === 0)
    .map((step) => {
      const t0 = step / STEPS;
      const t1 = (step + 1) / STEPS;
      return {
        start: curveAt(curve, t0 * endT),
        end: curveAt(curve, t1 * endT),
        width: lerp(WIDTH_AT_CARD, WIDTH_AT_HEAD, t1) * scale,
      };
    });
};

/**
 * The arrow head: a triangle along the curve's final tangent, which for
 * a quadratic curve runs from the control point to the end point.
 */
const headPoints = ({ to, control }: Curve, scale: number): string => {
  const angle = Math.atan2(to.y - control.y, to.x - control.x);
  const base = {
    x: to.x - Math.cos(angle) * HEAD_LENGTH * scale,
    y: to.y - Math.sin(angle) * HEAD_LENGTH * scale,
  };
  const side = { x: -Math.sin(angle), y: Math.cos(angle) };
  const left = {
    x: base.x + side.x * HEAD_HALF_WIDTH * scale,
    y: base.y + side.y * HEAD_HALF_WIDTH * scale,
  };
  const right = {
    x: base.x - side.x * HEAD_HALF_WIDTH * scale,
    y: base.y - side.y * HEAD_HALF_WIDTH * scale,
  };
  return [to, left, right].map((p) => `${p.x},${p.y}`).join(' ');
};

// --- SUBCOMPONENTS ---
/** One pass of the dashed body (used for the shadow and the colour). */
const ArrowBody = ({
  dashes,
  color,
  extraWidth = 0,
  opacity = 1,
}: {
  dashes: Dash[];
  color: string;
  extraWidth?: number;
  opacity?: number;
}) => (
  <g stroke={color} strokeLinecap="round" strokeOpacity={opacity}>
    {dashes.map((dash, index) => (
      <line
        key={index}
        x1={dash.start.x}
        y1={dash.start.y}
        x2={dash.end.x}
        y2={dash.end.y}
        strokeWidth={dash.width + extraWidth}
      />
    ))}
  </g>
);

/**
 * A skull centred on the tip, in place of the lock ring: a round cranium
 * over a narrower jaw, dark eye sockets and nose, and tooth gaps. Drawn
 * on a 32-unit box and scaled to the ring's size.
 */
const LethalSkull = ({ at, color }: { at: Point; color: string }) => {
  const size = LOCK_RING_RADIUS * 2.2;
  return (
    <g
      transform={`translate(${at.x - size / 2} ${at.y - size / 2}) scale(${size / 32})`}
    >
      <path
        d="M16 2C8.8 2 4 7 4 13.5c0 3.6 1.6 6 3.8 7.4V26a2 2 0 0 0 2 2h12.4a2 2 0 0 0 2-2v-5.1c2.2-1.4 3.8-3.8 3.8-7.4C28 7 23.2 2 16 2Z"
        fill={color}
        stroke="black"
        strokeOpacity="0.6"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <g fill="#1b1022">
        <ellipse cx="11" cy="14" rx="3.4" ry="3.8" />
        <ellipse cx="21" cy="14" rx="3.4" ry="3.8" />
        <path d="M16 18.5l-2 3.5h4Z" />
        <rect x="12.6" y="24" width="1.4" height="4" />
        <rect x="15.3" y="24" width="1.4" height="4" />
        <rect x="18" y="24" width="1.4" height="4" />
      </g>
    </g>
  );
};

/** One modifier beneath the tip, outlined for readability on any arena. */
const ModifierLabel = ({ at, row, color, label }: {
  at: Point;
  row: number;
  color: string;
  label: string;
}) => (
  <text
    x={Math.max(LABEL_EDGE_PX, Math.min(at.x, window.innerWidth - LABEL_EDGE_PX))}
    y={at.y + LOCK_RING_RADIUS + LABEL_GAP_PX + row * LABEL_STEP_PX}
    textAnchor="middle"
    dominantBaseline="central"
    fill={color}
    className="font-display text-sm font-black [paint-order:stroke_fill]"
    stroke="black"
    strokeWidth="3"
    strokeLinejoin="round"
  >
    {label}
  </text>
);

/** Projected HP damage from Bleed, not the number of stacks on the enemy. */
const BleedDamageLabel = ({ at, row, damage }: { at: Point; row: number; damage: number }) => {
  const label = '+' + damage;
  const x = Math.max(LABEL_EDGE_PX, Math.min(at.x, window.innerWidth - LABEL_EDGE_PX));
  const y = at.y + LOCK_RING_RADIUS + LABEL_GAP_PX + row * LABEL_STEP_PX;
  return (
    <g data-aim-bleed-damage={damage} className={STATUS_LOOK.bleed.toneClass}>
      <g transform={'translate(' + (x - 11 - label.length * 4) + ' ' + (y - 7) + ') scale(' + (14 / 512) + ')'}
        className="drop-shadow-[0_0_1px_black]" data-aim-bleed-icon="">
        <path d={GAME_ICONS.drop.path} fill="currentColor" />
      </g>
      <text x={x + 8} y={y} textAnchor="middle" dominantBaseline="central" fill="currentColor"
        className="font-display text-sm font-black [paint-order:stroke_fill]" stroke="black" strokeWidth="3" strokeLinejoin="round">
        {label}
      </text>
    </g>
  );
};

// --- COMPONENT ---
/** Renders the tapered arrow, its head and (when live) a ring or skull. */
export const AimArrow = ({
  from,
  to,
  isLive,
  isEnemyTarget = false,
  isOutOfRange = false,
  isLethal = false,
  damageFactor = 1,
  hitChance = 1,
  critChance = 0,
  critColor = BONUS_COLOR,
  bleedDamage = 0,
  retract = 0,
  arc = 'rise',
  hasLockRing = true,
}: AimArrowProps) => {
  if (retract >= 1) return null;
  // PULL-BACK: the tip slides back toward the card while the arrow thins
  // and fades, all by the same share.
  const end = lerpPoint(from, to, 1 - retract);
  const linkScale = arc === 'link' ? Math.min(.8, Math.hypot(to.x - from.x, to.y - from.y) / 30) : 1;
  const scale = lerp(1, RETRACT_MIN_SCALE, retract) * linkScale;
  const isPenalized = isOutOfRange || hitChance < 1 || damageFactor < 1;
  const hasBonus = damageFactor > 1 || critChance > 0;
  const modifierColor = isPenalized ? PENALTY_COLOR : hasBonus ? BONUS_COLOR : undefined;
  const color = isLive ? modifierColor ?? LIVE_COLOR : IDLE_COLOR;
  const labels = [
    ...(hitChance < 1 ? [{ label: `${Math.min(99, Math.round(hitChance * 100))}% full hit`, color: PENALTY_COLOR }] : []),
    ...(damageFactor !== 1 ? [{ label: `×${damageFactor} dmg`, color: damageFactor < 1 ? PENALTY_COLOR : BONUS_COLOR }] : []),
    ...(critChance > 0 ? [{ label: `${Math.max(1, Math.round(critChance * 100))}% crit`, color: critColor }] : []),
  ];
  const curve = { from, to: end, control: CONTROL_OF[arc](from, end) };
  const dashes = dashesFor(curve, scale);
  const head = headPoints(curve, scale);
  return (
    <svg
      className="pointer-events-none fixed inset-0 z-50 h-full w-full"
      style={{ opacity: 1 - retract }}
      data-pierce-link={arc === 'link' || undefined}
      aria-hidden="true"
    >
      <ArrowBody dashes={dashes} color="black" extraWidth={3} opacity={0.5} />
      <polygon
        points={head}
        fill="black"
        fillOpacity="0.5"
        stroke="black"
        strokeOpacity="0.5"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <ArrowBody dashes={dashes} color={color} />
      <polygon points={head} fill={color} />
      {isLive && isLethal && <LethalSkull at={to} color={color} />}
      {isLive && labels.map(({ label, color }, row) => (
        <ModifierLabel key={label} at={to} row={row} color={color} label={label} />
      ))}
      {isLive && bleedDamage > 0 && <BleedDamageLabel at={to} row={labels.length} damage={bleedDamage} />}
      {isLive && !isLethal && hasLockRing && (
        <>
          <circle
            cx={to.x}
            cy={to.y}
            r={LOCK_RING_RADIUS}
            fill="none"
            data-enemy-lock={isEnemyTarget || undefined}
            stroke={modifierColor ?? (isEnemyTarget ? PENALTY_COLOR : color)}
            className={isEnemyTarget ? 'drop-shadow-[0_0_1px_black]' : undefined}
            strokeWidth="2.5"
          />
          {isEnemyTarget && isOutOfRange && (
            <g transform={`translate(${to.x - 10} ${to.y - 10}) scale(0.833333)`} className="text-white drop-shadow-[0_0_2px_black]" data-out-of-range-reticle=""
              fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <EyeOffMark />
            </g>
          )}
        </>
      )}
    </svg>
  );
};

/** One link starts at the previous target's lock, never back at the card. */
export const PiercingLinks = ({ from, targets }: {
  from: Point;
  targets: readonly { uid: number; point: Point; modifiers: AimModifiers; isLethal: boolean }[];
}) => targets.map(({ uid, point, modifiers, isLethal }, index) => (
  <AimArrow key={uid} from={targets[index - 1]?.point ?? from} to={point}
    arc="link" isLive isEnemyTarget isLethal={isLethal} {...modifiers} />
));
