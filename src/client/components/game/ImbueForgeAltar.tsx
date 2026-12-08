import { useRef, useState, type ReactNode } from 'react';
import { getCard, type CardId } from '../../../shared/game/cards';
import type { RunState } from '../../../shared/game/run';
import { playHammerBurst, playSound } from '../../lib/gameAudio';
import { usePagedGrid } from '../../hooks/usePagedGrid';
import { Button } from '../ui/Button';
import { PageNav } from '../ui/PageNav';
import { CardAltar, CardAltarButton } from './CardAltar';
import { CardView } from './CardView';
import { EventOptionIcon } from './EventOptionIcon';
import { GoldAmount } from './GoldAmount';
import './restStashDialog.css';
import './blacksmithEvent.css';

// --- TYPES ---
type Props = {
  run: RunState; title: string; art: ReactNode; price: number; gold: number;
  /** Copies a random Imbue can land on right now. */
  targets: readonly number[];
  /** Set once the Imbue is in: which copy took it and what came out. */
  forged?: { index: number; card: CardId } | undefined;
  runHeader?: boolean | undefined;
  onImbue: (index: number) => void;
  exitLabel: string; onExit: () => void;
};

// --- SCREEN ---
/**
 * The Chaos Smith's altar: pick or drag a card onto it, then pay for a random Imbue.
 * A drop only stages the exact copy; pressing the button commits Gold.
 */
export function ImbueForgeAltar({ run, title, art, price, gold, targets: liveTargets, forged, runHeader, onImbue, exitLabel, onExit }: Props) {
  const [selected, setSelected] = useState<number>();
  const [over, setOver] = useState(false);
  const [lastTargets, setLastTargets] = useState<readonly number[]>();
  const drag = useRef<number | undefined>(undefined);
  const result = forged !== undefined;
  const targets = result ? lastTargets ?? [] : liveTargets;
  const index = result ? forged.index : selected;
  const card = index === undefined ? undefined : run.deck[index];
  const { gridRef, pageItems, page, pageCount, setPage } = usePagedGrid(targets);
  const valid = !result && selected !== undefined && targets.includes(selected) && gold >= price;

  // HANDLERS
  function stage(copy: number) {
    if (targets.includes(copy) && copy !== selected) {
      setSelected(copy);
      playSound('discard', 1.13, .65);
    }
  }

  return <section className="blacksmith-forge-screen" aria-label={title}>
    <div className="blacksmith-forge-art">{art}</div>
    <header className="blacksmith-forge-header"><h1>{title}</h1>{!runHeader && <GoldAmount amount={gold}/>}</header>
    <div className="blacksmith-forge-layout" data-forged={result || undefined}>
      <section inert={result || undefined} aria-hidden={result || undefined} className="stash-side stash-side--bag blacksmith-card-picker" aria-label="Compatible cards">
        <header className="stash-side-heading"><h3>Choose a card</h3><output>{targets.length}</output></header>
        <ul ref={gridRef} className="stash-bag-cards" aria-label="Compatible cards">
          {pageItems.map(copy => <li key={copy}><button type="button" className="stash-card blacksmith-forge-card"
            aria-pressed={copy === selected} aria-label={'Select ' + getCard(run.deck[copy]!).name + ', copy ' + (copy + 1)}
            data-own-sound draggable onDragStart={event => {
              drag.current = copy;
              event.dataTransfer.effectAllowed = 'move';
              event.dataTransfer.setData('application/x-villain-forge-card', String(copy));
              playSound('cardClick', 1.06, .65);
            }} onDragEnd={() => { drag.current = undefined; setOver(false); }} onClick={() => stage(copy)}>
            <span className="stash-card-face" inert aria-hidden="true">
              <CardView cardId={run.deck[copy]!} size="offer" isPreview imbues={run.deckImbues?.[copy] ?? []}/>
            </span>
          </button></li>)}
        </ul>
        <PageNav className="blacksmith-picker-pages" label="Card pages" page={page} pageCount={pageCount} onPage={setPage}/>
      </section>
      <div className="blacksmith-forge-target">
        <CardAltar charged={over || result} imbued={result} animateEntry={false}
          aria-label={result ? 'Imbued card on the altar' : 'Forge drop zone'}
          card={card && <CardView cardId={card} isPreview size="offer" imbues={index === undefined ? [] : run.deckImbues?.[index] ?? []}/>}
          onDragOver={event => { if (drag.current !== undefined) { event.preventDefault(); event.dataTransfer.dropEffect = 'move'; setOver(true); } }}
          onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(false); }}
          onDrop={event => {
            event.preventDefault();
            if (drag.current !== undefined) stage(drag.current);
            drag.current = undefined;
            setOver(false);
          }}/>
        <div className="blacksmith-forge-control">
          {forged ? <p className="blacksmith-forge-result" role="status">{getCard(forged.card).name} applied</p>
          : <CardAltarButton className="blacksmith-random-imbue" data-own-sound disabled={!valid} onClick={() => {
              if (!valid || selected === undefined) return;
              playHammerBurst(.72);
              playSound('imbue', 1.08, .42);
              setLastTargets(targets);
              onImbue(selected);
            }}><span>Random Imbue</span><GoldAmount amount={price}/></CardAltarButton>}
        </div>
      </div>
    </div>
    <Button variant="menu" className="blacksmith-close" onClick={onExit}>
      <EventOptionIcon label={exitLabel}/> {exitLabel}
    </Button>
  </section>;
}
