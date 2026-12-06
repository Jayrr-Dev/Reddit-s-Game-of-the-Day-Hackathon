import { useRef, useState, type MutableRefObject } from 'react';
import gildedVault from '../../assets/npcs/greed-gilded-vault.webp';
import { getCard } from '../../../shared/game/cards';
import { greedOfferIndices, greedToll, sinCurioGold, type RunAction, type RunState } from '../../../shared/game/run';
import { playSound } from '../../lib/gameAudio';
import { useSinTheme } from '../../lib/mapAudio';
import { Button } from '../ui/Button';
import { CardAltar, CardAltarButton } from './CardAltar';
import { CardView } from './CardView';
import { EncounterDialogue, EncounterImage } from './EncounterScene';
import { EventOptionIcon } from './EventOptionIcon';
import { GoldAmount } from './GoldAmount';
import './restStashDialog.css';
import './greedBargain.css';

// --- CONSTANTS ---
const DRAG_TYPE = 'application/x-villain-greed-card';
const GREED_LINE = "Keep it, and it dies with you. Leave it with me, and I'll have it waiting in Hell for a price. Tell me which loss you fear more.";

type Props = { run: RunState; onAction: (action: RunAction) => void };
type PickerProps = { run: RunState; offer: readonly number[]; selected: number | undefined;
  onPick: (copy: number) => void; dragRef: MutableRefObject<number | undefined>; onDragDone: () => void };

// --- CARD PICKER ---
/** Greed's six offered copies, each clickable or draggable onto his altar. */
function GreedCardPicker({ run, offer, selected, onPick, dragRef, onDragDone }: PickerProps) {
  return <section className="stash-side stash-side--bag greed-card-picker" aria-label="Cards Greed will take">
    <header className="stash-side-heading"><h3>Choose a card</h3><output>{offer.length}</output></header>
    <ul className="stash-bag-cards">
      {offer.map(copy => <li key={copy}><button type="button" className="stash-card greed-offer-card"
        aria-pressed={copy === selected} aria-label={'Select ' + getCard(run.deck[copy]!).name + ', copy ' + (copy + 1)}
        data-own-sound draggable onDragStart={event => {
          dragRef.current = copy;
          event.dataTransfer.effectAllowed = 'move';
          event.dataTransfer.setData(DRAG_TYPE, String(copy));
          playSound('cardClick', 1.06, .65);
        }} onDragEnd={onDragDone} onClick={() => onPick(copy)}>
        <span className="stash-card-face" inert aria-hidden="true">
          <CardView cardId={run.deck[copy]!} size="offer" isPreview imbues={run.deckImbues?.[copy] ?? []}/>
        </span>
      </button></li>)}
    </ul>
  </section>;
}

// --- SCREEN ---
/** Greed's bargain: stage one of six random copies on the altar, then surrender it or walk away. */
export function GreedBargain({ run, onAction }: Props) {
  useSinTheme('greed', true);
  const [selected, setSelected] = useState<number>();
  const [over, setOver] = useState(false);
  const drag = useRef<number | undefined>(undefined);
  const offer = greedOfferIndices(run);
  const staged = selected !== undefined && offer.includes(selected) ? selected : undefined;
  const toll = greedToll(run);
  const canPay = sinCurioGold(run) >= toll;

  // HANDLERS
  const pick = (copy: number) => {
    if (copy === staged) return;
    setSelected(copy);
    playSound('discard', 1.13, .65);
  };
  const endDrag = () => { drag.current = undefined; setOver(false); };

  return <section className="greed-bargain-screen" aria-labelledby="greed-bargain-title">
    <div className="greed-bargain-art"><EncounterImage src={gildedVault} alt="Greed looks down from his counter in the Gilded Vault"/></div>
    <div className="greed-bargain-panel">
      <header className="greed-bargain-header">
        <small>Greed's bargain</small>
        <h1 id="greed-bargain-title">The Gilded Vault</h1>
        <EncounterDialogue text={GREED_LINE}/>
      </header>
      <div className="greed-bargain-layout">
        <GreedCardPicker run={run} offer={offer} selected={staged} onPick={pick} dragRef={drag} onDragDone={endDrag}/>
        <div className="greed-bargain-target">
          <CardAltar charged={over} animateEntry={false} aria-label="Greed's open palm"
            card={staged !== undefined && <CardView cardId={run.deck[staged]!} isPreview size="offer" imbues={run.deckImbues?.[staged] ?? []}/>}
            onDragOver={event => { if (drag.current !== undefined) { event.preventDefault(); event.dataTransfer.dropEffect = 'move'; setOver(true); } }}
            onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(false); }}
            onDrop={event => { event.preventDefault(); if (drag.current !== undefined) pick(drag.current); endDrag(); }}/>
          <CardAltarButton data-own-sound disabled={staged === undefined || !canPay} onClick={() => {
            if (staged === undefined || !canPay) return;
            playSound('equip', .79, .55);
            onAction({ type: 'greedChoice', cardIndex: staged });
          }}><span>Bring to Hell</span>{toll > 0 && <GoldAmount amount={toll}/>}</CardAltarButton>
        </div>
      </div>
      <Button variant="menu" className="greed-bargain-leave" onClick={() => onAction({ type: 'greedChoice', cardIndex: null })}>
        <EventOptionIcon label="Walk away"/> Walk away
      </Button>
    </div>
  </section>;
}
