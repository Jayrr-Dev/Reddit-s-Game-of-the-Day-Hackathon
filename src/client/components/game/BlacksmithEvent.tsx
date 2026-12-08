import { BLACKSMITH_BOX_PRICE, CHAOS_SMITH_PRICE } from '../../../shared/game/sinCurios';
import { BLACKSMITH_DIALOGUE, BLACKSMITH_LORE } from '../../../shared/game/sinShopDialogue';
import { blacksmithForgeTargets, canBuySinCurio, sinCurioGold, type RunAction, type RunState } from '../../../shared/game/run';
import forge from '../../assets/terrain/blacksmith-interior.webp';
import forgeSplash from '../../assets/terrain/gar-fireforge-backdrop.webp';
import { EncounterChoice, EncounterImage, EncounterScene } from './EncounterScene';
import { SinShop } from './SinShop';
import { ImbueForgeAltar } from './ImbueForgeAltar';
import { EventOptionIcon } from './EventOptionIcon';
import { playSound } from '../../lib/gameAudio';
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

/** Gar's Chaos Smith screen: the shared Imbue altar with his forge behind it. */
function BlacksmithForge({ run, onAction, runHeader, smith }: Props & { smith: Smith }) {
  const forged = smith.fulfilled && smith.forged && smith.appliedIndex !== undefined
    ? { index: smith.appliedIndex, card: smith.forged } : undefined;
  return <ImbueForgeAltar run={run} title="Imbue Forge" art={forgePaint()} price={smith.forgePrice ?? BLACKSMITH_BOX_PRICE}
    gold={sinCurioGold(run)} targets={blacksmithForgeTargets(run)} forged={forged} runHeader={runHeader}
    onImbue={index => onAction({ type: 'blacksmithForge', index })} exitLabel="Leave" onExit={() => onAction(forged ? { type: 'sinCurioExit' } : { type: 'blacksmithBack' })}/>;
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
    canBuy={offer => canBuySinCurio(run, offer)} onBuy={index => { playSound('forgeHammer', 1, .69); onAction({ type: 'sinCurioBuy', index: stock[index]!.index }); }} onLeave={() => onAction({ type: 'blacksmithBack' })}/>;
  }
  if (smith.fulfilled) return <EncounterScene title={BLACKSMITH_NAME} art={forgePaint(true)} kicker=" ">
    <EncounterChoice label="Continue" detail="Leave him to the fire." onClick={leave}/>
  </EncounterScene>;
  // CHAOS SMITH AVAILABILITY: a blocked choice says why instead of its flavour line.
  const chaosBlockedReason = sinCurioGold(run) < CHAOS_SMITH_PRICE ? `Need ${CHAOS_SMITH_PRICE} Gold.`
    : !blacksmithForgeTargets(run).length ? 'No card can take an Imbue.' : undefined;
  return <EncounterScene title="Blacksmith" art={forgePaint()} kicker="" choiceLayout="stack">
    <EncounterChoice label="Look for the Blacksmith" actionCue="forge" icon={<BlacksmithCardsIcon/>} detail="Browse the forge's Imbues."
      onClick={() => onAction({ type: 'blacksmithPath', path: 'cards' })}/>
    <EncounterChoice label="Chaos Smith" actionCue="forge" icon={<EventOptionIcon label="Chaos Smith" icon="forge"/>} disabled={chaosBlockedReason !== undefined}
      detail={chaosBlockedReason ?? "Hand a card to the fire. What comes back out is anyone's guess."} goldCost={CHAOS_SMITH_PRICE} onClick={() => onAction({ type: 'blacksmithPath', path: 'forge', currentPrice: true })}/>
    <EncounterChoice label="Leave" detail="Back to the road." onClick={leave}/>
  </EncounterScene>;
}

function BlacksmithCardsIcon() {
  return <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
    <path d="m6 8 9-2 4 18-9 2z" fill="#482f25"/><path d="M12 6h12v19H12z" fill="#71472d"/>
    <path d="m18 10 1.6 4.2 3 1.4-3 1.5L18 21l-1.6-3.9-3-1.5 3-1.4z" fill="#ffe4ad"/>
  </svg>;
}
