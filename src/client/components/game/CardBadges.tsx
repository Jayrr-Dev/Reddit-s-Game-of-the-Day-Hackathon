// ===================================================================
// CARD BADGES (IMBUE SOCKETS)
// Small round sockets on an arc hugging the lower-right of a card's cost
// coin, one per Imbue slot the card has (its rarity sets how many, see
// imbueLimitFor), filling from the bottom up. An empty socket is a bare
// gold-rimmed circle; a filled one
// holds its gift's icon (see content/cardBadges.ts), with the gift's
// number in the corner (dark, with a white outline). Hover (with no button held) or
// long-press any socket for its tooltip (what an empty slot is, or the
// gift a filled one holds).
// Every card face (hand, offers, shop, deck) draws this through
// CardView, so the sockets look the same everywhere.
// ===================================================================

import { useLayoutEffect, useRef, type CSSProperties } from 'react';
import { EMPTY_SOCKET_TIP, type CardBadge } from '../../content/cardBadges';
import { Glyph } from '../ui/Glyph';
import { Tooltip } from '../ui/Tooltip';

// --- TYPES ---
/** Badge sizes for a fan card and a full-size card. */
export type BadgeSize = 'fan' | 'offer';

// --- CONSTANTS ---
/**
 * Where the sockets sit and how big each one is. They orbit the cost
 * coin's lower-right edge like beads on its rim. The coin's size comes
 * from `--card-coin-size` (set where a view enlarges the coin, e.g. the
 * combat hand in dueling-table.css), falling back to `coinSize`; the
 * coin's top-left sits `coinInset` px outside the card's corner. From
 * those, the coin's centre is `size / 2 - inset`, and each socket's
 * centre is `size / 2 + rimGap` from it (`rimGap` = a 2 px gap + the
 * socket's radius with its 1 px rim), so every socket hugs the coin at
 * the same gap whatever size the coin is drawn.
 * Socket and icon sizes are even, so centring lands on whole pixels.
 */
const SIZE_LOOK: Record<
  BadgeSize,
  {
    coinSize: string;
    coinInset: number;
    rimGap: number;
    socket: string;
    icon: string;
    count: string;
  }
> = {
  fan: {
    coinSize: '20px',
    coinInset: 6,
    rimGap: 7,
    socket: 'size-[8px]',
    icon: 'size-[6px]',
    count:
      'text-[5.5px] left-[calc(50%+2.5px)] top-[calc(50%-2.5px)] -translate-x-1/2 -translate-y-1/2 [-webkit-text-stroke:0.75px_white]',
  },
  offer: {
    coinSize: '28px',
    coinInset: 8,
    rimGap: 8,
    socket: 'size-[10px]',
    icon: 'size-[8px]',
    count:
      'text-[7px] left-[calc(50%+3.5px)] top-[calc(50%-3.5px)] -translate-x-1/2 -translate-y-1/2 [-webkit-text-stroke:1px_white]',
  },
};

/**
 * The arc the sockets follow, in degrees clockwise from "straight
 * right" of the coin. Sockets fill from the bottom up: the first sits
 * just below the coin and each next one climbs toward its right side,
 * evenly spread (90°, 45°, 0° for three slots).
 */
const ARC_START_DEG = 90;
const ARC_STEP_DEG = -45;

/**
 * Icons drawn mirrored inside a socket (Sam's call: the sword's blade
 * points up-left there).
 */
const MIRRORED_GLYPHS: ReadonlySet<string> = new Set(['sword']);

// --- HELPERS ---
/** The coin's drawn size as a CSS length (view override or default). */
const coinSizeOf = (size: BadgeSize) =>
  `var(--card-coin-size, ${SIZE_LOOK[size].coinSize})`;

/** Where the sockets' shared origin (the coin's centre) sits on the card. */
const coinCentreStyle = (size: BadgeSize): CSSProperties => {
  const centre = `calc(${coinSizeOf(size)} / 2 - ${SIZE_LOOK[size].coinInset}px)`;
  return { left: centre, top: centre };
};

/**
 * Offset of socket `index` from the coin's centre along the arc,
 * rounded to whole pixels so the socket and its icon snap to the same
 * pixel grid (a half-pixel position draws the icon visibly off-centre).
 */
const orbitStyle = (index: number, size: BadgeSize): CSSProperties => {
  const radians = ((ARC_START_DEG + index * ARC_STEP_DEG) * Math.PI) / 180;
  const radius = `(${coinSizeOf(size)} / 2 + ${SIZE_LOOK[size].rimGap}px)`;
  const along = (factor: number) =>
    `round(nearest, calc(${factor.toFixed(4)} * ${radius}), 1px)`;
  return { left: along(Math.cos(radians)), top: along(Math.sin(radians)) };
};

