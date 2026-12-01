import { useState } from 'react';
import gildedVault from '../../assets/npcs/greed-gilded-vault.webp';
import { getCard } from '../../../shared/game/cards';
import { greedCanTake, type RunAction, type RunState } from '../../../shared/game/run';
import { EncounterChoice, EncounterImage, EncounterScene } from './EncounterScene';
export function GreedBargain({ run, onAction }: { run: RunState; onAction: (action: RunAction) => void }) {
  const [cardIndex, setCardIndex] = useState<number>();
  const choices = run.deck.flatMap((card, index) => greedCanTake(run, index) ? [{ card, index }] : []);
  return <EncounterScene title="The Gilded Vault" kicker="Greed's bargain"
    art={<EncounterImage src={gildedVault} alt="Greed looks down from his counter in the Gilded Vault" />}
    description={<p>“Keep it, and it dies with you. Leave it with me, and I'll have it waiting in Hell. Tell me which loss you fear more.”</p>}>
    <div>
      <label htmlFor="greed-card" className="block text-xs text-ink">Give up a card now. Recover it only if you die.</label>
      <select id="greed-card" className="my-2 w-full rounded border border-accent/40 bg-surface p-2 text-sm text-ink" value={cardIndex ?? ''} onChange={e => setCardIndex(e.target.value === '' ? undefined : Number(e.target.value))}>
        <option value="">Choose a card</option>
        {choices.map(({ card, index }) => <option key={index} value={index}>{getCard(card).name}{run.deckImbues?.[index]?.length ? ' (Imbued)' : ''}</option>)}
      </select>
    </div>
    <EncounterChoice label="Surrender card" detail="Recover it in Hell if this run ends in death." disabled={cardIndex === undefined}
      onClick={() => cardIndex !== undefined && onAction({ type: 'greedChoice', cardIndex })} />
    <EncounterChoice label="Walk away" onClick={() => onAction({ type: 'greedChoice', cardIndex: null })} />
  </EncounterScene>;
}
