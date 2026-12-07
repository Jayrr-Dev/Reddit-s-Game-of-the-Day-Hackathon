import { useRef, useState } from 'react';
import { BLACKSMITH_BOX_PRICE, CHAOS_SMITH_PRICE } from '../../../shared/game/sinCurios';
import { BLACKSMITH_DIALOGUE, BLACKSMITH_LORE } from '../../../shared/game/sinShopDialogue';
import { blacksmithForgeTargets, canBuySinCurio, sinCurioGold, type RunAction, type RunState } from '../../../shared/game/run';
import { getCard } from '../../../shared/game/cards';
import forge from '../../assets/terrain/blacksmith-interior.webp';
import forgeSplash from '../../assets/terrain/gar-fireforge-backdrop.webp';
import { Button } from '../ui/Button';
import { CardView } from './CardView';
import { EncounterChoice, EncounterImage, EncounterScene } from './EncounterScene';
import { GoldAmount } from './GoldAmount';
import { SinShop } from './SinShop';
import { CardAltar, CardAltarButton } from './CardAltar';
import { EventOptionIcon } from './EventOptionIcon';
import { playHammerBurst, playSound } from '../../lib/gameAudio';
import { useBlacksmithForgeAudio } from '../../lib/mapAudio';
import './restStashDialog.css';
import './blacksmithEvent.css';
import './blacksmithAmberDrift.css';

type Props = { run: RunState; onAction: (action: RunAction) => void; runHeader?: boolean | undefined };
type Smith = NonNullable<Extract<RunState['phase'], { kind: 'sin-curio' }>['blacksmith']>;

const BLACKSMITH_NAME = 'Gar Fireforge';

function forgePaint(withSmith = false) {
  if (!withSmith) return <EncounterImage src={forge}/>;
  return <div className="blacksmith-full-paint">
    <EncounterImage src={forgeSplash} alt={BLACKSMITH_NAME + ' at his forge'}/>
    <div className="blacksmith-amber-drift" aria-hidden="true">
      {Array.from({ length: 15 }, (_, dot) => <span key={dot}/>)}
    </div>
    <div className="blacksmith-forge-vignette" aria-hidden="true"/>
  </div>;
}

