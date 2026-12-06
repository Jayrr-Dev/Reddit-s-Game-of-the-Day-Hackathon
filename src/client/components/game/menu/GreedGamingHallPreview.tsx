import { EventOptionIcon } from '../EventOptionIcon';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { EventDemoThumb, EventMiniGame } from './EventMiniGame';
import { beginGrumbleVisit, buyGrumbleSpin, GRUMBLE_MACHINES, type GrumbleMachine, type GrumbleVisit } from './grumbleGamble';
import { ProgressiveImg } from '../../ui/ProgressiveImage';
import { Button } from '../../ui/Button';
import { SpeechBubble } from '../../ui/SpeechBubble';
import { TypedSpeechText } from '../../ui/TypedSpeechText';
import fallback from '../../../assets/terrain/event-door-into-gold.webp';
import { eventIllustration } from './eventIllustrations';
import './grumblesGamble.css';

export function GrumblesGamblePreview({ onClose, review }: { onClose: () => void; review?: ReactNode }) {
  const [visit, setVisit] = useState<GrumbleVisit>();
  const wallet = useRef<GrumbleVisit | undefined>(undefined);
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    dialog.current?.showModal();
    heading.current?.focus();
  }, []);

  function choose(machine: GrumbleMachine) {
    if (wallet.current) return;
    wallet.current = beginGrumbleVisit(machine);
    setVisit(wallet.current);
  }

  function purchaseSpin() {
    if (!wallet.current) return false;
    const next = buyGrumbleSpin(wallet.current);
    if (!next) return false;
    wallet.current = next;
    setVisit(next);
    return true;
  }

  function awardCoins(amount: number) {
    if (!wallet.current) return;
    wallet.current = { ...wallet.current, coins: wallet.current.coins + amount };
    setVisit(wallet.current);
  }

  return <dialog ref={dialog} className="dev-event-preview grumble-hall" aria-label="Grumble’s Gamble"
    onCancel={event => { event.preventDefault(); onClose(); }}>
    <div className="dev-event-review-bar">
      <button type="button" className="inline-flex items-center justify-center gap-1 [&>svg]:size-5" onClick={onClose}><EventOptionIcon label="Leave"/>Leave</button>{review}
      {visit && <output className="grumble-balance" aria-live="polite">{visit.coins} preview coins</output>}
    </div>
    <ProgressiveImg className="event-prototype-plate" src={eventIllustration('greeds-gaming-hall') ?? fallback} alt="" />
    {visit ? <EventMiniGame kind={visit.machine.kind} wager={{
      price: visit.nextPrice, affordable: visit.coins >= visit.nextPrice, onSpin: purchaseSpin, onCoins: awardCoins,
    }} /> :
      <section className="demo-table event-prototype fortune-stage" aria-label="Choose one game">
        <header className="demo-table-heading">
          <h1 className="grumble-title" ref={heading} tabIndex={-1}>Grumble’s Gamble</h1>
        </header>
        <SpeechBubble className="grumble-dialogue">
          <TypedSpeechText text="Hear that rattle? That’s my last customer trying to get his luck back." />
        </SpeechBubble>
        <div className="dev-event-group grumble-machines">
          <ul>{GRUMBLE_MACHINES.map(machine => <li key={machine.kind}>
            <button type="button" onClick={() => choose(machine)}>
              <span className="dev-event-thumb"><EventDemoThumb kind={machine.kind} /></span>
              <span className="dev-event-card-copy"><strong>{machine.name}</strong></span>
            </button>
          </li>)}</ul>
        </div>
        <Button variant="menu" onClick={onClose}>Walk away</Button>
      </section>}
  </dialog>;
}
