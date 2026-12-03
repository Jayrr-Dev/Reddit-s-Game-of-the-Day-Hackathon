import { useRef, useState } from 'react';
import { BLACKSMITH_BOX_PRICE } from '../../../shared/game/sinCurios';
import { BLACKSMITH_GREETING } from '../../../shared/game/sinShopDialogue';
import { blacksmithForgeTargets, canBuySinCurio, sinCurioGold, type RunAction, type RunState } from '../../../shared/game/run';
import { getCard } from '../../../shared/game/cards';
import forge from '../../assets/terrain/blacksmith-interior.webp';
import smithArt from '../../assets/heroes/regions/runesmith.webp';
import { ProgressiveImg } from '../ui/ProgressiveImage';
import { Button } from '../ui/Button';
import { CardView } from './CardView';
import { EncounterChoice, EncounterImage, EncounterScene } from './EncounterScene';
import { EventRuleText } from './EventRuleText';
import { SinShop } from './SinShop';
import './blacksmithEvent.css';

type Props = { run: RunState; onAction: (action: RunAction) => void };
type Smith = NonNullable<Extract<RunState['phase'], { kind: 'sin-curio' }>['blacksmith']>;

function forgePaint(withSmith = false) {
  return <><EncounterImage src={forge}/>
    {withSmith && <ProgressiveImg src={smithArt} className="blacksmith-portrait" alt="The Blacksmith"/>}</>;
}

/** Pick a deck copy or drop it on the forge; only the reducer rolls and charges for the Imbue. */
function BlacksmithForge({ run, onAction, smith }: Props & { smith: Smith }) {
  const [selected, setSelected] = useState<number>();
  const drag = useRef<number | undefined>(undefined);
  const targets = smith.fulfilled ? [] : blacksmithForgeTargets(run);
  const gold = sinCurioGold(run);
  const apply = (index: number | undefined) => {
    if (index !== undefined && targets.includes(index) && gold >= BLACKSMITH_BOX_PRICE) {
      onAction({ type: 'blacksmithForge', index });
      setSelected(index);
    }
  };
  const result = smith.applied && smith.forged;
  return <section className="blacksmith-forge-screen" aria-label="Imbue Forge">
    <div className="blacksmith-forge-art">{forgePaint()}</div>
    <header className="blacksmith-forge-header"><h1>Imbue Forge</h1><EventRuleText text={gold + ' Gold'}/></header>
    {result && smith.applied && smith.forged ?
      <div className="blacksmith-forge-result" role="status">
        <CardView cardId={smith.forged} isPreview size="offer"/>
        <p><EventRuleText text={getCard(smith.forged).name + ' applied to ' + getCard(smith.applied).name + '.'}/></p>
      </div>
      : <div className="blacksmith-forge-layout">
        <ul aria-label="Compatible cards" className="blacksmith-forge-cards">
          {targets.map(index => <li key={index}><button type="button" className="blacksmith-forge-card"
            aria-pressed={index === selected} aria-label={'Select ' + getCard(run.deck[index]!).name + ', copy ' + (index + 1)}
            draggable onDragStart={event => {
              drag.current = index;
              event.dataTransfer.effectAllowed = 'move';
              event.dataTransfer.setData('application/x-villain-forge-card', String(index));
            }}
            onDragEnd={() => { drag.current = undefined; }} onClick={() => setSelected(index)}>
            <span inert aria-hidden="true"><CardView cardId={run.deck[index]!} size="offer" isPreview
              imbues={run.deckImbues?.[index] ?? []}/></span>
          </button></li>)}
        </ul>
        <div className="blacksmith-forge-target" aria-label="Forge drop zone"
          onDragOver={event => { if (drag.current !== undefined) event.preventDefault(); }}
          onDrop={event => { event.preventDefault(); apply(drag.current); drag.current = undefined; }}>
          {selected !== undefined && run.deck[selected] ? <span inert aria-hidden="true">
            <CardView cardId={run.deck[selected]} isPreview size="offer" imbues={run.deckImbues?.[selected] ?? []}/>
          </span> : <span className="blacksmith-empty-slot">Drop a card</span>}
          <Button variant="menuPrimary" disabled={selected === undefined || gold < BLACKSMITH_BOX_PRICE}
            onClick={() => apply(selected)}><EventRuleText text={'Imbue · ' + BLACKSMITH_BOX_PRICE + ' Gold'}/></Button>
        </div>
      </div>}
    <Button variant="menu" className="blacksmith-close" onClick={() => onAction({ type: 'sinCurioExit' })}>{result ? 'Continue' : 'Leave'}</Button>
  </section>;
}

/** One forge visit, with a separate screen for each choice. */
export function BlacksmithEvent({ run, onAction }: Props) {
  const { phase } = run;
  if (phase.kind !== 'sin-curio' || !phase.blacksmith) return null;
  const smith = phase.blacksmith;
  const leave = () => onAction({ type: 'sinCurioExit' });
  if (smith.path === 'forge') return <BlacksmithForge run={run} onAction={onAction} smith={smith}/>;
  if (smith.path === 'cards' && !smith.fulfilled) return <SinShop merchant="sloth" title="The Blacksmith"
    art={forgePaint(true)} greeting={BLACKSMITH_GREETING} smith displayCards gold={sinCurioGold(run)}
    offers={phase.offers.map(offer => offer?.kind === 'card' && offer.mystery ? null : offer)}
    canBuy={offer => canBuySinCurio(run, offer)} onBuy={index => onAction({ type: 'sinCurioBuy', index })} onLeave={leave}/>;
  if (smith.fulfilled) return <EncounterScene title="Blacksmith" art={forgePaint(true)} kicker=" ">
    <EncounterChoice label="Continue" onClick={leave}/>
  </EncounterScene>;
  return <EncounterScene title="Blacksmith" art={forgePaint()} kicker="" choiceLayout="stack">
    <EncounterChoice label="Look for the Blacksmith" icon={<BlacksmithCardsIcon/>} detail="Browse the forge's Imbues."
      onClick={() => onAction({ type: 'blacksmithPath', path: 'cards' })}/>
    <EncounterChoice label="Imbue Box" disabled={sinCurioGold(run) < BLACKSMITH_BOX_PRICE || !blacksmithForgeTargets(run).length}
      detail={BLACKSMITH_BOX_PRICE + ' Gold'} onClick={() => onAction({ type: 'blacksmithPath', path: 'forge' })}/>
    <EncounterChoice label="Leave" detail="Back to the road." onClick={leave}/>
  </EncounterScene>;
}

function BlacksmithCardsIcon() {
  return <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
    <path d="m6 8 9-2 4 18-9 2z" fill="#482f25"/><path d="M12 6h12v19H12z" fill="#71472d"/>
    <path d="m18 10 1.6 4.2 3 1.4-3 1.5L18 21l-1.6-3.9-3-1.5 3-1.4z" fill="#ffe4ad"/>
  </svg>;
}
