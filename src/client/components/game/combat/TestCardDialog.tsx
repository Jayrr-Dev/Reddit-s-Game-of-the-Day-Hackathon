import { useEffect, useId, useRef, useState } from 'react';
import { isCardDisabled } from '../../../../shared/game/cardAvailability';
import { CardDisabledIcon } from '../CardDisabledIcon';
import { getCard, type CardId } from '../../../../shared/game/cards';
import { RARITY_LABEL } from '../../../content/visuals';
import { FantasyOrnament } from '../../ui/FantasyOrnament';
import { Glyph } from '../../ui/Glyph';
import { SEARCH_INDEX, normalizeSearch } from '../deckCardSearch';
import './testCardDialog.css';
import { LegendaryText } from '../../ui/LegendaryText';

const OPTIONS = SEARCH_INDEX.map(entry => ({ ...entry, card: getCard(entry.id) }))
  .sort((a, b) => a.card.name.localeCompare(b.card.name));

export function TestCardDialog({ handCount, handLimit, onPick, onClose }: {
  handCount: number; handLimit: number; onPick: (card: CardId) => void; onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const title = useId();
  const [query, setQuery] = useState('');
  const full = handCount >= handLimit;
  const tokens = normalizeSearch(query).split(' ').filter(Boolean);
  const cards = OPTIONS.filter(entry => tokens.every(token => entry.text.includes(token)));
  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    node.showModal();
    input.current?.focus();
    return () => node.close();
  }, []);
  return <dialog ref={dialog} className="test-card-dialog fantasy-modal" aria-labelledby={title}
    onCancel={event => { event.preventDefault(); event.stopPropagation(); onClose(); }}
    onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
    <section>
      <FantasyOrnament />
      <header>
        <div><h2 id={title}>Add a test card</h2><p>For this training fight only.</p></div>
        <button type="button" className="test-card-close" aria-label="Close card picker" onClick={onClose}><Glyph name="close" className="size-4" /></button>
      </header>
      <div className="test-card-body">
        <input ref={input} type="search" aria-label="Search cards" placeholder="Search cards…" value={query}
          onChange={event => setQuery(event.currentTarget.value)} />
        <p className="test-card-summary"><span>{cards.length} {cards.length === 1 ? 'card' : 'cards'}</span>
          <span role="status">{full ? 'Hand full. Play a card first.' : handCount + '/' + handLimit + ' in hand'}</span></p>
        <ul className="test-card-list" aria-label="Matching cards">
          {cards.map(({ id, card }) => <li key={id}><button type="button" aria-label={isCardDisabled(id) ? card.name + ', disabled' : 'Add ' + card.name} disabled={full || isCardDisabled(id)} onClick={() => onPick(id)}>
            <span className="test-card-cost" aria-label={card.cost + ' Energy'}>{card.cost}</span>
            <span><strong>{card.name}</strong><small><LegendaryText text={RARITY_LABEL[card.rarity]} /></small></span>
            {isCardDisabled(id) ? <CardDisabledIcon className="size-4" aria-hidden="true" /> : <span className="test-card-add" aria-hidden="true">+</span>}
          </button></li>)}
          {!cards.length && <li className="test-card-empty">No cards match your search.</li>}
        </ul>
      </div>
    </section>
  </dialog>;
}