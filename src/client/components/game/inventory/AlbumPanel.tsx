import { useState } from 'react';
import { type CarryCard } from '../../../../shared/game/carryCards';
import { getCard } from '../../../../shared/game/cards';
import { ModalDialog } from '../../ui/ModalDialog';
import { Button } from '../../ui/Button';
import { CardView } from '../CardView';
import './album.css';

/** Lists the whole permanent card collection, including former archive cards. */
export function AlbumPanel({ cards }: { cards: readonly CarryCard[] }) {
  const [selectedId, setSelectedId] = useState<string>();
  const [infoOpen, setInfoOpen] = useState(false);
  const [page, setPage] = useState(0);
  const pageCount = Math.max(1, Math.ceil(cards.length / 3));
  const shownPage = Math.min(page, pageCount - 1);
  const pageCards = cards.slice(shownPage * 3, shownPage * 3 + 3);
  const selected = cards.find(card => card.id === selectedId);

  return <section className="cs-paper album-panel" aria-label="Card Album">
    <div className="album-heading">
      <h3>Album <span className="cs-inventory-count">{cards.length}</span></h3>
      <button className="album-info" type="button" title="About the Album" aria-label="About the Album"
        aria-haspopup="dialog" onClick={() => setInfoOpen(true)}>i</button>
    </div>
    <div className="cs-compartment">
      <div className="album-slots">
        {pageCards.map(card => <div key={card.id} className="album-slot" data-selected={selected?.id === card.id || undefined}>
          <CardView cardId={card.cardId} label={getCard(card.cardId).name}
            selected={selected?.id === card.id} onClick={() => setSelectedId(previous => previous === card.id ? undefined : card.id)} />
        </div>)}
      </div>
      {pageCount > 1 && <nav className="album-pagination" aria-label="Album pages">
        <Button variant="menu" disabled={shownPage === 0} onClick={() => setPage(shownPage - 1)}>Previous</Button>
        <span aria-live="polite">{shownPage + 1} / {pageCount}</span>
        <Button variant="menu" disabled={shownPage === pageCount - 1} onClick={() => setPage(shownPage + 1)}>Next</Button>
      </nav>}
      {cards.length === 0 && <p className="album-empty">No cards in your Album yet.</p>}
    </div>
    {infoOpen && <ModalDialog title="Card Album" onDismiss={() => setInfoOpen(false)}
      actions={<Button variant="menu" className="col-span-2" onClick={() => setInfoOpen(false)}>Done</Button>}>
      <p>Keep up to two copies of each card, or one if it has Unique. Use Bring a Card to pack cards for Story Mode. Your Bag determines how many you can bring. A packed Utility is spent when used. If a packed card is permanently Destroyed, that exact copy is removed from your Album. Discarding a card or removing it for one fight does not affect the Album.</p>
    </ModalDialog>}
  </section>;
}
