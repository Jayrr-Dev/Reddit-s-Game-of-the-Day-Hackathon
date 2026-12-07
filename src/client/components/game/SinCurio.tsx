import { BLACKSMITH_EVENT_CONQUEST_VERSION } from '../../../shared/game/conquestAreas';
import { BlacksmithEvent } from './BlacksmithEvent';
import { BLACKSMITH_GREETING, SIN_SHOP_GREETINGS } from '../../../shared/game/sinShopDialogue';
import { getItem } from '../../../shared/game/items';
import { useEffect, useRef, useState } from 'react';
import { canBuySinCurio, imbueBoxTargets, sinCurioGold, sinServiceCardTargets, type RunAction, type RunState } from '../../../shared/game/run';
import { getCard, type CardId } from '../../../shared/game/cards';
import { describeCard } from '../../../shared/game/describe';
import { playHammerBurst, playShopCoinDrop } from '../../lib/gameAudio';
import { useSinTheme } from '../../lib/mapAudio';
import { SIN_SCENES } from '../../content/sinScenes';
import { EncounterChoice, EncounterImage, EncounterScene } from './EncounterScene';
import { SinShop, sinMerchant } from './SinShop';
import forge from '../../assets/terrain/blacksmith-interior.webp';
import { SinRoomArt } from './SinRoomArt';
import { SinServiceMenu, SinServicePicker, ViewServicesButton } from './SinServices';
import { SIN_SERVICE_GREETINGS, SIN_SERVICE_LINES } from '../../../shared/game/sinShopDialogue';
import { SIN_SERVICES, sinServicesFor, type SinService, type SinServiceId } from '../../../shared/game/sinServices';
import { ImbueForgeAltar } from './ImbueForgeAltar';

/** A bought box targets a visible deck copy, rather than waiting to draw an Imbue. */
function ImbueBoxChoice({ run, cardId, onAction }: { run: RunState; cardId: CardId; onAction: (action: RunAction) => void }) {
  const [selected, setSelected] = useState<number>();
  const targets = imbueBoxTargets(run, cardId);
  return <>
    <p className="text-sm text-ink">Choose one card to imbue for this run.</p>
    <p className="text-xs text-ink/80">{describeCard(cardId).filter(line => line !== 'Destroy').join(' / ')}</p>
    <ul aria-label="Compatible deck cards" className="grid max-h-36 gap-1 overflow-y-auto min-[450px]:grid-cols-2">
      {targets.map(index => {
        const target = run.deck[index]!;
        const existing = run.deckImbues?.[index]?.length ?? 0;
        return <li key={index}><button type="button" aria-pressed={selected === index}
          aria-label={getCard(target).name + ', deck card ' + (index + 1) + (existing ? ', ' + existing + ' Imbues' : '')}
          className={'w-full rounded border p-1.5 text-left text-xs text-ink ' + (selected === index ? 'border-accent bg-accent/20' : 'border-accent/30 bg-surface')}
          onClick={() => setSelected(index)}>
          <strong>{getCard(target).name}</strong><small className="ml-1 text-ink/70">#{index + 1}{existing ? ' · ' + existing + ' Imbued' : ''}</small>
        </button></li>;
      })}
    </ul>
    <EncounterChoice label="Apply Imbue" detail="Press the mark into the card." disabled={selected === undefined || !targets.includes(selected)}
      onClick={() => {
        if (selected === undefined) return;
        playHammerBurst(.72);
        onAction({ type: 'applyImbueBox', index: selected });
      }} />
    <EncounterChoice label="Leave without applying" detail="Leave the mark untouched." onClick={() => onAction({ type: 'sinCurioExit' })} />
  </>;
}

