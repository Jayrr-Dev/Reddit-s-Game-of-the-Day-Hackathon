// ===================================================================
// TITLE CAST
// The villain (Wraith) and the six Sins standing as one casual line-up on
// the near ridge, all as flat silhouettes of their real art. It is framed
// together with the logo (see IntroView's TitleStage), so the group keeps
// the same framing on every screen: the viewBox hugs the cast, and the
// ridge spills past it on every side (overflow visible) to meet the edges.
// ===================================================================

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
/** Filter that flattens a sprite into the silhouette colour. */
const SILHOUETTE_ID = 'title-cast-silhouette';
/**
 * All seven (the villain and the six Sins) stand as one casual line-up, like
 * a game's group shot: side by side on the same ground, shoulder to
 * shoulder, with the villain in the centre. Heights alternate along the
 * line so no stretch reads as a staircase. Lists run from the villain
 * outward; x positions follow from each figure's real drawn width.
 */
const LINEUP_LEFT: readonly SinId[] = ['sloth', 'pride', 'lust'];
const LINEUP_RIGHT: readonly SinId[] = ['greed', 'gluttony', 'envy'];
/**
 * Space between neighbours, in scene units. Negative: wings, staffs and
 * tendrils widen each sprite's bounds, so bodies only look close when
 * those outer edges overlap a little.
 */
const LINEUP_GAP = -5;
/** Feet sink this far into the ridge so they stand on it, not float. */
const FEET_SINK = 2;
/** Extra drop for a Sin who should stand lower on the ridge (Sam's call). */
const EXTRA_SINK: Partial<Record<SinId, number>> = { sloth: 4 };
/**
 * The near ridge's outline: two mirrored quadratic curves meeting under the
 * villain at (180, 216), so both flanks of the cast stand at the same height. Each control point sits at its segment's x midpoint, so
 * x runs linearly with the curve parameter and y can be solved directly.
 */
const RIDGE: readonly (readonly [number, number, number])[] = [
  [222, 200, 216], // x 0..180: start, control, end y
  [216, 200, 222], // x 180..360
];
/** Height of the near ridge's top edge at x (0..360). */
const ridgeY = (x: number) => {
  const [start, control, end] = RIDGE[x < 180 ? 0 : 1]!;
  const t = (x < 180 ? x : x - 180) / 180;
  return (1 - t) ** 2 * start + 2 * t * (1 - t) * control + t ** 2 * end;
};
/** The one silhouette tone, shared with the ridge they stand on. */
const SILHOUETTE_TONE = 'var(--color-surface-sunken)';
/** Wraith is darker still, so the lead stands out from the cast (Sam). */
const VILLAIN_TONE =
  'color-mix(in srgb, var(--color-surface-sunken) 45%, black)';
const VILLAIN_SILHOUETTE_ID = `${SILHOUETTE_ID}-villain`;
/** Filter ids per tone. */
const SILHOUETTE_FILTERS = [
  [SILHOUETTE_ID, SILHOUETTE_TONE],
  [VILLAIN_SILHOUETTE_ID, VILLAIN_TONE],
] as const;
/**
 * How tall each Sin stands, in feet (Sam, 2026-12-05; Sloth raised to 9). Each silhouette is
 * scaled so its visible drawing is exactly this tall, so they compare
 * true to size however much padding their sprites carry.
 */
const SIN_HEIGHT_FEET: Record<SinId, number> = {
  envy: 4,
  gluttony: 5,
  greed: 7,
  lust: 5.5,
  pride: 6,
  sloth: 9,
};
/** Scene units per foot: a 9 ft Sloth stands 40.5 units tall. */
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
const SinSilhouette = ({ x, sin }: { x: number; sin: SinId }) => {
  const bounds = FIGURE_BOUNDS[sin];
  if (!bounds) return null;
  const { art, inset } = SIN_SPRITES[sin];
  const footX = bounds.x + bounds.width / 2;
  const footY = bounds.y + bounds.height;
  const feetY = ridgeY(x) + FEET_SINK + (EXTRA_SINK[sin] ?? 0);
  const scale = sinScale(sin);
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
        filter={`url(#${SILHOUETTE_ID})`}
      />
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
        filter={`url(#${VILLAIN_SILHOUETTE_ID})`}
      />
      <g style={{ fill: 'var(--color-blood)' }}>
        {VILLAIN_EYES.xs.map((x) => (
          <circle key={x} cx={x} cy={VILLAIN_EYES.y} r={VILLAIN_EYES.r} />
        ))}
      </g>
    </g>
  );
};

// --- FRAMING ---
/** Edges of the drawn cast, so the viewBox can hug it. */
const CAST_LEFT = Math.min(...LINEUP.map(([x, sin]) => x - sinWidth(sin) / 2));
const CAST_RIGHT = Math.max(...LINEUP.map(([x, sin]) => x + sinWidth(sin) / 2));
const CAST_TOP = VILLAIN_AT.feetY - VILLAIN_AT.height;
/** The cast's box: a little air on the sides and above the hood. */
const CAST_VIEW = {
  x: CAST_LEFT - 4,
  y: CAST_TOP - 2,
  width: CAST_RIGHT - CAST_LEFT + 8,
  height: VILLAIN_AT.feetY - CAST_TOP + 2,
} as const;
/** Height over width of the cast box; the stage uses it to size the frame. */
export const CAST_ASPECT = CAST_VIEW.height / CAST_VIEW.width;
/** The near ridge, run far past the box on every side to meet the screen edges. */
const RIDGE_FILL_PATH = `M-3000 240 L0 222 Q90 200 180 216 Q270 200 360 222 L3360 240 V3000 H-3000 Z`;

// --- COMPONENT ---
/** Draws the ridge, the Sins' line-up and the villain at its centre. */
export const TitleCast = () => (
  <svg
    className="title-cast"
    viewBox={`${CAST_VIEW.x} ${CAST_VIEW.y} ${CAST_VIEW.width} ${CAST_VIEW.height}`}
    overflow="visible"
    aria-hidden="true"
  >
    <defs>
      {/* Keeps a sprite's shape (its alpha) and paints it one flat colour. */}
      {SILHOUETTE_FILTERS.map(([id, tone]) => (
        <filter key={id} id={id} colorInterpolationFilters="sRGB">
          <feFlood style={{ floodColor: tone }} />
          <feComposite in2="SourceAlpha" operator="in" />
        </filter>
      ))}
    </defs>
    <path d={RIDGE_FILL_PATH} style={{ fill: SILHOUETTE_TONE }} />
    {LINEUP.map(([x, sin]) => (
      <SinSilhouette key={sin} x={x} sin={sin} />
    ))}
    <Villain />
  </svg>
);
