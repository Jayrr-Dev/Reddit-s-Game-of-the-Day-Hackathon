import { useEffect, useRef, useState } from 'react';

type DemoProps = { onClose: () => void };

import { Button } from '../../ui/Button';
import { ProgressiveImg } from '../../ui/ProgressiveImage';
import wellFallback from '../../../assets/terrain/monastery.webp';
import coinFallback from '../../../assets/terrain/event-door-into-gold.webp';
import { eventIllustration } from './eventIllustrations';
import { rollWishingWell, WELL_OFFERINGS, type WellOffering } from './wishingWell';

const WELL_START_GOLD = 150;
type WellDraw = { amount: WellOffering; text: string };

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
export function WishingWellDemo({ onClose }: DemoProps) {
  const [gold, setGold] = useState(WELL_START_GOLD);
  const [selected, setSelected] = useState<WellOffering>();
  const [draw, setDraw] = useState<WellDraw | null>(null);
  const paid = useRef(false);

  function toss() {
    if (paid.current || selected === undefined || gold < selected) return;
    paid.current = true;
    setGold(current => current - selected);
    setDraw({ amount: selected, text: rollWishingWell(selected, Math.random(), Math.random()).text });
  }
  function continueDemo(reset = false) {
    paid.current = false;
    if (reset) setGold(WELL_START_GOLD);
    setSelected(undefined);
    setDraw(null);
  }

  const canWish = gold >= WELL_OFFERINGS[0];
  return <section className="demo-table event-prototype wishing-well" aria-label="Wishing Well">
    <ProgressiveImg className="event-prototype-plate" src={eventIllustration('wishing-well') ?? wellFallback} alt="" />
    <p className="well-purse"><OfferingCoin /><strong>{gold} Gold</strong><span>Demo purse</span></p>
    <div className="well-offering-panel">
      <header className="demo-table-heading"><h1>Wishing Well</h1>
        <p>The rim is worn smooth by a thousand hands. Below, the water is black and still.</p>
      </header>
      {!draw && canWish && <>
        <ul className="sin-artifact-list" aria-label="Gold offerings">
          {WELL_OFFERINGS.map(amount => <li key={amount}>
            <button className="sin-artifact" type="button" aria-pressed={selected === amount}
              disabled={gold < amount} onClick={() => setSelected(amount)}>
              <span className="sin-artifact-icon"><OfferingCoin /></span>
              <strong>{amount} Gold</strong>
            </button>
          </li>)}
        </ul>
      </>}
      <div className="well-outcome" role="status">
        {draw && <><span>{draw.amount} Gold spent</span><p>{draw.text}</p></>}
        {!canWish && <p>Not enough Gold for another wish.</p>}
      </div>
      <div className="well-actions" data-single={!canWish || undefined}>
        <Button variant="menu" onClick={onClose}>Leave</Button>
        {canWish && (draw
          ? <Button variant="menuPrimary" onClick={() => continueDemo()}>Wish again</Button>
          : <Button variant="menuPrimary" disabled={selected === undefined} onClick={toss}>Make a wish</Button>)}
      </div>
      <footer className="well-footer">
        <button type="button" onClick={() => continueDemo(true)}>Reset demo</button>
      </footer>
    </div>
  </section>;
}

const FACES = ['Heads', 'Tails'] as const;
type Face = typeof FACES[number];
type Rarity = 'Epic' | 'Legendary';
type SampleAmulet = { name: string; rarity: Rarity; description: string };
type Stake = { name: string; rarity: Rarity; kind: 'Amulet' | 'Card' };

const AMULETS: readonly SampleAmulet[] = [
  { name: 'Ember Vow', rarity: 'Epic', description: '+1 starting Energy on the first turn.' },
  { name: 'Crown of Ash', rarity: 'Legendary', description: '+1 card drawn on the first turn.' },
];
const STAKES: readonly Stake[] = [
  { name: 'Frostbound Locket', rarity: 'Epic', kind: 'Amulet' },
  { name: 'Iron Oath', rarity: 'Epic', kind: 'Card' },
  { name: 'Seventh Seal', rarity: 'Legendary', kind: 'Amulet' },
  { name: 'Last Eclipse', rarity: 'Legendary', kind: 'Card' },
];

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
  const [offer, setOffer] = useState(() => choose(AMULETS));
  const [stakeName, setStakeName] = useState<string>();
  const [face, setFace] = useState<Face>();
  const [angle, setAngle] = useState(0);
  const [moving, setMoving] = useState(false);
  const [result, setResult] = useState<string>();
  const timer = useRef<number | undefined>(undefined);
  const settled = useRef(false);
  const stakes = STAKES.filter(stake => stake.rarity === offer.rarity);
  const stake = stakes.find(candidate => candidate.name === stakeName);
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
      setResult(landed + (landed === face
        ? '. You win ' + offer.name + ' and keep ' + stake.name + '.'
        : '. The other player takes ' + stake.name + '.'));
    }, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 30 : 930);
  }
  function reset() {
    settled.current = false;
    setStakeName(undefined);
    setFace(undefined);
    setResult(undefined);
    setOffer(choose(AMULETS));
  }

  return <section className="demo-table event-prototype" aria-label="Dire Coinflip">
    <header className="demo-table-heading"><span>Free demo</span><h1>Dire Coinflip</h1>
      <p>Stake a demo card or amulet of equal rarity, then call the coin. Heads and tails each have a 50% chance.</p>
    </header>
    <ProgressiveImg className="event-prototype-plate" src={eventIllustration('dire-coinflip') ?? coinFallback} alt="" />
    <div className="event-prototype-result">
      <strong>{offer.name} · {offer.rarity} Amulet</strong><div>{offer.description}</div>
    </div>
    <DireCoin angle={angle}/>
    <div className="event-prototype-choices" role="group" aria-label="Choose an equivalent stake">
      {stakes.map(candidate => <button key={candidate.name} type="button" disabled={moving || !!result}
        aria-pressed={stakeName === candidate.name} onClick={() => setStakeName(candidate.name)}>
        <strong>Stake {candidate.name}</strong><span>{candidate.rarity} {candidate.kind}</span>
      </button>)}
    </div>
    <div className="demo-coin-choice" role="group" aria-label="Call the coin">
      {FACES.map(side => <button key={side} type="button" disabled={moving || !!result}
        aria-pressed={side === face} onClick={() => setFace(side)}>{side}</button>)}
    </div>
    <p className="event-prototype-result" role="status">{result || (moving ? 'Flipping…'
      : 'Pick a stake and call heads or tails. Nothing leaves this preview.')}</p>
    <div className="demo-table-actions event-prototype-actions">
      {result ? <button type="button" onClick={reset}>New demo wager</button>
        : <button type="button" onClick={flip} disabled={!stake || !face || moving}>Flip coin</button>}
      <button type="button" onClick={onClose}>Back to events</button>
    </div>
  </section>;
}
