import { useEffect, useState, type ReactNode } from 'react';
import { getCard, type CardId } from '../../../shared/game/cards';
import { albumCopyLimit, type CarryCard } from '../../../shared/game/carryCards';
import { HEX_BOX, itemQuantity } from '../../../shared/game/items';
import type { RunAction, SealHexBoxAction } from '../../../shared/game/run';
import { apiClient } from '../../lib/apiClient';
import { Button } from '../ui/Button';
import { ModalDialog } from '../ui/ModalDialog';
import { CardView } from './CardView';
import { HexBoxOpener } from './hexBoxOpener';
import './hexBox.css';

// --- HEX BOX PROVIDER ---
/**
 * Owns the Hex Box seal dialog for a Story run. There is no on-screen button:
 * the player opens it from the Hex Box item in their Backpack, which reads
 * HexBoxOpener (Sam, 2026-12-07: the floating button sat under the admin reset).
 */
export function HexBoxControl({ runId, actions, deck, blocked, found, onSeal, children }: {
  runId: string; actions: RunAction[]; deck: CardId[]; blocked: readonly number[]; found: boolean;
  onSeal: (action: SealHexBoxAction) => void; children: ReactNode;
}) {
  const [count, setCount] = useState(0);
  const [album, setAlbum] = useState<CarryCard[]>([]);
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<number>();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();
  useEffect(() => {
    let active = true;
    const update = apiClient.progress({ runId, actions }).then(result => {
      if (active && result.sealAction) onSeal(result.sealAction);
      return apiClient.profile();
    });
    void update.then(profile => {
      if (!active) return;
      setCount(itemQuantity(profile.items ?? {}, HEX_BOX));
      setAlbum(profile.carryCards ?? []);
    }).catch(() => {});
    return () => { active = false; };
  }, [runId, found, actions, onSeal]);

  const close = () => { if (!saving) { setOpen(false); setSelected(undefined); setError(undefined); } };
  const seal = async () => {
    if (saving || selected === undefined || !deck[selected] || blocked.includes(selected)) return;
    setSaving(true); setError(undefined);
    try {
      const result = await apiClient.openHexBox({ runId, actions, index: selected });
      setCount(result.count);
      setOpen(false);
      onSeal(result.action);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not seal the card.');
      setSaving(false);
    }
  };

  return <HexBoxOpener.Provider value={count ? () => setOpen(true) : undefined}>
    {children}
    {open && <ModalDialog title="Hex Box" header={<p>Seal one card. It leaves your deck now and reaches your Hell Coffin when this run ends.</p>}
      onDismiss={close} isWide actions={<>
        <Button variant="menu" onClick={close} disabled={saving}>Cancel</Button>
        <Button variant="menuPrimary" onClick={() => void seal()} disabled={selected === undefined || saving}>Seal selected card</Button>
      </>}>
      <div className="hex-box-deck">
        {deck.map((cardId, index) => {
          const full = album.filter(card => card.cardId === cardId).length >= albumCopyLimit(cardId);
          const gift = blocked.includes(index);
          return <CardView key={index} cardId={cardId} size="offer" selected={selected === index}
            onClick={() => setSelected(index)} isDisabled={saving || full || gift} disabledReason={gift ? 'Gift from Hell: this run only' : full ? 'Hell Coffin already has two copies' : undefined}
            label={(full ? 'Hell Coffin is full for ' : 'Seal ') + getCard(cardId).name + ', deck card ' + (index + 1)} />;
        })}
      </div>
      {error && <p role="alert">{error}</p>}
    </ModalDialog>}
  </HexBoxOpener.Provider>;
}
