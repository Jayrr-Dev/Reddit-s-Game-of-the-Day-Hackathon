import { useState } from 'react';
import { getCard, type CardId } from '../../../../shared/game/cards';
import type { CardRarity } from '../../../../shared/game/types';
import { CardPlacementSurface } from './CardPlacementDemo';

import { EventRuleText } from '../EventRuleText';
import { ProgressiveImg } from '../../ui/ProgressiveImage';
import altar from '../../../assets/terrain/event-dark-altar.webp';
import { eventIllustration } from './eventIllustrations';

const SAMPLE_DECK = ['arcaneBolt', 'boneWard', 'ruin', 'thornMail', 'cataclysm', 'cycloneCleave'] as const satisfies readonly CardId[];
const GOLD: Record<CardRarity, number> = { basic: 10, common: 20, uncommon: 35, rare: 60, epic: 100, legendary: 160 };
const payout = (card: CardId) => GOLD[getCard(card).rarity];

type Offering = {
  deck: readonly CardId[];
  selected: CardId;
  placed: boolean;
  result?: CardId;
};

const freshOffering = (): Offering => ({ deck: SAMPLE_DECK, selected: SAMPLE_DECK[0], placed: false });

/** Preview only. Uses the same altar placement interaction as the Card Altar demo. */
export function CardOfferingPreview({ onClose }: { onClose: () => void }) {
  const [offering, setOffering] = useState(freshOffering);
  const { deck, selected, placed, result } = offering;

  const confirm = () => setOffering(current => {
    if (!current.placed || current.result) return current;
    const index = current.deck.indexOf(current.selected);
    if (index < 0) return current;
    return { ...current, result: current.selected, deck: current.deck.filter((_, i) => i !== index) };
  });

  return <section className="demo-table placement-demo event-prototype" aria-label="Card Sacrifice">
    <header className="demo-table-heading">
      <span>Free demo</span><h1>Card Sacrifice</h1>
      <p>The altar returns more Gold for rarer cards. An offering is final only after you confirm.</p>
    </header>
    <ProgressiveImg className="event-prototype-plate" src={eventIllustration('card-offering') ?? altar} alt="" />
    <p>Sample run deck: <strong>{deck.length} cards</strong> · <EventRuleText text="Gold gained:"/> <strong>{result ? payout(result) : 0}</strong></p>
    {result
      ? <div className="event-prototype-result" role="status">
        <p><strong>{getCard(result).name}</strong> left the sample deck. <EventRuleText text={'You gained ' + payout(result) + ' Gold.'}/></p>
      </div>
      : <>
        <div className="event-prototype-actions">
          <label htmlFor="offering-card">Card to offer</label>
          <select id="offering-card" value={selected} disabled={placed} onChange={event => {
            const card = deck.find(id => id === event.currentTarget.value);
            if (card) setOffering({ ...offering, selected: card });
          }}>
            {deck.map(id => <option key={id} value={id}>{getCard(id).name} ({payout(id)} Gold)</option>)}
          </select>
        </div>
        <CardPlacementSurface card={selected} placed={placed}
          onPlace={() => setOffering(current => ({ ...current, placed: true }))} />
        <p role="status">{placed
          ? getCard(selected).name + ' rests on the altar. The stone grows warm.'
          : 'Drag the card into the altar or choose Place card.'}</p>
      </>}
    <div className="event-prototype-actions">
      {result ? <button type="button" onClick={() => setOffering(freshOffering())}>Reset sacrifice</button>
        : placed ? <>
          <button type="button" onClick={confirm}>Offer for {payout(selected)} Gold</button>
          <button type="button" onClick={() => setOffering({ ...offering, placed: false })}>Take card back</button>
        </> : <button type="button" onClick={() => setOffering({ ...offering, placed: true })}>Place card</button>}
      <button type="button" onClick={onClose}>Leave altar</button>
    </div>
  </section>;
}