// --- HOOKS ---
/**
 * Centres an icon's drawing (not just its box) inside its socket. Many
 * icons sit off-centre in their own viewBox (the Poison drop leans
 * right), so after layout we measure the drawn shape with getBBox and
 * shift the viewBox to put the shape's middle at the box's middle,
 * keeping the original scale.
 */
const useCenteredGlyph = (glyphKey: string) => {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const svg = ref.current?.querySelector('svg');
    const [, , width, height] =
      svg
        ?.getAttribute('viewBox')
        ?.split(/[\s,]+/)
        .map(Number) ?? [];
    if (!svg || !width || !height) return;
    const shape = svg.getBBox();
    if (!shape.width || !shape.height) return;
    const left = shape.x + shape.width / 2 - width / 2;
    const top = shape.y + shape.height / 2 - height / 2;
    svg.setAttribute('viewBox', `${left} ${top} ${width} ${height}`);
  }, [glyphKey]);
  return ref;
};

// --- SUBCOMPONENTS ---
/** An open Imbue slot: the same gold-rimmed circle, with no icon. */
const EmptySocket = ({ size }: { size: BadgeSize }) => (
  <span
    aria-hidden
    className={`${SIZE_LOOK[size].socket} rounded-full bg-surface-sunken/80 ring-1 ring-energy/80 shadow-[0_1px_2px_rgb(0_0_0/0.6)]`}
  />
);

/**
 * A filled slot: a dark gem setting with a gold rim, the gift's icon in
 * its tone, a faint teal glow inside, and the gift's number (if any) in
 * the corner: bare dark digits with a white outline, no badge behind.
 */
const FilledSocket = ({
  badge,
  size,
}: {
  badge: CardBadge;
  size: BadgeSize;
}) => {
  const look = SIZE_LOOK[size];
  const iconRef = useCenteredGlyph(badge.glyph);
  const glow =
    'shadow-[inset_0_0_4px_var(--color-imbue),0_1px_2px_rgb(0_0_0/0.6)]';
  return (
    <span
      className={`relative grid ${look.socket} place-items-center rounded-full bg-surface-sunken ring-1 ring-energy ${glow} ${badge.toneClass}`}
    >
      <span ref={iconRef} className="grid place-items-center">
        <Glyph
          name={badge.glyph}
          className={`${look.icon} ${MIRRORED_GLYPHS.has(badge.glyph) ? '-scale-x-100' : ''}`}
        />
      </span>
      {badge.count !== undefined && (
        <span
          className={`absolute ${look.count} font-display font-black leading-none text-on-accent [paint-order:stroke_fill]`}
        >
          <span className="num-center">{badge.count}</span>
        </span>
      )}
    </span>
  );
};

// --- COMPONENT ---
/**
 * Renders a card's Imbue sockets around its cost coin: its gifts first,
 * then one empty circle per open slot, along the same arc. Nothing for a
 * card with no slots and no gifts.
 */
export const CardBadges = ({
  badges,
  slots,
  size,
}: {
  badges: readonly CardBadge[];
  /** How many Imbue slots the card has (filled and open). */
  slots: number;
  size: BadgeSize;
}) => {
  // Stacked gifts merge into one badge, so a full card can show fewer
  // badges than slots; never show fewer sockets than gifts.
  const openSlots = Math.max(0, slots - badges.length);
  if (badges.length === 0 && openSlots === 0) return null;
  /** Wraps one socket at its place on the arc, centred on that point. */
  const placeAt = (index: number) => ({
    className:
      'absolute grid -translate-x-1/2 -translate-y-1/2 place-items-center',
    style: orbitStyle(index, size),
  });
  return (
    <span
      data-imbue-sockets=""
      className="absolute z-10 size-0"
      style={coinCentreStyle(size)}
    >
      {badges.map((badge, index) => (
        <span key={badge.key} {...placeAt(index)}>
          <Tooltip
            content={{
              title: badge.title,
              description: badge.description,
              look: badge,
            }}
          >
            <FilledSocket badge={badge} size={size} />
          </Tooltip>
        </span>
      ))}
      {Array.from({ length: openSlots }, (_, index) => (
        <span key={`open-${index}`} {...placeAt(badges.length + index)}>
          <Tooltip content={EMPTY_SOCKET_TIP}>
            <EmptySocket size={size} />
          </Tooltip>
        </span>
      ))}
    </span>
  );
};