/** A drop stages the exact copy; only pressing Imbue commits Gold. */
function BlacksmithForge({ run, onAction, runHeader, smith }: Props & { smith: Smith }) {
  const [selected, setSelected] = useState<number>();
  const [over, setOver] = useState(false);
  const [lastTargets, setLastTargets] = useState<readonly number[]>();
  const drag = useRef<number | undefined>(undefined);
  const result = Boolean(smith.fulfilled && smith.forged);
  const targets = result ? lastTargets ?? [] : blacksmithForgeTargets(run);
  const gold = sinCurioGold(run);
  const index = result ? smith.appliedIndex ?? selected : selected;
  const card = index === undefined ? smith.applied : run.deck[index];
  const forgePrice = smith.forgePrice ?? BLACKSMITH_BOX_PRICE;
  const valid = !result && selected !== undefined && targets.includes(selected) && gold >= forgePrice;

  function stage(copy: number) {
    if (targets.includes(copy) && copy !== selected) {
      setSelected(copy);
      playSound('discard', 1.13, .65);
    }
  }

  return <section className="blacksmith-forge-screen" aria-label="Imbue Forge">
    <div className="blacksmith-forge-art">{forgePaint()}</div>
    <header className="blacksmith-forge-header"><h1>Imbue Forge</h1>{!runHeader && <GoldAmount amount={gold}/>}</header>
    <div className="blacksmith-forge-layout" data-forged={result || undefined}>
      <section inert={result || undefined} aria-hidden={result || undefined} className="stash-side stash-side--bag blacksmith-card-picker" aria-label="Compatible cards">
        <header className="stash-side-heading"><h3>Choose a card</h3><output>{targets.length}</output></header>
        <ul className="stash-bag-cards" aria-label="Compatible cards">
          {targets.map(copy => <li key={copy}><button type="button" className="stash-card blacksmith-forge-card"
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
          {result && smith.forged ? <p className="blacksmith-forge-result" role="status">{getCard(smith.forged).name} applied</p>
          : <CardAltarButton className="blacksmith-random-imbue" data-own-sound disabled={!valid} onClick={() => {
              if (!valid || selected === undefined) return;
              playHammerBurst(.72);
              playSound('imbue', 1.08, .42);
              setLastTargets(targets);
              onAction({ type: 'blacksmithForge', index: selected });
            }}><span>Random Imbue</span><GoldAmount amount={forgePrice}/></CardAltarButton>}
        </div>
      </div>
    </div>
    <Button variant="menu" className="blacksmith-close" onClick={() => onAction({ type: 'sinCurioExit' })}>
      <EventOptionIcon label="Leave"/> Leave
    </Button>
  </section>;
}

/** One forge visit, with a separate screen for each choice. */
export function BlacksmithEvent({ run, onAction, runHeader }: Props) {
  const { phase } = run;
  useBlacksmithForgeAudio(phase.kind === 'sin-curio' && Boolean(phase.blacksmith));
  if (phase.kind !== 'sin-curio' || !phase.blacksmith) return null;
  const smith = phase.blacksmith;
  const leave = () => onAction({ type: 'sinCurioExit' });
  if (smith.path === 'forge') return <BlacksmithForge run={run} onAction={onAction} runHeader={runHeader} smith={smith}/>;
  if (smith.path === 'cards' && !smith.fulfilled) {
    const stock = phase.offers.flatMap((offer, index) => offer?.kind === 'card' && offer.mystery ? [] : [{ offer, index }]);
    return <SinShop merchant="sloth" title="The Blacksmith" smithName={BLACKSMITH_NAME}
    art={forgePaint(true)} greetingLines={BLACKSMITH_DIALOGUE} repeatGreetingFrom={BLACKSMITH_LORE.length} smith displayCards {...(runHeader && { runHeader })} gold={sinCurioGold(run)}
    offers={stock.map(entry => entry.offer)}
    canBuy={offer => canBuySinCurio(run, offer)} onBuy={index => { playSound('forgeHammer', 1, .69); onAction({ type: 'sinCurioBuy', index: stock[index]!.index }); }} onLeave={leave}/>;
  }
  if (smith.fulfilled) return <EncounterScene title={BLACKSMITH_NAME} art={forgePaint(true)} kicker=" ">
    <EncounterChoice label="Continue" detail="Leave him to the fire." onClick={leave}/>
  </EncounterScene>;
  return <EncounterScene title="Blacksmith" art={forgePaint()} kicker="" choiceLayout="stack">
    <EncounterChoice label="Look for the Blacksmith" actionCue="forge" icon={<BlacksmithCardsIcon/>} detail="Browse the forge's Imbues."
      onClick={() => onAction({ type: 'blacksmithPath', path: 'cards' })}/>
    <EncounterChoice label="Chaos Smith" actionCue="forge" icon={<EventOptionIcon label="Chaos Smith" icon="forge"/>} disabled={sinCurioGold(run) < CHAOS_SMITH_PRICE || !blacksmithForgeTargets(run).length}
      detail="Hand a card to the fire. What comes back out is anyone's guess." goldCost={CHAOS_SMITH_PRICE} onClick={() => onAction({ type: 'blacksmithPath', path: 'forge', currentPrice: true })}/>
    <EncounterChoice label="Leave" detail="Back to the road." onClick={leave}/>
  </EncounterScene>;
}

function BlacksmithCardsIcon() {
  return <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
    <path d="m6 8 9-2 4 18-9 2z" fill="#482f25"/><path d="M12 6h12v19H12z" fill="#71472d"/>
    <path d="m18 10 1.6 4.2 3 1.4-3 1.5L18 21l-1.6-3.9-3-1.5 3-1.4z" fill="#ffe4ad"/>
  </svg>;
}
