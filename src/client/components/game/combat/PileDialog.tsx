// ===================================================================
// PILE DIALOG
// Tapping the draw or discard pile opens this sheet: every card in that
// pile, as real cards in a grid that scrolls, with the top and bottom
// edges fading out (a mask) so cards slide in and out of view softly.
// One dialog serves both piles. The draw pile is listed sorted by name
// so it never gives away the order you will draw in. Closes on the
// backdrop, the Close button or Esc.
// ===================================================================

import { useEffect, useRef, useState } from 'react';
import { getCard, type CardId } from '../../../../shared/game/cards';
import { usesOf, usesSpentOn } from '../../../../shared/game/uses';
import type { Combatant, UsesSpent } from '../../../../shared/game/types';
import { TabBar } from '../../ui/TabBar';
import { CardView } from '../CardView';
import { SCROLL_FADE_STYLE } from '../../../lib/scrollFade';

// --- TYPES ---
export type PileId = 'draw' | 'discard' | 'removed';

export type CardBrowserView = PileId | 'deck';

export type PileDialogProps = {
  titleOverride?: string;
  /** Optional curated playable version of a catalog. */
  battleCards?: readonly CardId[] | undefined;
  focusCloseOnOpen?: boolean;
  pile: CardBrowserView;
  /** The pile's cards, top of the pile last (engine order). */
  cards: readonly CardId[];
  /** You, so card numbers show your current buffs. */
  attacker: Combatant;
  killsThisTurn: number;
  usesSpent: UsesSpent;
  followUpReady?: boolean | undefined;
  onClose: () => void;
};

// --- CONSTANTS ---
/** Each pile's title and the note under it. */
const PILE_TEXT: Record<CardBrowserView, { title: string; note: string }> = {
  deck: { title: 'Deck', note: 'Sorted by name.' },
  draw: { title: 'Draw pile', note: 'Sorted by name: the order is a secret.' },
  discard: { title: 'Discard pile', note: 'Most recent first.' },
  removed: {
    title: 'Remove pile',
    note: 'Out of play until the fight is over. Most recent first.',
  },
};

// --- HELPERS ---
/** The order a pile is shown in: draw by name, the others newest first. */
const shownOrder = (pile: CardBrowserView, cards: readonly CardId[]): CardId[] =>
  pile === 'deck' || pile === 'draw'
    ? [...cards].sort((a, b) => getCard(a).name.localeCompare(getCard(b).name))
    : [...cards].reverse();

// --- COMPONENT ---
/** Renders the pile's cards over the fight. */
export const PileDialog = ({
  pile,
  cards,
  battleCards,
  attacker,
  titleOverride,
  focusCloseOnOpen = false,
  killsThisTurn,
  usesSpent,
  followUpReady,
  onClose,
}: PileDialogProps) => {
  const [view, setView] = useState<'build' | 'pool'>('build');
  const shown = battleCards && view === 'build' ? battleCards : cards;
  const entries = shownOrder(pile, shown);
  const { note } = PILE_TEXT[pile];
  const title = titleOverride ?? PILE_TEXT[pile].title;
  const scrollStart = useRef<{ y: number; top: number } | null>(null);

  const [inspected, setInspected] = useState<CardId | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const backButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (inspected) backButton.current?.focus();
    else opener.current?.focus({ preventScroll: true });
  }, [inspected]);
  const spentFor = (id: CardId) => pile === 'removed' ? (usesOf(id) ?? 1) - 1 : usesSpentOn(usesSpent, id);

  // ESC CLOSES
  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (inspected) setInspected(null); else onClose();
      }
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [onClose, inspected]);

  return (
    <div
      className="absolute inset-0 z-[60] flex items-center justify-center bg-black/70 p-3 animate-tooltip-in"
      onClick={onClose}
    >
      <section
        role="dialog"
        inert={inspected !== null}
        aria-modal="true"
        aria-label={title}
        className="pile-dialog flex max-h-full w-full flex-col rounded-lg bg-surface ring-1 ring-edge shadow-[0_10px_30px_rgb(0_0_0/0.6)]"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="flex flex-col gap-0.5">
          <h2 className="text-balance font-display text-lg font-black uppercase tracking-widest text-accent">
            {title} · {entries.length}
          </h2>
          {battleCards ? <TabBar ids={['build', 'pool']} labels={{ build: 'Battle deck', pool: 'Card pool' }} tab={view} onTab={setView} className="mt-1" />
            : <span className="text-[11px] text-ink-muted">{note}</span>}
        </header>
        <div
          className="pile-dialog-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain touch-pan-y"
          style={SCROLL_FADE_STYLE}
          onPointerDown={(event) => {
            if (event.pointerType === 'mouse' && event.button === 0)
              scrollStart.current = { y: event.clientY, top: event.currentTarget.scrollTop };
          }}
          onPointerMove={(event) => {
            const start = scrollStart.current;
            if (!start || event.buttons !== 1 || event.pointerType !== 'mouse') return;
            const delta = event.clientY - start.y;
            if (Math.abs(delta) < 4 && !event.currentTarget.hasPointerCapture(event.pointerId)) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            event.currentTarget.scrollTop = start.top - delta;
          }}
          onPointerUp={() => { scrollStart.current = null; }}
          onPointerCancel={() => { scrollStart.current = null; }}
          onPointerLeave={() => { scrollStart.current = null; }}
        >
          {shown.length === 0 ? (
            <p className="py-6 text-center text-sm text-ink-muted">
              No cards here.
            </p>
          ) : (
            <div className="pile-dialog-cards">
              {entries.map((cardId, index) => (
                <CardView
                  key={`${cardId}-${index}`}
                  cardId={cardId}
                  usesSpent={spentFor(cardId)}
                  onClick={() => { opener.current = document.activeElement as HTMLElement; setInspected(cardId); }}
                  {...{ attacker, killsThisTurn, followUpReady }}
                  size="offer"
                />
              ))}
            </div>
          )}
        </div>
        <button
          type="button"
          autoFocus={focusCloseOnOpen}
          onClick={onClose}
          className="self-center rounded-full bg-surface-raised px-5 py-1.5 font-display text-sm font-bold uppercase tracking-wider text-ink ring-1 ring-edge active:scale-95"
        >
          Close
        </button>
      </section>
      {inspected && (
        <div role="dialog" aria-modal="true" aria-label={getCard(inspected).name}
          className="pile-inspector absolute inset-0 flex flex-col items-center justify-center gap-4 overflow-auto bg-black/90 p-4"
          onClick={event => { event.stopPropagation(); setInspected(null); }}>
          <div className="pile-inspector-card" onClick={event => event.stopPropagation()}>
            <CardView cardId={inspected} size="offer" usesSpent={spentFor(inspected)}
              attacker={attacker} killsThisTurn={killsThisTurn} followUpReady={followUpReady} />
          </div>
          <button ref={backButton} type="button" className="rounded-full bg-surface-raised px-5 py-2 text-sm font-bold text-ink ring-1 ring-edge">
            Back to {title.toLowerCase()}
          </button>
        </div>
      )}
    </div>
  );
};
