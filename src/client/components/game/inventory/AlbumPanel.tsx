import { useState } from 'react';
import { type CarryCard } from '../../../../shared/game/carryCards';
import { getCard } from '../../../../shared/game/cards';
import { CAPACITY_QUEST_HOSTS } from '../../../../shared/game/capacityQuests';
import { ModalDialog } from '../../ui/ModalDialog';
import { Button } from '../../ui/Button';
import { IconButton } from '../../ui/IconButton';
import { CardView } from '../CardView';
import './album.css';

/** Cards per Hell Coffin page: two rows of three on phones, one row of six when wide. */
const ALBUM_PAGE_SIZE = 6;
const PAGE_ARROW_CLASS = 'size-8 disabled:cursor-default disabled:opacity-35';
/* HELL COFFIN HELP RULES: short bullet lines for the "About the Hell Coffin" dialog. Bold term first, plain rule after. */
const ALBUM_RULES = [
  { term: '2 copies', text: 'of each card max (1 if Unique).' },
  { term: 'Bring a Card', text: 'packs Hell Coffin cards into Story Mode.' },
  { term: 'Bag size', text: 'sets how many you can pack. Upgrade it through ' + CAPACITY_QUEST_HOSTS.carry.name + '’s questline.' },
  { term: 'Utility', text: 'cards you pack are used up when played.' },
  { term: 'Destroyed', text: 'for good removes that copy from your Hell Coffin.' },
  { term: 'Discard', text: 'or removed for one fight? Your Hell Coffin keeps it.' },
] as const;

/** Lists the whole permanent card collection, including former archive cards. */
export function AlbumPanel({ cards }: { cards: readonly CarryCard[] }) {
  const [selectedId, setSelectedId] = useState<string>();
  const [infoOpen, setInfoOpen] = useState(false);
  const [page, setPage] = useState(0);
  const pageCount = Math.max(1, Math.ceil(cards.length / ALBUM_PAGE_SIZE));
  const shownPage = Math.min(page, pageCount - 1);
  const pageCards = cards.slice(shownPage * ALBUM_PAGE_SIZE, (shownPage + 1) * ALBUM_PAGE_SIZE);
  const selected = cards.find(card => card.id === selectedId);

  return <section className="cs-paper album-panel" aria-label="Hell Coffin">
    <div className="album-heading">
      <h3>Hell Coffin <span className="cs-inventory-count">{cards.length}</span></h3>
      <button className="album-info" type="button" title="About the Hell Coffin" aria-label="About the Hell Coffin"
        aria-haspopup="dialog" onClick={() => setInfoOpen(true)}>i</button>
      {pageCount > 1 && <nav className="album-pagination" aria-label="Hell Coffin pages">
        <IconButton icon="back" label="Previous page" className={PAGE_ARROW_CLASS}
          disabled={shownPage === 0} onClick={() => setPage(shownPage - 1)} />
        <span className="album-page-count" aria-live="polite">{shownPage + 1} / {pageCount}</span>
        {/* The back glyph turned around reads as "next". */}
        <IconButton icon="back" label="Next page" className={PAGE_ARROW_CLASS + ' [&_svg]:rotate-180'}
          disabled={shownPage === pageCount - 1} onClick={() => setPage(shownPage + 1)} />
      </nav>}
    </div>
    <div className="cs-compartment">
      <div className="album-slots">
        {pageCards.map(card => <div key={card.id} className="album-slot" data-selected={selected?.id === card.id || undefined}>
          <CardView cardId={card.cardId} label={getCard(card.cardId).name}
            selected={selected?.id === card.id} onClick={() => setSelectedId(previous => previous === card.id ? undefined : card.id)} />
        </div>)}
      </div>
      {cards.length === 0 && <p className="album-empty">No cards in your Hell Coffin yet.</p>}
    </div>
    {infoOpen && <ModalDialog title="Hell Coffin" onDismiss={() => setInfoOpen(false)}
      actions={<Button variant="menu" className="col-span-2" onClick={() => setInfoOpen(false)}>Done</Button>}>
      <ul className="grid list-disc gap-1.5 pl-5 text-left">
        {ALBUM_RULES.map(rule => <li key={rule.term}><strong className="text-ink">{rule.term}</strong> {rule.text}</li>)}
      </ul>    </ModalDialog>}
  </section>;
}
