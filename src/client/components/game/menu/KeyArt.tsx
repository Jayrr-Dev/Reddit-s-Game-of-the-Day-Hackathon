// ===================================================================
// KEY ART
// The title screen's scene, drawn as one SVG (the Sins reuse their
// combat sprites): a blood-red sunset, the heroes' castle on the skyline, the
// cloaked villain on a ridge in the foreground, and the six Sins
// gathered on both flanks as silhouettes. Colours come from the theme tokens.
// The scene is anchored to its bottom edge and cropped to fill, so it
// works in a tall phone box and a wide desktop box alike.
// ===================================================================

import { useLayoutEffect, useRef } from 'react';
import { FIGURE_BOUNDS } from '../../../content/figureBounds';
import { BODY_HEIGHT, BODY_WIDTH } from '../../../lib/heroFigure';
import envyArt from '../../../assets/heroes/envy.webp';
import gluttonyArt from '../../../assets/heroes/gluttony.webp';
import greedArt from '../../../assets/heroes/greed.webp';
import lustArt from '../../../assets/heroes/lust.webp';
import prideArt from '../../../assets/heroes/pride.webp';
import slothArt from '../../../assets/heroes/sloth.webp';
import villainSilhouette from '../../../assets/heroes/villain-silhouette.webp';

// --- TYPES ---
type SinId = 'envy' | 'gluttony' | 'greed' | 'lust' | 'pride' | 'sloth';

// --- CONSTANTS ---
/** Gradient ids (unique to this SVG). */
const SKY_ID = 'key-art-sky';
const SUN_ID = 'key-art-sun';
/** Filter that flattens a sprite into the silhouette colour. */
const SILHOUETTE_ID = 'key-art-silhouette';
/**
 * All seven (the villain and the six Sins) stand as one casual line-up, like
 * a game's group shot: side by side on the same ground, shoulder to
 * shoulder, with the villain in the centre. Heights alternate along the
 * line so no stretch reads as a staircase. Lists run from the villain
 * outward; x positions follow from each figure's real drawn width.
 */
const LINEUP_LEFT: readonly SinId[] = ['pride', 'envy', 'lust'];
const LINEUP_RIGHT: readonly SinId[] = ['greed', 'gluttony'];
/**
 * Sloth looms directly behind the villain instead of joining the line, in
 * a lighter tone so he reads as further back, and drawn 25% larger than his
 * canon height so his bulk shows around the villain (Sam, 2026-12-05).
 */
const BACKDROP_SIN = { sin: 'sloth', enlarge: 1.25 } as const satisfies {
  sin: SinId;
  enlarge: number;
};
/** Space between neighbours, in scene units (small, so they stay apart). */
const LINEUP_GAP = 2;
/** Feet sink this far into the ridge so they stand on it, not float. */
const FEET_SINK = 2;
/**
 * The near ridge's outline: two mirrored quadratic curves meeting under the
 * villain at (180, 216), so both flanks of the cast stand at the same height. Each control point sits at its segment's x midpoint, so
 * x runs linearly with the curve parameter and y can be solved directly.
 */
const RIDGE: readonly (readonly [number, number, number])[] = [
  [222, 200, 216], // x 0..180: start, control, end y
  [216, 200, 222], // x 180..360
];
const RIDGE_PATH = 'M0 222 Q90 200 180 216 Q270 200 360 222 V240 H0 Z';
/** Height of the near ridge's top edge at x (0..360). */
const ridgeY = (x: number) => {
  const [start, control, end] = RIDGE[x < 180 ? 0 : 1]!;
  const t = (x < 180 ? x : x - 180) / 180;
  return (1 - t) ** 2 * start + 2 * t * (1 - t) * control + t ** 2 * end;
};
/** The one silhouette tone, shared with the ridge they stand on. */
const SILHOUETTE_TONE = 'var(--color-surface-sunken)';
/** A lighter, hazier tone for a figure standing further back. */
const BACKDROP_TONE =
  'color-mix(in srgb, var(--color-surface) 30%, var(--color-surface-raised))';
