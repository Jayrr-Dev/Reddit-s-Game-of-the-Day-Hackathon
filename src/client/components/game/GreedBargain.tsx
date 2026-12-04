import { useState } from 'react';
import gildedVault from '../../assets/npcs/greed-gilded-vault.webp';
import { getCard } from '../../../shared/game/cards';
import { greedCanTake, type RunAction, type RunState } from '../../../shared/game/run';
import { useSinTheme } from '../../lib/mapAudio';
import { EncounterChoice, EncounterDialogue, EncounterImage, EncounterScene } from './EncounterScene';
export function GreedBargain({ run, onAction }: { run: RunState; onAction: (action: RunAction) => void }) {
  useSinTheme('greed', true);
  const [cardIndex, setCardIndex] = useState<number>();
  const choices = run.deck.flatMap((card, index) => greedCanTake(run, index) ? [{ card, index }] : []);
  return <EncounterScene title="The Gilded Vault" kicker="Greed's bargain"
    art={<EncounterImage src={gildedVault} alt="Greed looks down from his counter in the Gilded Vault" />}
    description={<EncounterDialogue text="Keep it, and it dies with you. Leave it with me, and I'll have it waiting in Hell. Tell me which loss you fear more." />}>
    <div>
      <select id="greed-card" aria-label="Choose a card to surrender" className="my-2 w-full rounded border border-accent/40 bg-surface p-2 text-sm text-ink" value={cardIndex ?? ''} onChange={e => setCardIndex(e.target.value === '' ? undefined : Number(e.target.value))}>
        <option value="">Choose a card</option>
        {choices.map(({ card, index }) => <option key={index} value={index}>{getCard(card).name}{run.deckImbues?.[index]?.length ? ' (Imbued)' : ''}</option>)}
      </select>
    </div>
    <EncounterChoice label="Surrender card" detail="Place it in his open palm." disabled={cardIndex === undefined}
      onClick={() => cardIndex !== undefined && onAction({ type: 'greedChoice', cardIndex })} />
    <EncounterChoice label="Walk away" detail="Keep your hand close." onClick={() => onAction({ type: 'greedChoice', cardIndex: null })} />
  </EncounterScene>;
}
