// ===================================================================
// CARD BADGES (IMBUE SOCKETS)
// A neat column of small round sockets directly under a card's cost
// coin, one per Imbue slot the card has (its rarity sets how many, see
// imbueLimitFor). An empty socket is a small pale dot; a filled one
// holds its gift's icon (see content/cardBadges.ts), with the gift's
// number in the corner (dark, with a white outline). Hover (with no button held) or
// long-press a filled socket for its tooltip.
// Every card face (hand, offers, shop, deck) draws this through
// CardView, so the sockets look the same everywhere.
// ===================================================================

import { useLayoutEffect, useRef } from 'react';
import type { CardBadge } from '../../content/cardBadges';
import { Glyph } from '../ui/Glyph';
import { Tooltip } from '../ui/Tooltip';

// --- TYPES ---
/** Badge sizes for a fan card and a full-size card. */
export type BadgeSize = 'fan' | 'offer';

// --- CONSTANTS ---
/**
 * Where the column sits and how big each socket is. The column is
 * centred under the cost coin (fan coin: 20 px, centre 4 px in from the
 * card's left edge, bottom 14 px down; offer coin: 28 px, centre 6 px
 * in, bottom 20 px down) and starts just below it, so the first socket
 * never touches the coin and three open dots stay on the artwork.
 * Spacing is even: every row is its socket plus one fixed gap (2 px on a
 * fan card, 3 px full size; a filled socket also counts its 1 px rim on
 * each side), so coin-to-socket, socket-to-socket and socket-to-dot
 * gaps all match.
 */
const SIZE_LOOK: Record<
  BadgeSize,
  {
    column: string;
    /** Row height for an open dot and for a filled socket (sets the spacing). */
    emptyCell: string;
    filledCell: string;
    empty: string;
    filled: string;
    icon: string;
    count: string;
  }
> = {
  fan: {
    column: 'left-1 top-[15px] w-[10px] -translate-x-1/2',
    emptyCell: 'h-[5px]',
    filledCell: 'h-[12px]',
    empty: 'size-[3px]',
    filled: 'size-[8px]',
    icon: 'size-[6px]',
    count:
      'text-[5.5px] -right-[2px] -top-[5px] [-webkit-text-stroke:0.75px_white]',
  },
  offer: {
    column: 'left-1.5 top-[21.5px] w-[13px] -translate-x-1/2',
    emptyCell: 'h-[8px]',
    filledCell: 'h-[16px]',
    empty: 'size-[5px]',
    filled: 'size-[11px]',
    icon: 'size-2',
    count: 'text-[7px] -right-[3px] -top-[6px] [-webkit-text-stroke:1px_white]',
  },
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
        <Glyph name={badge.glyph} className={look.icon} />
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
 * Renders a card's Imbue sockets under its cost coin: its gifts first,
 * then one empty dot per open slot. Nothing for a card with no slots
 * and no gifts.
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
  return (
    <span
      data-imbue-sockets=""
      className={`absolute z-10 flex flex-col items-center ${look.column}`}
    >
      {badges.map((badge) => (
        <span
          key={badge.key}
          className={`grid ${look.filledCell} place-items-center`}
        >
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
        <span
          key={`open-${index}`}
          className={`grid ${look.emptyCell} place-items-center`}
        >
          <EmptySocket size={size} />
        </span>
      ))}
    </span>
  );
};
