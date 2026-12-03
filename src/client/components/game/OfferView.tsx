// ===================================================================
// OFFER VIEW
// Pick one of the offered cards after a won fight or at the dark altar.
// ===================================================================

import { getItem, REALM_APPLE, SHOP_APPLE, type ItemId } from '../../../shared/game/items';
import { WorldItemArt } from './WorldItemArt';
import './spoilsOffer.css';
import type { CardId } from '../../../shared/game/cards';
import { playSound } from '../../lib/gameAudio';
import { useState } from 'react';
import type { RunAction } from '../../../shared/game/run';
import { GoldCoins } from './profileParts';
import { Button } from '../ui/Button';
import { CardView } from './CardView';
import { BossDropNotice } from './JewelryInfo';
import { RingUnlockNotice } from './RingUnlockNotice';

export type OfferViewProps = {
  title: string;
  rerolls?: number;
  subtitle: string;
  offers: CardId[];
  goldReward?: number | undefined;
  xpReward?: number | undefined;
  unlockedRingSlot?: number | undefined;
  bossLoot?: string | undefined;
  foundItem?: ItemId | undefined;
  questReward?: CardId | undefined;
  onAction: (action: RunAction) => void;
};

function FoundWorldItem({ id }: { id: ItemId }) {
  const item = getItem(id);
  const copy = id === SHOP_APPLE ? 'Give to Metatron to refresh all five shop offers.'
    : id === REALM_APPLE ? 'Give to Metatron to reveal at least one Legendary offer.'
    : item.description;
  return <aside className="spoils-world-item" aria-label="Items found">
    <h3>Items Found</h3>
    <div className="spoils-item-art"><WorldItemArt item={item} className="spoils-item-image" /></div>
    <strong>{item.name}</strong>
    <p>{copy}</p>
  </aside>;
}

/** Shows the offers and a skip button. */
export const OfferView = ({
  title,
  rerolls,
  subtitle,
  offers,
  goldReward,
  xpReward,
  unlockedRingSlot,
  bossLoot,
  foundItem,
  questReward,
  onAction,
}: OfferViewProps) => {
  const [selected, setSelected] = useState<number | null>(null);
  return (
  <div className={`${rerolls === undefined ? 'run-panel' : 'spoils-offer'} flex flex-col items-center gap-4`}>
    <header className="offer-heading text-center">
      <h2 className="font-display text-xl font-bold">{title}</h2>
      <p className="text-sm text-ink-muted" aria-live="polite">{selected === null ? subtitle : 'Select the highlighted card again to add it.'}</p>
    </header>
    {questReward && <figure className="flex flex-col items-center gap-2">
      <CardView cardId={questReward} isPreview />
      <figcaption>Added to your deck</figcaption>
    </figure>}
    <BossDropNotice id={bossLoot} />
    {(goldReward !== undefined || xpReward !== undefined) && <div className="flex flex-wrap justify-center gap-x-3 gap-y-1 text-accent font-display font-bold">
      {goldReward !== undefined && <span className="flex items-center gap-1.5" aria-label={goldReward + ' Gold earned'}><GoldCoins />+{goldReward} Gold</span>}
      {xpReward !== undefined && <span>+{xpReward} XP</span>}
    </div>}
    {unlockedRingSlot !== undefined && <RingUnlockNotice slots={[unlockedRingSlot]} />}
    <div className={rerolls === undefined ? 'flex flex-wrap justify-center gap-3' : 'spoils-content'}>
      {foundItem && <FoundWorldItem id={foundItem} />}
      <div className={rerolls === undefined ? 'contents' : 'spoils-cards'}>
      {offers.map((cardId, offerIndex) => (
        <CardView
          key={`${cardId}-${offerIndex}`}
          cardId={cardId}
          selected={selected === offerIndex}
          onClick={() => { if (selected === offerIndex) { playSound('reward', 1.15, .68); onAction({ type: 'pickCard', offerIndex }); } else setSelected(offerIndex); }}
        />
      ))}
      </div>
    </div>
    <div className="offer-actions flex items-center justify-center gap-2">
    {rerolls !== undefined && <Button variant="menu" className="whitespace-nowrap" disabled={!rerolls}
      onClick={() => { playSound('shuffle'); setSelected(null); onAction({ type: 'rerollReward' }); }}>Reroll ({rerolls})</Button>}
    <Button
      variant="menu" className="max-w-40"
      onClick={() => onAction({ type: 'pickCard', offerIndex: null })}
    >
      Skip
    </Button>
    </div>
  </div>
  );
};
