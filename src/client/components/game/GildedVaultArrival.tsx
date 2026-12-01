import { useId, useLayoutEffect, useRef, useState } from 'react';
import vault from '../../assets/terrain/boss/secret/gilded-vault.webp';
import { Button } from '../ui/Button';
import { ProgressiveImg } from '../ui/ProgressiveImage';

type VaultArrivalProps = { onEnter: () => void; onLeave: () => void };

/** Let players read the room before committing to Greed’s secret encounter. */
export function GildedVaultArrival({ onEnter, onLeave }: VaultArrivalProps) {
  const [ready, setReady] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const titleId = useId();
  useLayoutEffect(() => { title.current?.focus({ preventScroll: true }); }, [ready]);

  return <section className="relative isolate flex min-h-0 flex-1 flex-col justify-end overflow-hidden bg-surface-sunken p-3 sm:p-5" aria-labelledby={titleId}>
    <ProgressiveImg src={vault} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover" />
    <div className="w-full max-w-lg self-center rounded border border-accent/50 bg-surface-sunken/95 p-3 text-ink">
      <small className="text-ink-muted">Narrator</small>
      <h2 id={titleId} ref={title} tabIndex={-1} className="font-display text-xl text-accent">{ready ? 'Go inside?' : 'The Gilded Vault'}</h2>
      <p className="my-2 text-sm leading-snug">{ready
        ? 'The door is ajar. No one has invited you in.'
        : 'You step into a narrow antechamber. Beyond a half-open door, torchlight glints off heaps of gold. You hear someone counting.'}</p>
      {ready ? <div className="grid grid-cols-2 gap-2">
        <Button variant="menu" onClick={onLeave}>Walk away</Button>
        <Button variant="menuPrimary" onClick={onEnter}>Go inside</Button>
      </div> : <Button variant="menuPrimary" onClick={() => setReady(true)}>Next</Button>}
    </div>
  </section>;
}
