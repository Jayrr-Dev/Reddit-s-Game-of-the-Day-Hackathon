import { useEffect, useLayoutEffect, useRef, useState } from 'react';

type DemoProps = { onClose: () => void };

import { getCard, type CardId } from '../../../../shared/game/cards';
import { equipmentItem } from '../../../../shared/game/equipmentCatalog';
import { CardInspection } from '../CardInspection';
import { CardArtwork } from '../CardView';
import { EquipmentArt } from '../EquipmentArt';
import './direCoinflip.css';
import { EventActionCopy } from '../EncounterScene';
import { EventRuleText } from '../EventRuleText';
import { FortuneSlip } from './FortuneSlip';
import { Button } from '../../ui/Button';
import { playSound } from '../../../lib/gameAudio';
import { EventOptionIcon } from '../EventOptionIcon';
import { ProgressiveImg } from '../../ui/ProgressiveImage';
import wellFallback from '../../../assets/terrain/monastery.webp';
import coinFallback from '../../../assets/terrain/event-door-into-gold.webp';
import { eventIllustration } from './eventIllustrations';
import { rollWishingWell, WELL_FORTUNES, WELL_OFFERINGS, type WellFortune, type WellOffering } from '../../../../shared/game/wishingWell';

const WELL_START_GOLD = 150;
const WELL_OFFERING_FLAVOR: Record<WellOffering, string> = {
  10: 'Whisper a wish to still water.',
  30: 'Speak a wish you would tell no one.',
  60: 'Make the wish you fear to say aloud.',
};
type TownWellProps = { gold: number; result?: WellFortune | undefined; onWish: (amount: WellOffering) => void; onClose: () => void };

/** Town visits and the Dev preview use the same interactive layout. */
export function TownWellDialog(props: TownWellProps) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => { if (ref.current && !ref.current.open) ref.current.showModal(); }, []);
  return <dialog ref={ref} className="dev-event-preview" aria-label="Town Wishing Well"
    onCancel={event => { event.preventDefault(); props.onClose(); }}>
    <WishingWellDemo onClose={props.onClose} town={props}/>
  </dialog>;
}

function choose<T>(values: readonly T[]): T {
  return values[Math.floor(Math.random() * values.length)]!;
}

/** Gold token for the offering rows, not a preview of a reward. */
function OfferingCoin() {
  return <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.35">
    <circle cx="12" cy="12" r="9" fill="#503720"/>
    <circle cx="12" cy="12" r="6.5"/>
    <path d="m12 7.5 2.7 4.5-2.7 4.5L9.3 12Z" fill="currentColor"/>
  </svg>;
}

/** Select the cost first and reveal an outcome only on confirmation. */
export function WishingWellDemo({ onClose, town }: DemoProps & { town?: TownWellProps }) {
  const [demoGold, setGold] = useState(WELL_START_GOLD);
  const gold = town?.gold ?? demoGold;
  const [selected, setSelected] = useState<WellOffering>();
  const [demoDraw, setDraw] = useState<WellFortune | null>(null);
  const draw = town ? town.result : demoDraw;
  const paid = useRef(false);

  function toss() {
    if (paid.current || draw || selected === undefined || gold < selected) return;
    paid.current = true;
    playSound('wellCoin', 1, .85);
    if (town) { town.onWish(selected); return; }
    setGold(current => current - selected);
    setDraw(rollWishingWell(selected, Math.random(), Math.random()));
  }
  const canWish = gold >= WELL_OFFERINGS[0];
  return <section className="demo-table event-prototype wishing-well" aria-label="Wishing Well">
    <ProgressiveImg className="event-prototype-plate" src={eventIllustration('wishing-well') ?? wellFallback} alt="" />
    {!draw && <p className="well-purse"><OfferingCoin /><strong><EventRuleText text={gold + ' Gold'}/></strong></p>}
    <div className="well-offering-panel">
      {!draw && <header className="demo-table-heading"><h1>Wishing Well</h1>
        <p>The rim is worn smooth by a thousand hands. Below, the water is black and still.</p>
      </header>}
      {!draw && canWish && <>
        <ul className="sin-artifact-list" aria-label="Gold offerings">
          {WELL_OFFERINGS.map(amount => <li key={amount}>
            <button className="sin-artifact" type="button" aria-pressed={selected === amount}
              disabled={gold < amount} onClick={() => setSelected(amount)}>
              <span className="sin-artifact-icon"><OfferingCoin /></span>
              <span className="well-offering-copy"><strong><EventRuleText text={amount + ' Gold'}/></strong>
                <small>{WELL_OFFERING_FLAVOR[amount]}</small></span>
            </button>
          </li>)}
        </ul>
      </>}
      {draw && <FortuneSlip text={WELL_FORTUNES[draw.quality] ?? WELL_FORTUNES[0]} tone={draw.quality > 0 ? "win" : "quiet"} ornate />}
      {!draw && !canWish && <FortuneSlip text="No coins left for the well." />}
      <div className="well-actions" data-single={(!canWish || !!draw) || undefined}>
        <Button variant="menu" className="gap-1 [&>svg]:size-5" onClick={onClose}><EventOptionIcon label="Leave"/><EventActionCopy title="Leave" detail="Leave the water still."/></Button>
        {!draw && canWish && <Button variant="menuPrimary" disabled={selected === undefined} data-own-sound onClick={toss}><EventActionCopy title="Make a wish" detail="Let the wish fall with the coin."/></Button>}
      </div>
    </div>
  </section>;
}