/** Filter ids per tone. */
const SILHOUETTE_FILTERS = [
  [SILHOUETTE_ID, SILHOUETTE_TONE],
  [`${SILHOUETTE_ID}-backdrop`, BACKDROP_TONE],
] as const;
/**
 * How tall each Sin stands, in feet (Sam, 2026-12-05). Each silhouette is
 * scaled so its visible drawing is exactly this tall, so they compare
 * true to size however much padding their sprites carry.
 */
const SIN_HEIGHT_FEET: Record<SinId, number> = {
  envy: 4,
  gluttony: 5,
  greed: 7,
  lust: 5.5,
  pride: 6,
  sloth: 8,
};
/** Scene units per foot: an 8 ft Sloth stands 36 units tall. */
const UNITS_PER_FOOT = 4.5;
/**
 * Each Sin's combat sprite and the vertical inset its figure uses in
 * CreatureFigure / SinBossMotionFigure / GluttonyRigFigure. FIGURE_BOUNDS
 * was measured with these insets, so they must match those figures.
 */
const SIN_SPRITES: Record<SinId, { art: string; inset: number }> = {
  envy: { art: envyArt, inset: 10 },
  gluttony: { art: gluttonyArt, inset: 9 },
  greed: { art: greedArt, inset: 2 },
  lust: { art: lustArt, inset: 1 },
  pride: { art: prideArt, inset: 2 },
  sloth: { art: slothArt, inset: 10 },
};

/**
 * The villain's design art (1024 x 1536 canvas; the drawing starts at
 * y 28), shown as a silhouette. Only the shape is shipped: the asset keeps
 * the art's alpha and nothing else, and the scene's filter paints it.
 */
const VILLAIN_ART = { width: 1024, height: 1536, top: 28 } as const;
/** His glowing eyes, measured on the design art: centres and radius. */
const VILLAIN_EYES = { y: 189, xs: [494, 554], r: 10 } as const;
/** Where he stands and how tall he is, in scene units. */
const VILLAIN_AT = { x: 180, feetY: 226, height: 56 } as const;
/** His drawn width in the scene (the cape fills the art's canvas). */
const VILLAIN_WIDTH =
  (VILLAIN_AT.height * VILLAIN_ART.width) /
  (VILLAIN_ART.height - VILLAIN_ART.top);

// --- LINE-UP LAYOUT ---
/** A Sin's scale in its figure box, so it stands at its canon height. */
const sinScale = (sin: SinId) => {
  const bounds = FIGURE_BOUNDS[sin];
  return bounds ? (SIN_HEIGHT_FEET[sin] * UNITS_PER_FOOT) / bounds.height : 0;
};
/** How wide a Sin's visible drawing is in the scene. */
const sinWidth = (sin: SinId) =>
  (FIGURE_BOUNDS[sin]?.width ?? 0) * sinScale(sin);
/**
 * Places one side of the line-up: walks outward from the villain's edge,
 * giving each Sin its width plus the gap. direction is -1 left, +1 right.
 */
const placeSide = (sins: readonly SinId[], direction: 1 | -1) => {
  let edge = VILLAIN_AT.x + direction * (VILLAIN_WIDTH / 2);
  return sins.map((sin) => {
    const width = sinWidth(sin);
    const x = edge + direction * (LINEUP_GAP + width / 2);
    edge = x + direction * (width / 2);
    return [x, sin] as const;
  });
};
/** Every Sin's place in the line-up: [x of the feet, sin]. */
const LINEUP = [...placeSide(LINEUP_LEFT, -1), ...placeSide(LINEUP_RIGHT, 1)];

// --- SUBCOMPONENTS ---
/**
 * One Sin as a flat silhouette: its combat sprite, placed in the figure box
 * exactly as its combat figure places it (same inset), then filled with the
 * silhouette colour by SILHOUETTE_ID. FIGURE_BOUNDS says where the visible
 * drawing sits in that box, so the feet land on the ridge at x.
 */
