import { useState } from 'react';
import { type CarryCard } from '../../../../shared/game/carryCards';
import { getCard } from '../../../../shared/game/cards';
import { ModalDialog } from '../../ui/ModalDialog';
import { Button } from '../../ui/Button';
import { IconButton } from '../../ui/IconButton';
import { CardView } from '../CardView';
import './album.css';

/** Cards per Album page: two rows of three on phones, one row of six when wide. */
const ALBUM_PAGE_SIZE = 6;
const PAGE_ARROW_CLASS = 'size-8 disabled:cursor-default disabled:opacity-35';

/** Lists the whole permanent card collection, including former archive cards. */
export function AlbumPanel({ cards }: { cards: readonly CarryCard[] }) {
  const [selectedId, setSelectedId] = useState<string>();
  const [infoOpen, setInfoOpen] = useState(false);
  const [page, setPage] = useState(0);
  const pageCount = Math.max(1, Math.ceil(cards.length / ALBUM_PAGE_SIZE));
  const shownPage = Math.min(page, pageCount - 1);
  const pageCards = cards.slice(shownPage * ALBUM_PAGE_SIZE, (shownPage + 1) * ALBUM_PAGE_SIZE);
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
        <IconButton icon="back" label="Previous page" className={PAGE_ARROW_CLASS}
          disabled={shownPage === 0} onClick={() => setPage(shownPage - 1)} />
        <span className="album-page-count" aria-live="polite">{shownPage + 1} / {pageCount}</span>
        {/* The back glyph turned around reads as "next". */}
        <IconButton icon="back" label="Next page" className={PAGE_ARROW_CLASS + ' [&_svg]:rotate-180'}
          disabled={shownPage === pageCount - 1} onClick={() => setPage(shownPage + 1)} />
      </nav>}
      {cards.length === 0 && <p className="album-empty">No cards in your Album yet.</p>}
    </div>
    {infoOpen && <ModalDialog title="Card Album" onDismiss={() => setInfoOpen(false)}
      actions={<Button variant="menu" className="col-span-2" onClick={() => setInfoOpen(false)}>Done</Button>}>
      <p>Keep up to two copies of each card, or one if it has Unique. Use Bring a Card to pack cards for Story Mode. Your Bag determines how many you can bring. A packed Utility is spent when used. If a packed card is permanently Destroyed, that exact copy is removed from your Album. Discarding a card or removing it for one fight does not affect the Album.</p>
    </ModalDialog>}
  </section>;
}
