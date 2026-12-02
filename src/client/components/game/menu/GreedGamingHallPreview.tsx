import { useLayoutEffect, useRef, useState } from 'react';
import { EventDemoThumb, EventMiniGame, type EventDemo } from './EventMiniGame';

import { ProgressiveImg } from '../../ui/ProgressiveImage';
import fallback from '../../../assets/terrain/event-door-into-gold.webp';
import { eventIllustration } from './eventIllustrations';

type HallGame = Extract<EventDemo, 'wheel' | 'reels' | 'card-reels' | 'card-grid'>;

const MACHINES = [
  { kind: 'wheel', name: 'Wheel of Fortune' },
  { kind: 'reels', name: 'Three-Reel Slot Machine' },
  { kind: 'card-reels', name: 'Card Slot Machine' },
  { kind: 'card-grid', name: '3×3 Card Slot Machine' },
] as const satisfies readonly { kind: HallGame; name: string }[];

/** Isolated one-ticket visit. The free demos still allow repeat plays. */
export function GreedGamingHallPreview({ onClose }: { onClose: () => void }) {
  const [game, setGame] = useState<HallGame>();
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    const modal = dialog.current;
    if (modal && !modal.open) modal.showModal();
  }, []);
  useLayoutEffect(() => {
    if (!game) heading.current?.focus();
  }, [game]);

  return <dialog ref={dialog} className="dev-event-preview" aria-label="Greed’s Gaming Hall event preview"
    onCancel={event => { event.preventDefault(); onClose(); }}>
    <div className="dev-event-review-bar">
      <button type="button" onClick={onClose}>Back to events</button>
      <span>{game ? 'Demo ticket: 0 remaining' : 'Dev preview · No saved changes'}</span>
      {game && <button type="button" onClick={() => setGame(undefined)}>Reset visit</button>}
    </div>
    {game ? <EventMiniGame kind={game} singlePlay /> :
      <section className="demo-table event-prototype" aria-label="Choose a machine">
        <header className="demo-table-heading">
          <span>Global event · Playable prototype</span>
          <h1 ref={heading} tabIndex={-1}>Greed’s Gaming Hall</h1>
          <p>A brass wheel ticks beside three restless cabinets. A single ticket waits on the counter.</p>
          <p>Choose one machine for one spin, or leave. Prizes stay in this preview.</p>
        </header>
        <ProgressiveImg className="event-prototype-plate" src={eventIllustration('greeds-gaming-hall') ?? fallback} alt="" />
        <div className="dev-event-group" style={{ width: 'min(100%, 40rem)' }}>
          <ul>{MACHINES.map(machine => <li key={machine.kind}>
            <button type="button" onClick={() => setGame(machine.kind)}>
              <span className="dev-event-thumb"><EventDemoThumb kind={machine.kind} /></span>
              <span className="dev-event-card-copy"><strong>{machine.name}</strong><small>Spend 1 demo ticket</small></span>
            </button>
          </li>)}</ul>
        </div>
        <div className="event-prototype-actions"><button type="button" onClick={onClose}>Leave</button></div>
      </section>}
  </dialog>;
}