const FACES = ['Heads', 'Tails'] as const;
type Face = typeof FACES[number];
type Amulet = NonNullable<ReturnType<typeof equipmentItem>>;
type WagerItem = { kind: 'Amulet'; item: Amulet } | { kind: 'Card'; id: CardId };
const COIN_OFFERS = [
  { prize: 'vr-a031', amulet: 'vr-a030', card: 'glacierSeal' },
  { prize: 'vr-a028', amulet: 'vr-a032', card: 'saintWard' },
] as const satisfies readonly { prize: string; amulet: string; card: CardId }[];

const wagerName = (wager: WagerItem) => wager.kind === 'Amulet' ? wager.item.name : getCard(wager.id).name;

/** Use each object's actual inventory portrait or playable card art. */
function WagerArt({ wager, onClick }: { wager: WagerItem; onClick: (wager: WagerItem) => void }) {
  return <button className="dire-wager-art" type="button" aria-label={'Inspect ' + wagerName(wager)}
    aria-haspopup="dialog" onClick={() => onClick(wager)}>
    {wager.kind === 'Amulet' ? <EquipmentArt item={wager.item} className="dire-wager-amulet" size={52}/>
      : <CardArtwork cardId={wager.id} showGlyph={false}/>}
  </button>;
}

/** Show catalog rules without making or changing the wager. */
function AmuletInspection({ item, onClose }: { item: Amulet; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => { if (ref.current && !ref.current.open) ref.current.showModal(); }, []);
  return <dialog ref={ref} className="card-inspection fantasy-float fantasy-modal dire-amulet-inspection"
    aria-label={item.name + ' details'}
    onCancel={event => { event.preventDefault(); event.stopPropagation(); onClose(); }}>
    <header>
      <div className="card-inspection-title">
        <span><EventRuleText text={item.rarity + ' Amulet'}/></span>
        <h2>{item.name}</h2>
      </div>
      <button type="button" aria-label="Close inspection" onClick={onClose} autoFocus>Close</button>
    </header>
    <div className="dire-amulet-body">
      <EquipmentArt item={item} className="dire-inspect-amulet" size={112}/>
      <ul>{item.bullets.map(bullet => <li key={bullet}><EventRuleText text={bullet}/></li>)}</ul>
    </div>
  </dialog>;
}

function DireCoin({ angle }: { angle: number }) {
  return <div className="demo-coin-shell" aria-hidden="true">
    <div className="demo-coin" style={{ transform: 'rotateY(' + angle + 'deg)' }}>
      {FACES.map(face => <div className="demo-coin-face" data-face={face} key={face}>
        <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinejoin="round">
          <circle cx="50" cy="50" r="44" strokeDasharray="1 4"/>
          <circle cx="50" cy="50" r="38"/>
          {face === 'Heads' ? <path d="M27 62l-4-21 16 10 11-20 11 20 16-10-4 21H27Zm2 7h42"/>
            : <path d="m50 27 7 15 16 8-16 8-7 15-7-15-16-8 16-8 7-15Z"/>}
        </svg>
        <strong>{face}</strong>
      </div>)}
    </div>
  </div>;
}

