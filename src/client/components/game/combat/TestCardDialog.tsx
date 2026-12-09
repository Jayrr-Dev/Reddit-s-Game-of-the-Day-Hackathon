// ===================================================================
// TEST CARD DIALOG
// Full-screen training picker: every card shown as a real card, on
// shelves by deck and rarity, with recently changed cards on top.
// Search, deck and rarity filters narrow the shelves.
// ===================================================================

import { memo, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { isCardDisabled } from '../../../../shared/game/cardAvailability';
import { getCard, type CardId } from '../../../../shared/game/cards';
import {
  TEST_CARD_RARITIES, TEST_CARD_SHELF_NAMES, testCardShelves,
  type TestCardBand, type TestCardShelf,
} from '../../../../shared/game/testCardCatalog';
import type { CardRarity } from '../../../../shared/game/types';
import { RARITY_GEM, RARITY_LABEL } from '../../../content/visuals';
import { FantasyOrnament } from '../../ui/FantasyOrnament';
import { Glyph } from '../../ui/Glyph';
import { RarityGem } from '../../ui/RarityGem';
import { SearchField } from '../../ui/SearchField';
import { CardView } from '../CardView';
import { SEARCH_INDEX, normalizeSearch } from '../deckCardSearch';
import './testCardDialog.css';

// --- TYPES ---
type TestCardDialogProps = {
  handCount: number; handLimit: number; onPick: (card: CardId) => void; onClose: () => void;
};
/** 'all' shows every deck or rarity. */
type DeckFilter = string;
type RarityFilter = CardRarity | 'all';

// --- CONSTANTS ---
const ALL = 'all';

// --- HOOKS ---
/** Search, deck and rarity filters, and the shelves they leave. */
function useTestCardShelves() {
  const [query, setQuery] = useState('');
  const [deck, setDeck] = useState<DeckFilter>(ALL);
  const [rarity, setRarity] = useState<RarityFilter>(ALL);
  const shelves = useMemo(() => {
    const tokens = normalizeSearch(query).split(' ').filter(Boolean);
    const ids = SEARCH_INDEX
      .filter(entry => tokens.every(token => entry.text.includes(token)))
      .map(entry => entry.id)
      .filter(id => rarity === ALL || getCard(id).rarity === rarity);
    return testCardShelves(ids).filter(shelf => deck === ALL || shelf.id === deck);
  }, [query, deck, rarity]);
  return { query, setQuery, deck, setDeck, rarity, setRarity, shelves };
}

/** Opens the native dialog as a modal on mount and focuses the search box. */
function useModalDialog(focus: RefObject<HTMLInputElement | null>) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    node.showModal();
    focus.current?.focus();
    return () => node.close();
  }, [focus]);
  return dialog;
}

// Observe the light, fixed-height slots, not the card faces. With the same top
// and bottom edge, a row mounts together while CSS still decides its column count.
type WatchCardSlot = (node: HTMLLIElement, setNear: (near: boolean) => void) => () => void;

function useCardWindow(scroller: RefObject<HTMLDivElement | null>): WatchCardSlot {
  const slots = useRef(new Map<Element, (near: boolean) => void>());
  const observer = useRef<IntersectionObserver | undefined>(undefined);
  useEffect(() => {
    const root = scroller.current;
    if (!root) return;
    if (typeof IntersectionObserver === 'undefined') {
      for (const setNear of slots.current.values()) setNear(true);
      return;
    }
    const windowing = new IntersectionObserver(entries => {
      for (const entry of entries) slots.current.get(entry.target)?.(entry.isIntersecting);
    }, { root, rootMargin: '180px 0px' });
    observer.current = windowing;
    for (const node of slots.current.keys()) windowing.observe(node);
    return () => {
      windowing.disconnect();
      observer.current = undefined;
    };
  }, [scroller]);
  return useCallback((node, setNear) => {
    slots.current.set(node, setNear);
    observer.current?.observe(node);
    return () => {
      observer.current?.unobserve(node);
      slots.current.delete(node);
    };
  }, []);
}

// --- HELPERS ---
/** Counts unique cards across shelves (a recent card also sits on its deck shelf). */
const uniqueCardCount = (shelves: readonly TestCardShelf[]): number =>
  new Set(shelves.flatMap(shelf => shelf.bands.flatMap(band => band.cards))).size;

