import { playAcquisitionSound } from '../../lib/acquisitionAudio';
import { useId, useRef, useState } from 'react';
import type { BossRecoveryOffer } from '../../../shared/game/bossRecovery';
import { getCard, type CardId } from '../../../shared/game/cards';
import { apiClient } from '../../lib/apiClient';
import { Button } from '../ui/Button';
import { ProgressiveImg } from '../ui/ProgressiveImage';
import { CardView } from './CardView';
import { CardZoom } from './CardZoom';
import hellFallArt from '../../assets/terrain/event-plates/fall-back-to-hell.webp';
import './hellReturn.css';

/** The same death scene is used in Story and the non-persistent Event Library demo. */
export function FallToHellScene({ cards, onClaim }: {
  cards: readonly CardId[];
  onClaim: (cardId: CardId | null) => Promise<void>;
}) {
  const headingId = useId();
  const pending = useRef(false);
  const [selected, setSelected] = useState<CardId>();
  const [inspect, setInspect] = useState<CardId>();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();
  async function claim(cardId: CardId | null) {
    if (pending.current) return;
    pending.current = true;
    setSaving(true);
    setError(undefined);
    try { await onClaim(cardId); }
    catch {
      setError('Could not save your choice. Try again.');
      pending.current = false;
      setSaving(false);
    }
  }
  return <section className="hell-return" aria-labelledby={headingId}>
    <ProgressiveImg src={hellFallArt} alt="" className="hell-return-art" />
    <div className="hell-return-content">
      <header>
        <h1 id={headingId}>Fall Back to Hell</h1>
        <p>{cards.length ? 'One card can follow you into the abyss. It can only be brought into a ranked Daily Run.' : 'Nothing remains to carry through the fire.'}</p>
      </header>
      {cards.length > 0 && <div className="hell-return-cards" aria-label="Cards you can save">
        {cards.map(cardId => <CardView key={cardId} cardId={cardId} size="offer" selected={selected === cardId}
          onClick={() => selected === cardId ? setInspect(cardId) : setSelected(cardId)} isDisabled={saving}
          label={'Choose ' + getCard(cardId).name} />)}
      </div>}
      {error && <p role="alert">{error}</p>}
      <div className="hell-return-actions">
        {cards.length > 0 && <Button variant="menuPrimary" disabled={!selected || saving}
          onClick={() => selected && void claim(selected)}>Keep selected card</Button>}
        <Button variant="menu" disabled={saving} onClick={() => void claim(null)}>{cards.length ? 'Skip' : 'Continue'}</Button>
      </div>
    </div>
    {inspect && <CardZoom id={inspect} onClose={() => setInspect(undefined)} />}
  </section>;
}

export function BossRecoveryPicker({ offer, onResolve }: { offer: BossRecoveryOffer; onResolve: (cardId: CardId | null) => void }) {
  return <FallToHellScene cards={offer.cards} onClaim={async cardId => {
    const result = await apiClient.claimBossRecovery({ runId: offer.runId, cardId });
    if (result.cardId) playAcquisitionSound(getCard(result.cardId).rarity);
    onResolve(result.cardId);
  }} />;
}
