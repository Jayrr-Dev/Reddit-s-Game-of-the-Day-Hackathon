// ===================================================================
// CARD BADGES (IMBUE SOCKETS)
// Small round sockets on an arc hugging the lower-right of a card's cost
// coin, one per Imbue slot the card has (its rarity sets how many, see
// imbueLimitFor). An empty socket is a small pale dot; a filled one
// holds its gift's icon (see content/cardBadges.ts), with the gift's
// number in the corner (dark, with a white outline). Hover (with no button held) or
// long-press a filled socket for its tooltip.
// Every card face (hand, offers, shop, deck) draws this through
// CardView, so the sockets look the same everywhere.
// ===================================================================

import { useLayoutEffect, useRef, type CSSProperties } from 'react';
import type { CardBadge } from '../../content/cardBadges';
import { Glyph } from '../ui/Glyph';
import { Tooltip } from '../ui/Tooltip';

// --- TYPES ---
/** Badge sizes for a fan card and a full-size card. */
export type BadgeSize = 'fan' | 'offer';

// --- CONSTANTS ---
/**
 * Where the sockets sit and how big each one is. They orbit the cost
 * coin's lower-right edge like beads on its rim: `anchor` is the coin's
 * centre (fan coin: 20 px, centre 4 px in and 4 px down; offer coin:
 * 28 px, centre 6 px in and 6 px down), and `orbit` is the distance from
 * there to each socket's centre (coin radius + a 2 px gap + socket
 * radius with its 1 px rim), so every socket hugs the coin at the same gap.
 */
// Socket, icon and dot sizes are all even, so centring (-50% or a
// grid's place-items-center) always lands on a whole pixel.
const SIZE_LOOK: Record<
  BadgeSize,
  {
    anchor: string;
    /** Coin centre to socket centre, in px. */
    orbit: number;
    empty: string;
    filled: string;
    icon: string;
    count: string;
  }
> = {
  fan: {
    anchor: 'left-1 top-1',
    orbit: 17,
    empty: 'size-[4px]',
    filled: 'size-[8px]',
    icon: 'size-[6px]',
    count:
      'text-[5.5px] left-[calc(50%+2.5px)] top-[calc(50%-2.5px)] -translate-x-1/2 -translate-y-1/2 [-webkit-text-stroke:0.75px_white]',
  },
  offer: {
    anchor: 'left-1.5 top-1.5',
    orbit: 22,
    empty: 'size-[4px]',
    filled: 'size-[10px]',
    icon: 'size-[8px]',
    count:
      'text-[7px] left-[calc(50%+3.5px)] top-[calc(50%-3.5px)] -translate-x-1/2 -translate-y-1/2 [-webkit-text-stroke:1px_white]',
  },
};

/**
 * The arc the sockets follow, in degrees clockwise from "straight
 * right" of the coin: the first sits just right of it, the last just
 * below it, evenly spread (0°, 45°, 90° for three slots).
 */
const ARC_START_DEG = 0;
const ARC_STEP_DEG = 45;

/**
 * Icons drawn mirrored inside a socket (Sam's call: the sword's blade
 * points up-left there).
 */
const MIRRORED_GLYPHS: ReadonlySet<string> = new Set(['sword']);

// --- HELPERS ---
/** Offset (px) of socket `index` from the coin's centre along the arc. */
const orbitOffset = (index: number, orbit: number): CSSProperties => {
  const radians = ((ARC_START_DEG + index * ARC_STEP_DEG) * Math.PI) / 180;
  return {
    // Whole pixels, so the socket and its icon snap to the same pixel
    // grid; a half-pixel position renders the icon visibly off-centre.
    left: Math.round(Math.cos(radians) * orbit),
    top: Math.round(Math.sin(radians) * orbit),
  };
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
/** An open Imbue slot: a small pale dot with a soft shadow. */
const EmptySocket = ({ size }: { size: BadgeSize }) => (
  <span
    aria-hidden
    className={`${SIZE_LOOK[size].empty} rounded-full bg-ink/90 shadow-[0_0_2px_rgb(0_0_0/0.8)]`}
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
      className={`relative grid ${look.filled} place-items-center rounded-full bg-surface-sunken ring-1 ring-energy ${glow} ${badge.toneClass}`}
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
 * then one empty dot per open slot, along the same arc. Nothing for a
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
  const look = SIZE_LOOK[size];
  // Stacked gifts merge into one badge, so a full card can show fewer
  // badges than slots; never show fewer sockets than gifts.
  const openSlots = Math.max(0, slots - badges.length);
  if (badges.length === 0 && openSlots === 0) return null;
  /** Wraps one socket at its place on the arc, centred on that point. */
  const placeAt = (index: number) => ({
    className:
      'absolute grid -translate-x-1/2 -translate-y-1/2 place-items-center',
    style: orbitOffset(index, look.orbit),
  });
  return (
    <span
      data-imbue-sockets=""
      className={`absolute z-10 size-0 ${look.anchor}`}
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
          <EmptySocket size={size} />
        </span>
      ))}
    </span>
  );
};