export function SinCurio({ run, onAction }: { run: RunState; onAction: (action: RunAction) => void }) {
  const { phase } = run;
  const spent = run.sinCurioSpent ?? 0;
  const previousSpent = useRef(spent);
  const [picking, setPicking] = useState<SinServiceId>();
  const [viewingServices, setViewingServices] = useState(false);
  const [forging, setForging] = useState(false);
  useSinTheme(phase.kind === 'sin-curio' && !phase.blacksmith ? phase.sin : undefined, true);
  useEffect(() => {
    // An actual debit confirms a sale; opening a saved shop stays silent.
    const purchased = spent > previousSpent.current;
    previousSpent.current = spent;
    if (purchased) playShopCoinDrop();
  }, [spent]);
  if (phase.kind !== 'sin-curio') return null;
  const scene = SIN_SCENES[phase.sin];
  const smith = phase.blacksmith;
  if (smith && (run.conquestVersion ?? 0) >= BLACKSMITH_EVENT_CONQUEST_VERSION) return <BlacksmithEvent run={run} onAction={onAction} runHeader/>;
  const merchant = smith ? 'sloth' : sinMerchant(phase.sin);
  const leave = () => onAction({ type: 'sinCurioExit' });
  if (!merchant) return <EncounterScene title={scene.name} kicker="Sin curio" art={<SinRoomArt sin={phase.sin}/>}>
    <EncounterChoice label="Leave" detail="Take the road again." onClick={leave}/>
  </EncounterScene>;
  // Roadside shops from any Sin use the wayside look; older runs only ever met Sloth there.
  const roaming = !smith && (merchant === 'sloth' || phase.roadside === true);
  // SERVICES: the Sin's paid services sit under the stock; a targeted one swaps the stock for a picker.
  const services = smith ? [] : sinServicesFor(phase.sin, run.conquestVersion ?? 0);
  const lastService = phase.servicesUsed?.at(-1);
  const runService = (service: SinServiceId, target: { index?: number; itemId?: string; indices?: number[] } = {}) => {
    setPicking(undefined);
    onAction({ type: 'sinService', service, ...target });
  };
  // CHOOSE: untargeted services run at once; the random Imbue goes to the altar; the rest open a picker.
  function chooseService(service: SinService) {
    if (service.target === 'none') runService(service.id);
    else if (service.id === 'imbue') setForging(true);
    else setPicking(service.id);
  }
  // Looking over services swaps the shop greeting for the Sin's service line.
  const servicesGreeting = viewingServices || picking ? SIN_SERVICE_GREETINGS[phase.sin as keyof typeof SIN_SERVICE_GREETINGS] : undefined;
  // Services stay behind one shelf button so the stock isn't crowded (Sam, 2026-12-07).
  const servicePanel = picking ? <SinServicePicker run={run} service={picking} onBack={() => setPicking(undefined)}
    onConfirm={target => runService(picking, target)}/>
    : viewingServices && <SinServiceMenu run={run} services={services} onBack={() => setViewingServices(false)}
      onChoose={chooseService}/>;
  // Sloth's random Imbue opens the Chaos Smith altar instead of the plain card picker (Sam, 2026-12-07).
  if (forging) return <ImbueForgeAltar run={run} title={SIN_SERVICES.imbue.label} art={<SinRoomArt sin={phase.sin} roaming={roaming}/>}
    price={SIN_SERVICES.imbue.price} gold={sinCurioGold(run)} targets={sinServiceCardTargets(run, 'imbue')}
    forged={phase.serviceImbue && { index: phase.serviceImbue.index, card: phase.serviceImbue.forged }} runHeader
    onImbue={index => onAction({ type: 'sinService', service: 'imbue', index })}
    exitLabel="Back" onExit={() => setForging(false)}/>;
  return <SinShop merchant={merchant} runHeader
    title={smith ? 'Blacksmith' : scene.name}
    greeting={smith ? BLACKSMITH_GREETING : lastService ? SIN_SERVICE_LINES[lastService].done : servicesGreeting ?? SIN_SHOP_GREETINGS[merchant]}
    {...(services.length > 0 && { services: <ViewServicesButton onClick={() => setViewingServices(true)}/> })}
    smith={!!smith} roaming={roaming} art={smith ? <EncounterImage src={forge}/> : <SinRoomArt sin={phase.sin} roaming={roaming}/>}
    offers={phase.offers} gold={phase.offers.length ? sinCurioGold(run) : undefined}
    result={smith?.revealed ? 'Revealed: ' + getCard(smith.revealed).name : smith?.applied ? 'Imbued: ' + getCard(smith.applied).name : phase.worldPurchase ? 'Bought: ' + getItem(phase.worldPurchase).name : phase.serviceCard ? 'Gained: ' + getCard(phase.serviceCard).name : undefined}
    canBuy={offer => canBuySinCurio(run, offer)} onBuy={index => onAction({ type: 'sinCurioBuy', index })}
    onLeave={smith?.revealed ? undefined : leave}>
    {smith?.revealed ? <ImbueBoxChoice run={run} cardId={smith.revealed} onAction={onAction}/> : servicePanel || undefined}
  </SinShop>;
}