const SinSilhouette = ({
  x,
  sin,
  enlarge = 1,
  filterId = SILHOUETTE_ID,
}: {
  x: number;
  sin: SinId;
  enlarge?: number;
  filterId?: string;
}) => {
  const bounds = FIGURE_BOUNDS[sin];
  if (!bounds) return null;
  const { art, inset } = SIN_SPRITES[sin];
  const footX = bounds.x + bounds.width / 2;
  const footY = bounds.y + bounds.height;
  const feetY = ridgeY(x) + FEET_SINK;
  const scale = sinScale(sin) * enlarge;
  return (
    <g
      transform={`translate(${x} ${feetY}) scale(${scale}) translate(${-footX} ${-footY})`}
    >
      <image
        href={art}
        x={0}
        y={inset / 2}
        width={BODY_WIDTH[bounds.size]}
        height={BODY_HEIGHT - inset}
        preserveAspectRatio="xMidYMax meet"
        filter={`url(#${filterId})`}
      />
    </g>
  );
};

/**
 * Where the castle stands: off to the left on the far hills, so the
 * centred logo never covers it (the low tower faces the logo). Its base runs down past the hill line
 * (CASTLE_FOOTING) and is hidden by the hills, so it rises out of them
 * instead of stopping on a flat edge. Kept low enough that a wide,
 * short post (which crops the sky) never clips its spire.
 */
const CASTLE_AT = { x: 72, y: 180, scale: 0.66 } as const;
const CASTLE_FOOTING = 40;

/**
 * The heroes' castle: a tall keep with a spire, flanking towers with
 * conical roofs and crenellated curtain walls. Drawn about its base
 * centre (y = 0 is the hill line); a few lit windows give it life.
 */
