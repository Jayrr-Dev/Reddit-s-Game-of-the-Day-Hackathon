// ===================================================================
// TEST CARD DIALOG
// Full-screen training picker: every card shown as a real card, on
// shelves by deck and rarity, with recently changed cards on top.
// Search, deck and rarity filters narrow the shelves.
// ===================================================================

import { useEffect, useId, useMemo, useRef, useState, type RefObject } from 'react';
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

// --- HELPERS ---
/** Counts unique cards across shelves (a recent card also sits on its deck shelf). */
const uniqueCardCount = (shelves: readonly TestCardShelf[]): number =>
  new Set(shelves.flatMap(shelf => shelf.bands.flatMap(band => band.cards))).size;

// --- COMPONENTS ---
/** One rarity band: an optional heading and a grid of pickable cards. */
const BandGrid = ({ band, full, onPick }: { band: TestCardBand; full: boolean; onPick: (card: CardId) => void }) =>
  <div className="test-card-band">
    {band.rarity && <h4 className="test-card-rarity">
      <RarityGem gemClass={RARITY_GEM[band.rarity] ?? ''} className="test-card-gem" />
      {RARITY_LABEL[band.rarity]} <span>{band.cards.length}</span></h4>}
    <ul className="test-card-grid">
      {band.cards.map(id => <li key={id}>
        <CardView cardId={id} size="offer" isDisabled={full || isCardDisabled(id)}
          label={isCardDisabled(id) ? getCard(id).name + ', disabled' : 'Add ' + getCard(id).name}
          onClick={() => onPick(id)} />
      </li>)}
    </ul>
  </div>;

/** One deck shelf: its name, card count and rarity bands. */
const ShelfView = ({ shelf, full, onPick }: { shelf: TestCardShelf; full: boolean; onPick: (card: CardId) => void }) => {
  const count = shelf.bands.reduce((total, band) => total + band.cards.length, 0);
  return <section className="test-card-shelf" aria-label={shelf.name}>
    <h3>{shelf.name} <span>{count}</span></h3>
    {shelf.bands.map(band => <BandGrid key={band.rarity ?? 'recent'} band={band} full={full} onPick={onPick} />)}
  </section>;
};

/** Search box, deck select and rarity toggles. */
const FilterBar = ({ filters, input }: { filters: ReturnType<typeof useTestCardShelves>; input: RefObject<HTMLInputElement | null> }) =>
  <div className="test-card-filters">
    <input ref={input} type="search" aria-label="Search cards" placeholder="Search cards…" value={filters.query}
      onChange={event => filters.setQuery(event.currentTarget.value)} />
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
    <div className="test-card-shelves">
      {filters.shelves.map(shelf => <ShelfView key={shelf.id} shelf={shelf} full={full} onPick={onPick} />)}
      {!filters.shelves.length && <p className="test-card-empty">No cards match your filters.</p>}
    </div>
  </dialog>;
}
