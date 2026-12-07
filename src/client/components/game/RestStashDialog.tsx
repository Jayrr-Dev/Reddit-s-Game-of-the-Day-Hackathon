import { useId, useLayoutEffect, useRef, useState, type DragEvent } from 'react';
import { getCard, type CardId } from '../../../shared/game/cards';
import type { Imbue } from '../../../shared/game/types';
import { Button } from '../ui/Button';
import { Tooltip } from '../ui/Tooltip';
import { ProgressiveImg } from '../ui/ProgressiveImage';
import bagArt from '../../assets/artifacts/world-upgrade-wayfarer-pack.webp';
import stoneArt from '../../assets/artifacts/world-upgrade-vault-of-embers.webp';
import { CardView } from './CardView';
import { playSound } from '../../lib/gameAudio';
import { EventOptionIcon } from './EventOptionIcon';
import './restStashDialog.css';

type RestStashDialogProps = {
  deck: readonly CardId[];
  imbues?: Readonly<Partial<Record<number, readonly Imbue[]>>>;
  capacity: number;
  endsVisit?: boolean;
  leaveSite?: 'inn' | 'campfire';
  onCancel: () => void;
  onConfirm: (indices: number[]) => void;
};

const DRAG_KIND = 'application/x-villain-stash-card';
const selectedCards = (slots: readonly (number | null)[]) => slots.filter(index => index !== null);

/** Organize exact deck copies before committing the rest-site action. */
export function RestStashDialog({ deck, imbues, capacity, endsVisit = false, leaveSite = 'campfire', onCancel, onConfirm }: RestStashDialogProps) {
  const title = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const dragging = useRef<number | null>(null);
  const [slots, setSlots] = useState<(number | null)[]>(() => Array.from({ length: capacity }, () => null));
  const selected = selectedCards(slots);
  useLayoutEffect(() => { if (dialog.current && !dialog.current.open) dialog.current.showModal(); }, []);

  function move(index: number, target: 'bag' | 'stash', targetSlot?: number) {
    if (!deck[index]) return;
    const current = slots;
    const from = current.indexOf(index);
    let next: (number | null)[];
    if (target === 'bag') {
      if (from < 0) return;
      next = current.map(copy => copy === index ? null : copy);
    } else {
      const to = targetSlot ?? current.indexOf(null);
      if (to < 0 || to >= current.length || to === from || (targetSlot === undefined && from >= 0)) return;
      next = [...current];
      next[to] = index;
      if (from >= 0) next[from] = current[to] ?? null;
    }
    setSlots(next);
    playSound('discard', 1.13, .68);
  }

  function startDrag(event: DragEvent, index: number) {
    dragging.current = index;
    event.dataTransfer.setData(DRAG_KIND, String(index));
    event.dataTransfer.effectAllowed = 'move';
    playSound('cardClick', 1.06, .68);
  }

  function allowDrop(event: DragEvent) {
    if (dragging.current === null) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }

  function drop(event: DragEvent, target: 'bag' | 'stash', targetSlot?: number) {
    if (dragging.current === null) return;
    event.preventDefault();
    event.stopPropagation();
    move(dragging.current, target, targetSlot);
    dragging.current = null;
  }

  function cardTile(index: number, from: 'bag' | 'stash') {
    const id = deck[index]!;
    const name = getCard(id).name;
    const upgrades = imbues?.[index];
    const label = (from === 'bag' ? 'Stash ' : 'Return to bag: ') + name + ', copy ' + (index + 1) + (upgrades?.length ? ', ' + upgrades.length + ' Imbues' : '');
    return <button type="button" className="stash-card" aria-label={label} title={name}
      data-own-sound draggable onDragStart={event => startDrag(event, index)} onDragEnd={() => { dragging.current = null; }}
      onClick={() => move(index, from === 'bag' ? 'stash' : 'bag')}>
      <span className="stash-card-face" aria-hidden="true" inert>
        <CardView cardId={id} size="offer" isPreview {...(upgrades && { imbues: [...upgrades] })}/>
      </span>
    </button>;
  }

  return <dialog ref={dialog} className="stash-dialog" aria-labelledby={title}
    onCancel={event => { event.preventDefault(); event.stopPropagation(); onCancel(); }}>
    <header className="stash-dialog-header">
      <h2 id={title}>Manage stash</h2>
      <button className="stash-close" type="button" aria-label="Close stash" title="Close stash" autoFocus onClick={onCancel}>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m5 5 14 14m0-14L5 19"/></svg>
      </button>
    </header>
    <div className="stash-spread">
      <section className="stash-side stash-side--bag" aria-label="Bag" onDragOver={allowDrop} onDrop={event => drop(event, 'bag')}>
        <header className="stash-side-heading"><ProgressiveImg src={bagArt} alt=""/><h3>Bag</h3><output>{deck.length - selected.length}</output></header>
        <ul className="stash-bag-cards" aria-label="Bag cards">
          {deck.map((_, index) => !selected.includes(index) && <li key={index}>{cardTile(index, 'bag')}</li>)}
        </ul>
      </section>
      <section className="stash-side stash-side--stone" aria-label="Ancient stone stash" onDragOver={allowDrop} onDrop={event => drop(event, 'stash')}>
        <header className="stash-side-heading">
          <ProgressiveImg src={stoneArt} alt=""/><h3>Stash</h3>
          <Tooltip opensOn="click" content={{ title: 'Stash', description: 'Cards stay out of your deck until the next rest site.\nUpgradeable through questlines.' +
            (endsVisit ? '\nFinishing ends this ' + leaveSite + ' visit.' : '') }}>
            <button className="stash-info" type="button" aria-label="How stashing works">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                <circle cx="12" cy="12" r="9"/><path d="M12 10.5v5.75" strokeLinecap="round"/><circle cx="12" cy="7.6" r=".7" fill="currentColor" stroke="none"/>
              </svg>
            </button>
          </Tooltip>
          <output aria-label="Stash capacity" aria-live="polite">{selected.length}/{capacity}</output>
        </header>
        <ol className="stash-stone-slots" aria-label="Stash slots">
          {slots.map((index, slot) => <li key={slot} className="stash-stone-slot" data-empty={index === null || undefined}
            onDrop={event => drop(event, 'stash', slot)}>
            {index === null ? <span role="img" aria-label={'Empty stash slot ' + (slot + 1)}>+</span> : cardTile(index, 'stash')}
          </li>)}
        </ol>
      </section>
    </div>
    <footer className="stash-dialog-actions">
      <Button variant="ghost" onClick={onCancel}>Cancel</Button>
      <Button variant="primary" className="gap-1.5" data-own-sound disabled={!selected.length} onClick={() => {
        playSound('equip', .8, .75);
        onConfirm(selected);
      }}>{endsVisit && <span className="inline-flex [&>svg]:size-5" aria-hidden="true"><EventOptionIcon label="Leave"/></span>}
        {endsVisit ? 'Finish' : 'Confirm stash'}
      </Button>
    </footer>
  </dialog>;
}
