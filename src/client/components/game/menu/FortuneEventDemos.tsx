import { useEffect, useRef, useState } from 'react';

type DemoProps = { onClose: () => void };

import { ProgressiveImg } from '../../ui/ProgressiveImage';
import wellFallback from '../../../assets/terrain/monastery.webp';
import coinFallback from '../../../assets/terrain/event-door-into-gold.webp';
import { eventIllustration } from './eventIllustrations';

const WELL_START_GOLD = 150;
const OFFERINGS = [
  { amount: 10, tier: 'Common', prizes: ['1 Healing Balm', '1 Iron Ward', '1 Common draft card'] },
  { amount: 30, tier: 'Rare', prizes: ['1 Rare draft card', '1 Rare run Artifact', '1 Greater Healing Balm'] },
  { amount: 60, tier: 'Epic', prizes: ['1 Epic draft card', '1 Epic run Artifact', '1 Epic Amulet'] },
] as const;

type Offering = typeof OFFERINGS[number];
type WellDraw = { amount: number; tier: string; prize: string };

function choose<T>(values: readonly T[]): T {
  return values[Math.floor(Math.random() * values.length)]!;
}

function WellMark() {
  return <svg viewBox="0 0 100 90" width="145" height="128" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M24 61V33m52 28V33M16 36 50 11l34 25H16Zm34 0v18m-7 0h14l-2 11H45l-2-11Z" strokeLinejoin="round"/>
    <ellipse cx="50" cy="66" rx="34" ry="10" fill="#302032"/>
    <path d="M16 66v11c0 11 68 11 68 0V66M29 77v6m14-7v8m14-8v8m14-7v6" />
    <path d="M29 67c5-3 12-4 21-4s16 1 21 4" stroke="#9ac6c0"/>
  </svg>;
}

export function WishingWellDemo({ onClose }: DemoProps) {
  const [gold, setGold] = useState(WELL_START_GOLD);
  const [draw, setDraw] = useState<WellDraw | null>(null);
  const paid = useRef(false);

  function toss(offering: Offering) {
    if (paid.current || gold < offering.amount) return;
    paid.current = true;
    setGold(current => current - offering.amount);
    setDraw({ amount: offering.amount, tier: offering.tier, prize: choose(offering.prizes) });
  }
  function continueDemo(reset = false) {
    paid.current = false;
    if (reset) setGold(WELL_START_GOLD);
    setDraw(null);
  }

  return <section className="demo-table event-prototype" aria-label="Wishing Well">
    <header className="demo-table-heading"><span>Free demo</span><h1>Wishing Well</h1>
      <p>Throw Gold into the well. More Gold guarantees a higher reward tier; the reward itself is random.</p>
    </header>
    <ProgressiveImg className="event-prototype-plate" src={eventIllustration('wishing-well') ?? wellFallback} alt="" />
    <WellMark/>
    <strong>Demo purse: {gold} Gold</strong>
    <div className="event-prototype-choices" role="group" aria-label="Gold offerings">
      {OFFERINGS.map(offering => <button key={offering.amount} type="button"
        disabled={draw !== null || gold < offering.amount} onClick={() => toss(offering)}>
        <strong>Throw {offering.amount} Gold</strong><span>{offering.tier} reward</span>
      </button>)}
    </div>
    <p className="event-prototype-result" role="status">{draw
      ? draw.amount + ' Gold spent. ' + draw.tier + ' reward: ' + draw.prize + '.'
      : gold < OFFERINGS[0].amount ? 'Not enough Gold for another wish. Reset the demo to refill your purse.' : 'Choose an offering.'}</p>
    <div className="demo-table-actions event-prototype-actions">
      {draw && gold >= OFFERINGS[0].amount && <button type="button" onClick={() => continueDemo()}>Wish again</button>}
      <button type="button" onClick={() => continueDemo(true)}>Reset demo</button>
      <button type="button" onClick={onClose}>Back to events</button>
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
