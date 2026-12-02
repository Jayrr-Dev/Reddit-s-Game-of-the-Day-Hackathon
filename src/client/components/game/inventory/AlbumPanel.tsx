import { useState } from 'react';
import { MAX_CARRY_CARDS, type CarryCard } from '../../../../shared/game/carryCards';
import { getCard } from '../../../../shared/game/cards';
import { ModalDialog } from '../../ui/ModalDialog';
import { Button } from '../../ui/Button';
import { CardView } from '../CardView';
import './album.css';

/** Lists the whole permanent card collection, including former archive cards. */
export function AlbumPanel({ cards }: { cards: readonly CarryCard[] }) {
  const [selectedId, setSelectedId] = useState<string>();
  const [infoOpen, setInfoOpen] = useState(false);
  const selected = cards.find(card => card.id === selectedId);

  return <section className="cs-paper album-panel" aria-label="Card Album">
    <div className="album-heading">
      <h3>Album <span className="cs-inventory-count">{cards.length}</span></h3>
      <button className="album-info" type="button" title="About the Album" aria-label="About the Album"
        aria-haspopup="dialog" onClick={() => setInfoOpen(true)}>i</button>
    </div>
    <div className="cs-compartment">
      <div className="album-slots">
        {cards.map(card => <div key={card.id} className="album-slot" data-selected={selected?.id === card.id || undefined}>
          <CardView cardId={card.cardId} label={getCard(card.cardId).name}
            selected={selected?.id === card.id} onClick={() => setSelectedId(previous => previous === card.id ? undefined : card.id)} />
        </div>)}
      </div>
      {cards.length === 0 && <p className="album-empty">No cards in your Album yet.</p>}
    </div>
    {infoOpen && <ModalDialog title="Card Album" onDismiss={() => setInfoOpen(false)}
      actions={<Button variant="menu" className="col-span-2" onClick={() => setInfoOpen(false)}>Done</Button>}>
      <p>Keep up to two copies of each card, or one if it has Unique. Use Bring a Card to pack up to {MAX_CARRY_CARDS} cards for Story Mode. Your originals stay in the Album.</p>
    </ModalDialog>}
  </section>;
}