const Castle = () => {
  const castle = useRef<SVGGElement>(null);
  useLayoutEffect(() => {
    const group = castle.current;
    const svg = group?.ownerSVGElement;
    if (!group || !svg) return;
    const fit = () => {
      const { width, height } = svg.getBoundingClientRect();
      if (!width || !height) return;
      // Match xMidYMax slice so the castle fits the visible part of the sky.
      const zoom = Math.max(width / 360, height / 240);
      const left = (360 - width / zoom) / 2;
      const top = 240 - height / zoom;
      const gap = 12 / zoom;
      const scale = Math.min(
        CASTLE_AT.scale,
        Math.max(0, (CASTLE_AT.y - top - gap) / 84)
      );
      const x = Math.max(CASTLE_AT.x, left + gap + 40 * scale);
      group.setAttribute(
        'transform',
        `translate(${x} ${CASTLE_AT.y}) scale(${scale})`
      );
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(svg);
    return () => observer.disconnect();
  }, []);
  return (
    <g
      ref={castle}
      transform={`translate(${CASTLE_AT.x} ${CASTLE_AT.y}) scale(${CASTLE_AT.scale})`}
    >
      {/* CURTAIN WALLS, WITH BATTLEMENTS */}
      <path
        d={`M-30 ${CASTLE_FOOTING} V-26 h3 v-4 h3 v4 h3 v-4 h3 v4 h3 v-4 h3 v4
          h3 v-4 h3 v4 h3 v-4 h3 v4 h3 v-4 h3 v4 h3 v-4 h3 v4 h3 v-4 h3 v4
          h3 v-4 h3 v4 h3 v-4 h3 v4 V${CASTLE_FOOTING} Z`}
      />
      {/* FLANKING TOWERS AND THEIR ROOFS */}
      <path d={`M-38 ${CASTLE_FOOTING} V-44 h14 V${CASTLE_FOOTING} Z`} />
      <path d="M-40 -44 L-31 -62 L-22 -44 Z" />
      <path d={`M24 ${CASTLE_FOOTING} V-30 h12 V${CASTLE_FOOTING} Z`} />
      <path d="M22 -30 L30 -42 L38 -30 Z" />
      {/* THE KEEP AND ITS SPIRE */}
      <path d={`M-10 ${CASTLE_FOOTING} V-56 h20 V${CASTLE_FOOTING} Z`} />
      <path d="M-12 -56 L0 -84 L12 -56 Z" />
      {/* LIT WINDOWS */}
      <g style={{ fill: 'var(--color-wrath)' }} opacity="0.8">
        <rect x="-2" y="-46" width="4" height="6" rx="2" />
        <rect x="-33" y="-34" width="3" height="5" rx="1.5" />
        <rect x="28.5" y="-22" width="3" height="5" rx="1.5" />
      </g>
    </g>
  );
};

/** The villain: his design art as a silhouette, with only his red eyes lit. */
const Villain = () => {
  const scale = VILLAIN_AT.height / (VILLAIN_ART.height - VILLAIN_ART.top);
  const left = VILLAIN_AT.x - (VILLAIN_ART.width / 2) * scale;
  const top = VILLAIN_AT.feetY - VILLAIN_ART.height * scale;
  return (
    <g transform={`translate(${left} ${top}) scale(${scale})`}>
      <image
        href={villainSilhouette}
        width={VILLAIN_ART.width}
        height={VILLAIN_ART.height}
        filter={`url(#${SILHOUETTE_ID})`}
      />
      <g style={{ fill: 'var(--color-blood)' }}>
        {VILLAIN_EYES.xs.map((x) => (
          <circle key={x} cx={x} cy={VILLAIN_EYES.y} r={VILLAIN_EYES.r} />
        ))}
      </g>
    </g>
  );
};

// --- COMPONENT ---
/** Draws the title scene; purely decorative. */
export const KeyArt = () => (
  <svg
    className="h-full w-full"
    viewBox="0 0 360 240"
    preserveAspectRatio="xMidYMax slice"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id={SKY_ID} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" style={{ stopColor: 'var(--color-surface)' }} />
        <stop offset="0.45" style={{ stopColor: 'var(--color-blood)' }} />
        <stop offset="0.85" style={{ stopColor: 'var(--color-wrath)' }} />
      </linearGradient>
      <radialGradient id={SUN_ID} cx="0.5" cy="0.75" r="0.45">
        <stop offset="0" style={{ stopColor: 'var(--color-accent-hover)' }} />
        <stop
          offset="1"
          style={{ stopColor: 'var(--color-accent)', stopOpacity: 0 }}
        />
      </radialGradient>
      {/* Keeps a sprite's shape (its alpha) and paints it one flat colour. */}
      {SILHOUETTE_FILTERS.map(([id, tone]) => (
        <filter key={id} id={id} colorInterpolationFilters="sRGB">
          <feFlood style={{ floodColor: tone }} />
          <feComposite in2="SourceAlpha" operator="in" />
        </filter>
      ))}
    </defs>
    {/* SKY AND SUN */}
    <rect width="360" height="240" fill={`url(#${SKY_ID})`} />
    <rect width="360" height="240" fill={`url(#${SUN_ID})`} />
    {/* CASTLE ON THE SKYLINE */}
    <g style={{ fill: 'var(--color-surface-raised)' }}>
      <Castle />
    </g>
    {/* FAR HILLS */}
    <path
      d="M0 196 q60 -26 120 -14 t120 -6 t120 10 V240 H0 Z"
      style={{ fill: 'var(--color-surface-raised)' }}
    />
    {/* RIDGE, THE SINS' LINE-UP AND THE VILLAIN AT ITS CENTRE */}
    <path d={RIDGE_PATH} style={{ fill: SILHOUETTE_TONE }} />
    <SinSilhouette
      x={VILLAIN_AT.x}
      sin={BACKDROP_SIN.sin}
      enlarge={BACKDROP_SIN.enlarge}
      filterId={`${SILHOUETTE_ID}-backdrop`}
    />
    {LINEUP.map(([x, sin]) => (
      <SinSilhouette key={sin} x={x} sin={sin} />
    ))}
    <Villain />
  </svg>
);
