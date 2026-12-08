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
import { DECKSET_SCALING_RANK, scoreDecksetCard, scoreDecksetScaling } from '../../../../shared/balance/decksetCostCurve';
import { useIsAdmin } from '../../../lib/adminRole';
import { getCard, type CardId } from '../../../../shared/game/cards';
import { usesSpentOn } from '../../../../shared/game/uses';
import { usesForCard } from '../../../../shared/game/describe';
import type { CardRarity, Combatant, UsesSpent } from '../../../../shared/game/types';
import { TabBar } from '../../ui/TabBar';
import { DecksetPowerGraph } from './DecksetPowerGraph';
import { CardView } from '../CardView';
import { RARITY_GEM, RARITY_LABEL, rarityNameColor } from '../../../content/visuals';
import { SCROLL_FADE_STYLE } from '../../../lib/scrollFade';
import { LegendaryText } from '../../ui/LegendaryText';
import { LockedPreview } from '../../ui/LockedPreview';
import { UNLOCK_HINTS } from '../../../content/unlockHints';
import './pile-dialog.css';

// --- TYPES ---
export type PileId = 'draw' | 'discard' | 'removed';

export type CardBrowserView = PileId | 'deck';

export type PileDialogProps = {
  titleOverride?: string;
  /** Replaces the default note under the title. */
  noteOverride?: string | undefined;
  /** Request admin power labels when viewing a named Training deckset. */
  showCardPower?: boolean | undefined;
  /** Optional curated playable version of a catalog. */
  battleCards?: readonly CardId[] | undefined;
  groupByRarity?: boolean | undefined;
  /** Blurs cards the viewer hasn't had in a run deck yet (deckset browsing). */
  isCardLocked?: ((id: CardId) => boolean) | undefined;
  preserveOrder?: boolean | undefined;
  focusCloseOnOpen?: boolean;
  compact?: boolean;
  pile: CardBrowserView;
  /** The pile's cards, top of the pile last (engine order). */
  cards: readonly CardId[];
  /** You, so card numbers show your current buffs. */
  attacker: Combatant;
  killsThisTurn: number;
  killsThisFight?: number;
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

const RARITIES: readonly CardRarity[] = ['legendary', 'epic', 'rare', 'uncommon', 'common', 'basic'];

// --- HELPERS ---
/** The order a pile is shown in: draw by name, the others newest first. */
const shownOrder = (pile: CardBrowserView, cards: readonly CardId[]): CardId[] =>
  pile === 'deck' || pile === 'draw'
    ? [...cards].sort((a, b) => getCard(a).name.localeCompare(getCard(b).name))
    : [...cards].reverse();

// --- COMPONENT ---
/** Compares estimated benefits with actual play costs in damage points. */
const CardPowerLabel = ({ cardId }: { cardId: CardId }) => {
  const { benefit, benefitParts, cost, costParts, delta, percent, verdict, supportRange, wait, backlineChance } = scoreDecksetCard(cardId);
  const scaling = scoreDecksetScaling(cardId);
  const scalingGain = Math.round((scaling.benefit - benefit) * 10) / 10;
  const direction = verdict === 'on curve' ? 'on curve' : verdict === 'too strong' ? 'above curve' : 'below curve';
  const explain = (parts: typeof benefitParts) => parts.map(part => part.label + ' ' + part.points).join(', ');
  const chargeNote = benefitParts.some(part => part.label === 'expected Charge Momentum')
    ? ' Charge adds +50% to the next Melee card. This estimate assumes a 9-damage follow-up is used 70% of the time.'
    : '';
  const waitNote = wait ? ' Wait ' + wait.turns + ': Energy is paid upfront; the delayed effect is valued at ' +
    wait.payoffPercent + '% of its immediate payoff. This is a timing estimate.' : '';
  const backlineNote = backlineChance === null ? '' : ' Backline-only estimate assumes ' + backlineChance + '% target availability and no additional targets behind the Backline.';
  const detail = 'Benefit: ' + (explain(benefitParts) || 'none') + '. Play cost: ' + explain(costParts) + '.' + (supportRange
    ? ' Benefit by situation: ' + supportRange.quiet + ' point(s) when safe; ' +
      supportRange.pressured + ' when pressured. Reference assumes 10 missing HP, 15 incoming damage and a 50% chance Cleanse is useful.'
    : '') + chargeNote + waitNote + backlineNote + ' Scaling uses rank ' + DECKSET_SCALING_RANK + ' in each trait: ' + (explain(scaling.benefitParts) || 'none') + '. No temporary buffs or combos.';
  return (
    <span className="pile-card-power" title={detail}>
      <strong>Power {benefit} / {cost}</strong>
      <span>{percent}% · {direction}</span>
      <span className="deckset-power-scaled">Rank {DECKSET_SCALING_RANK}: {scaling.benefit} pts ({scalingGain >= 0 ? '+' : ''}{scalingGain})</span>
      <span>{supportRange ? 'Benefit range: ' + supportRange.quiet + ' to ' + supportRange.pressured : (delta > 0 ? '+' : '') + delta + ' pts vs. cost'}</span>
    </span>
  );
};

/** Renders the pile's cards over the fight. */
export const PileDialog = ({
  pile,
  cards,
  battleCards,
  attacker,
  titleOverride,
  noteOverride,
  preserveOrder,
  showCardPower = false,
  groupByRarity = false,
  isCardLocked,
  focusCloseOnOpen = false,
  compact = false,
  killsThisTurn,
  killsThisFight,
  usesSpent,
  followUpReady,
  onClose,
}: PileDialogProps) => {
  const isAdmin = useIsAdmin();
  const showPower = pile === 'deck' && showCardPower && isAdmin;
  const [view, setView] = useState<'build' | 'pool'>('build');
  const [powerView, setPowerView] = useState<'cards' | 'graph'>('cards');
  const showGraph = showPower && powerView === 'graph';
  const shown = battleCards && view === 'build' ? battleCards : cards;
  const entries = preserveOrder ? shown : shownOrder(pile, shown);
  const grouped = groupByRarity && pile === 'deck';
  const lockedCount = isCardLocked ? new Set(shown.filter(isCardLocked)).size : 0;
  const lockNote = isCardLocked ? (lockedCount ? lockedCount + (lockedCount === 1 ? ' blurred card is' : ' blurred cards are') + ' not in your collection yet. Add them to your deck during a run.' : 'You have found every card here.') : undefined;
  const note = noteOverride ?? lockNote ?? (preserveOrder ? 'Recent reworks first, then new cards.' : PILE_TEXT[pile].note);
  const title = titleOverride ?? PILE_TEXT[pile].title;
  const scrollStart = useRef<{ y: number; top: number } | null>(null);

  const [inspected, setInspected] = useState<CardId | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const backButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (inspected) backButton.current?.focus();
    else opener.current?.focus({ preventScroll: true });
  }, [inspected]);
  const spentFor = (id: CardId) => pile === 'removed' ? usesForCard(id, attacker) ?? 0 : usesSpentOn(usesSpent, id);
  const renderCards = (list: readonly CardId[]) => (
    <div className="pile-dialog-cards">
      {list.map((cardId, index) => {
        const key = cardId + '-' + index;
        const card = <CardView key={key} cardId={cardId} usesSpent={spentFor(cardId)}
          onClick={() => { opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null; setInspected(cardId); }}
          {...{ attacker, killsThisTurn, killsThisFight, followUpReady }} size="offer" />;
        if (isCardLocked?.(cardId)) return <LockedPreview key={key} isLocked hint={UNLOCK_HINTS.card}>{card}</LockedPreview>;
        return showPower ? (
          <div key={key} className="pile-card-with-power">{card}<CardPowerLabel cardId={cardId} /></div>
        ) : card;
      })}
    </div>
  );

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
        data-compact={compact || undefined}
        aria-label={title}
        className="pile-dialog flex max-h-full w-full flex-col rounded-lg bg-surface ring-1 ring-edge shadow-[0_10px_30px_rgb(0_0_0/0.6)]"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="flex flex-col gap-0.5">
          <h2 className="text-balance font-display text-lg font-black uppercase tracking-widest text-accent">
            {title} · {entries.length}
          </h2>
          {battleCards ? <TabBar ids={['build', 'pool']} labels={{ build: 'Battle deck', pool: 'Card pool' }} tab={view} onTab={setView} className="mt-1" />
            : <span className="text-[11px] text-ink-muted">{showPower ? 'First-pass cost curve: benefit / play cost in damage points.' : note}</span>}
          {showPower && <TabBar ids={['cards', 'graph']} labels={{ cards: 'Cards', graph: 'Power graph' }}
            tab={powerView} onTab={setPowerView} className="mt-1" />}
        </header>
        <div
          className="pile-dialog-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain touch-pan-y"
          style={grouped && !showGraph ? undefined : SCROLL_FADE_STYLE}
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
          ) : showGraph ? <DecksetPowerGraph cards={shown} /> : grouped ? (
            RARITIES.map(rarity => {
              const list = entries.filter(id => getCard(id).rarity === rarity);
              if (!list.length) return null;
              const gem = RARITY_GEM[rarity];
              return <section key={rarity} className="pile-rarity-group" data-pile-rarity={rarity}>
                <h3 className="pile-rarity-heading" style={{ color: rarityNameColor(rarity) }}>
                  {gem && <span className={'pile-rarity-gem ' + gem} aria-hidden="true" />}
                  <LegendaryText text={RARITY_LABEL[rarity]} /> <span className="text-ink-muted">{list.length}</span>
                </h3>
                {renderCards(list)}
              </section>;
            })
          ) : renderCards(entries)}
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
            <CardView cardId={inspected} isPreview size="offer" usesSpent={spentFor(inspected)}
              attacker={attacker} killsThisTurn={killsThisTurn} killsThisFight={killsThisFight} followUpReady={followUpReady} />
          </div>
          <button ref={backButton} type="button" className="rounded-full bg-surface-raised px-5 py-2 text-sm font-bold text-ink ring-1 ring-edge">
            Back to {title.toLowerCase()}
          </button>
        </div>
      )}
    </div>
  );
};
