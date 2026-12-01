import { useState } from 'react';
import type { BossRecoveryOffer } from '../../../shared/game/bossRecovery';
import { getCard, type CardId } from '../../../shared/game/cards';
import { apiClient } from '../../lib/apiClient';
import { Button } from '../ui/Button';
import { CardView } from './CardView';

export function BossRecoveryPicker({ offer, onResolve }: { offer: BossRecoveryOffer; onResolve: (cardId: CardId | null) => void }) {
  const [selected, setSelected] = useState<CardId>();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();
  const claim = async (cardId: CardId | null) => {
    setSaving(true);
    setError(undefined);
    try {
      const result = await apiClient.claimBossRecovery({ runId: offer.runId, cardId });
      onResolve(result.cardId);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not save your selection.');
      setSaving(false);
    }
  };
  return (
    <section className="flex w-full flex-col items-center gap-3" aria-labelledby="boss-recovery-heading">
      <div className="text-center">
        <h2 id="boss-recovery-heading">Bring a card back to Hell</h2>
        <p>Choose one card from this run to keep in your Album.</p>
      </div>
      <div className="flex max-w-full flex-wrap justify-center gap-2">
        {offer.cards.map(cardId =>
          <CardView key={cardId} cardId={cardId} size="offer" selected={selected === cardId}
            onClick={() => setSelected(cardId)} isDisabled={saving} label={'Choose ' + getCard(cardId).name} />)}
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="results-actions">
        <Button variant="menuPrimary" disabled={!selected || saving} onClick={() => selected && void claim(selected)}>Keep selected card</Button>
        <Button variant="menu" disabled={saving} onClick={() => void claim(null)}>Skip</Button>
      </div>
    </section>
  );
}