export function DireCoinflipDemo({ onClose }: DemoProps) {
  const [offer, setOffer] = useState(() => choose(COIN_OFFERS));
  const [stakeName, setStakeName] = useState<string>();
  const [face, setFace] = useState<Face>();
  const [angle, setAngle] = useState(0);
  const [moving, setMoving] = useState(false);
  const [result, setResult] = useState<{ won: boolean; text: string }>();
  const timer = useRef<number | undefined>(undefined);
  const settled = useRef(false);
  const [inspected, setInspected] = useState<WagerItem>();
  const prize = equipmentItem(offer.prize)!;
  const stakes: readonly WagerItem[] = [
    { kind: 'Amulet', item: equipmentItem(offer.amulet)! },
    { kind: 'Card', id: offer.card },
  ];
  const stake = stakes.find(candidate => wagerName(candidate) === stakeName);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  function flip() {
    if (!stake || !face || settled.current) return;
    settled.current = true;
    const landed = choose(FACES);
    const target = landed === 'Heads' ? 0 : 180;
    setMoving(true);
    setAngle(current => current + 1080 + (360 + target - current % 360) % 360);
    timer.current = window.setTimeout(() => {
      timer.current = undefined;
      setMoving(false);
      const won = landed === face;
      setResult({ won, text: won ? prize.name + ' slides across the table.' : 'Your stake disappears under his sleeve.' });
    }, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 30 : 930);
  }
  function reset() {
    settled.current = false;
    setStakeName(undefined);
    setFace(undefined);
    setResult(undefined);
    setOffer(choose(COIN_OFFERS));
  }

  return <section className="demo-table event-prototype fortune-stage fortune-coin" aria-label="Dire Coinflip">
    <ProgressiveImg className="event-prototype-plate" src={eventIllustration('dire-coinflip') ?? coinFallback} alt="" />
    <DireCoin angle={angle}/>
    <header className="demo-table-heading"><h1>Dire Coinflip</h1></header>
    <dl className="dire-coin-summary">
      <div data-side="prize">
        <dt>{result?.won ? 'Prize won' : 'Prize'}</dt>
        <dd>
          <WagerArt wager={{kind:'Amulet', item:prize}} onClick={setInspected}/>
          <span>{prize.name}<small><EventRuleText text={prize.rarity + ' Amulet'}/></small></span>
        </dd>
      </div>
      <div data-side="stake">
        <dt>{result ? result.won ? 'Wager kept' : 'Wager lost' : 'Your wager'}</dt>
        <dd>
          {stake && <WagerArt wager={stake} onClick={setInspected}/>}
          <span>{stake ? wagerName(stake) : 'Choose a stake'}{stake && <small><EventRuleText text={prize.rarity + ' ' + stake.kind}/></small>}</span>
        </dd>
      </div>
    </dl>
    {!result && <>
      <div className="fortune-coin-pick dire-coin-row" role="group" aria-label="Choose a stake">
        {stakes.map(candidate => {
          const name = wagerName(candidate);
          return <div className="dire-wager-option" key={name} data-selected={stakeName === name || undefined}>
            {stakeName !== name && <WagerArt wager={candidate} onClick={setInspected}/>}
            <Button variant="menu" disabled={moving} aria-pressed={stakeName === name}
              onClick={() => setStakeName(name)}>{name}</Button>
          </div>;
        })}
      </div>
      <div className="fortune-coin-pick dire-coin-row" role="group" aria-label="Call the coin">
        {FACES.map(side => <Button variant="menu" key={side} disabled={moving}
          aria-pressed={side === face} onClick={() => setFace(side)}>{side}</Button>)}
      </div>
    </>}
    {result && <FortuneSlip text={result.text} tone={result.won ? 'win' : 'loss'}/>}
    <div className="fortune-coin-pick dire-coin-row">
      <Button variant="menu" className="gap-1 [&>svg]:size-5" onClick={onClose}><EventOptionIcon label="Leave"/><EventActionCopy title="Leave" detail="Leave luck to the next traveler."/></Button>
      {result ? <Button variant="menuPrimary" onClick={reset}><EventActionCopy title="Play again" detail="Call the coin once more."/></Button>
        : <Button variant="menuPrimary" onClick={flip} disabled={!stake || !face || moving}><EventActionCopy title={moving ? 'Flipping…' : 'Flip coin'} detail="Send it spinning."/></Button>}
    </div>
    {inspected?.kind === 'Card' && <CardInspection id={inspected.id} closeLabel="Close inspection" onClose={() => setInspected(undefined)}/>}
    {inspected?.kind === 'Amulet' && <AmuletInspection item={inspected.item} onClose={() => setInspected(undefined)}/>}
  </section>;
}