// --- COMPONENTS ---
const CardSlot = memo(function CardSlot({ id, full, onPick, watch }: {
  id: CardId; full: boolean; onPick: (card: CardId) => void; watch: WatchCardSlot;
}) {
  const [near, setNear] = useState(() => typeof IntersectionObserver === 'undefined');
  const [focused, setFocused] = useState(false);
  const placeholder = useRef<HTMLButtonElement | null>(null);
  const slot = useRef<HTMLLIElement | null>(null);
  const mounted = near || focused;
  const setSlot = useCallback((node: HTMLLIElement | null) => {
    slot.current = node;
    if (node) return watch(node, setNear);
  }, [watch]);
  useLayoutEffect(() => {
    if (mounted && document.activeElement === placeholder.current) {
      slot.current?.querySelector<HTMLButtonElement>('.card-face')?.focus({ preventScroll: true });
    }
  }, [mounted]);
  const available = !isCardDisabled(id);
  const label = available ? 'Add ' + getCard(id).name : getCard(id).name + ', disabled';
  const disabled = full || !available;
  const pick = () => { if (!disabled) onPick(id); };
  return <li ref={setSlot} onFocus={() => setFocused(true)} onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
  }}>
    {/* Keep keyboard browsing sequential, even beyond the mounted window. Leave
        the slot button in place until focus can transfer to the new face. */}
    <button ref={placeholder} type="button" className="test-card-slot-placeholder" aria-label={label}
      disabled={disabled} tabIndex={mounted ? -1 : undefined} data-card-mounted={mounted || undefined}
      aria-hidden={mounted || undefined} onFocus={() => setFocused(true)} onClick={pick} />
    {mounted && <CardView cardId={id} size="offer" isDisabled={disabled} label={label} onClick={pick} />}
  </li>;
});
/** One rarity band: an optional heading and a grid of pickable cards. */
const BandGrid = ({ band, full, onPick, watch }: { band: TestCardBand; full: boolean; onPick: (card: CardId) => void; watch: WatchCardSlot }) =>
  <div className="test-card-band">
    {band.rarity && <h4 className="test-card-rarity">
      <RarityGem gemClass={RARITY_GEM[band.rarity] ?? ''} className="test-card-gem" />
      {RARITY_LABEL[band.rarity]} <span>{band.cards.length}</span></h4>}
    <ul className="test-card-grid">
      {band.cards.map(id => <CardSlot key={id} id={id} full={full} onPick={onPick} watch={watch} />)}
    </ul>
  </div>;

/** One deck shelf: its name, card count and rarity bands. */
const ShelfView = ({ shelf, full, onPick, watch }: { shelf: TestCardShelf; full: boolean; onPick: (card: CardId) => void; watch: WatchCardSlot }) => {
  const count = shelf.bands.reduce((total, band) => total + band.cards.length, 0);
  return <section className="test-card-shelf" aria-label={shelf.name}>
    <h3>{shelf.name} <span>{count}</span></h3>
    {shelf.bands.map(band => <BandGrid key={band.rarity ?? 'recent'} band={band} full={full} onPick={onPick} watch={watch} />)}
  </section>;
};

/** Search box, deck select and rarity toggles. */
const FilterBar = ({ filters, input }: { filters: ReturnType<typeof useTestCardShelves>; input: RefObject<HTMLInputElement | null> }) =>
  <div className="test-card-filters">
    <SearchField ref={input} label="Search cards" placeholder="Search cards…" value={filters.query} onChange={filters.setQuery} />
    <select aria-label="Deck" value={filters.deck} onChange={event => filters.setDeck(event.currentTarget.value)}>
      <option value={ALL}>All decks</option>
      {TEST_CARD_SHELF_NAMES.map(shelf => <option key={shelf.id} value={shelf.id}>{shelf.name}</option>)}
    </select>
    <div className="test-card-rarities" role="group" aria-label="Rarity">
      {([ALL, ...TEST_CARD_RARITIES] as const).map(rarity => <button key={rarity} type="button"
        aria-pressed={filters.rarity === rarity} onClick={() => filters.setRarity(rarity)}>
        {rarity === ALL ? 'All' : RARITY_LABEL[rarity]}
      </button>)}
    </div>
  </div>;

/** The full-screen "Add a test card" picker. */
export function TestCardDialog({ handCount, handLimit, onPick, onClose }: TestCardDialogProps) {
  const input = useRef<HTMLInputElement>(null);
  const dialog = useModalDialog(input);
  const title = useId();
  const filters = useTestCardShelves();
  const scroller = useRef<HTMLDivElement>(null);
  const watch = useCardWindow(scroller);
  const full = handCount >= handLimit;
  const count = uniqueCardCount(filters.shelves);
  return <dialog ref={dialog} className="test-card-dialog fantasy-modal" aria-labelledby={title}
    onCancel={event => { event.preventDefault(); event.stopPropagation(); onClose(); }}>
    <FantasyOrnament />
    <header>
      <div><h2 id={title}>Add a test card</h2>
        <p role="status">{count} {count === 1 ? 'card' : 'cards'} · {full ? 'Hand full. Play a card first.' : handCount + '/' + handLimit + ' in hand'}</p></div>
      <button type="button" className="test-card-close" aria-label="Close card picker" onClick={onClose}><Glyph name="close" className="size-4" /></button>
    </header>
    <FilterBar filters={filters} input={input} />
    <div className="test-card-shelves" ref={scroller}>
      {filters.shelves.map(shelf => <ShelfView key={shelf.id} shelf={shelf} full={full} onPick={onPick} watch={watch} />)}
      {!filters.shelves.length && <p className="test-card-empty">No cards match your filters.</p>}
    </div>
  </dialog>;
}
