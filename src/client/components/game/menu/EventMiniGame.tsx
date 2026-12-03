import { useEffect, useRef, useState } from 'react';
import { CardView } from '../CardView';
import { getCard, type CardId } from '../../../../shared/game/cards';
import './eventMiniGames.css';
import { AltarSigil, CardPlacementDemo } from './CardPlacementDemo';

export type EventDemo = 'wheel' | 'reels' | 'coin' | 'card-reels' | 'card-grid' | 'card-altar';
const prizes = [
  { name:'Gold', mark:'◉', reward:'30 demo gold', color:'#69382e' },
  { name:'Balm', mark:'✚', reward:'a demo healing balm', color:'#71411d' },
  { name:'Imbue Card', mark:'', reward:'a demo Imbue Card', color:'#523166' },
  { name:'Ward', mark:'◆', reward:'a demo ward', color:'#4f315b' },
  { name:'Key', mark:'⚿', reward:'a demo vault key', color:'#405333' },
  { name:'Ash', mark:'✧', reward:'a handful of demo ash', color:'#522e38' },
] as const;
const REEL_COUNT = 3;

/** Choose a display-only outcome. No run RNG or saved game is consulted. */
const samplePrize = () => Math.floor(Math.random() * prizes.length);

/** The Imbue reel uses a card silhouette with an enchantment mark. */
function ImbueMark({ transform }: { transform?: string }) {
  return <g transform={transform} stroke="currentColor" fill="none" strokeWidth="1.35">
    <rect x="3.5" y="1.6" width="13" height="16.8" rx="1.5"/>
    <path d="M10 4.4c.8 3.5 1.8 4.5 5.1 5.3-3.3.8-4.3 1.8-5.1 5.3-.8-3.5-1.8-4.5-5.1-5.3 3.3-.8 4.3-1.8 5.1-5.3Z" fill="currentColor" stroke="none"/>
  </g>;
}

const COIN_FACES = ['Heads', 'Tails'] as const;
type CoinFace = typeof COIN_FACES[number];

/** Lay out both minted faces so the visual result agrees with the roll. */
function FortuneCoin({angle=0}: {angle?: number}) {
  return <div className="demo-coin-shell" aria-hidden="true">
    <div className="demo-coin" style={{transform:'rotateY(' + angle + 'deg)'}}>
      {COIN_FACES.map(face => <div className="demo-coin-face" key={face} data-face={face}>
        <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="2.7">
          <circle cx="50" cy="50" r="45" strokeDasharray="1 4"/><circle cx="50" cy="50" r="39"/>
          {face === 'Heads' ? <path d="M27 62l-4-21 16 10 11-20 11 20 16-10-4 21H27Zm2 7h42" strokeLinejoin="round"/>
            : <path d="M50 27c-1 16-9 22-22 23 13 1 21 7 22 23 1-16 9-22 22-23-13-1-21-7-22-23Z" strokeLinejoin="round"/>}
        </svg><strong>{face}</strong>
      </div>)}
    </div>
  </div>;
}

/** A free coin flip with an optional heads-or-tails prediction. */
function CoinFlipDemo() {
  const [guess,setGuess] = useState<CoinFace>('Heads');
  const [angle,setAngle] = useState(0);
  const [moving,setMoving] = useState(false);
  const [result,setResult] = useState('');
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const flip = () => {
    if (timer.current !== undefined) return;
    const side = Math.random() < .5 ? 0 : 1;
    setResult('');
    setMoving(true);
    setAngle(current => current + 1080 + (360 + side * 180 - current % 360) % 360);
    timer.current = window.setTimeout(() => {
      timer.current = undefined;
      setMoving(false);
      const face = COIN_FACES[side];
      setResult(face + (face === guess ? '. You called it!' : '. Your call was ' + guess.toLowerCase() + '.'));
    },window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 30 : 930);
  };
  return <section className="demo-table" aria-label="Coin Flip">
    <header className="demo-table-heading"><span>Free demo</span><h1>Coin Flip</h1><p>Call heads or tails, then flip the coin.</p></header>
    <FortuneCoin angle={angle}/>
    <div className="demo-table-actions">
      <div className="demo-coin-choice">{COIN_FACES.map(face =>
        <button key={face} type="button" aria-pressed={guess === face} disabled={moving} onClick={() => setGuess(face)}>{face}</button>)}</div>
      <button type="button" onClick={flip} disabled={moving}>{moving ? 'Flipping…' : result ? 'Flip again' : 'Flip coin'}</button>
      <p role="status">{result || 'No stakes. Just a coin.'}</p>
    </div>
  </section>;
}

/** Draw six readable wedges inside an antique brass wheel. */
function FortuneWheel({ angle=0 }: { angle?: number }) {
  return <div className="demo-wheel-shell" aria-hidden="true">
    <svg className="demo-wheel" viewBox="0 0 220 220" style={{transform:'rotate(' + angle + 'deg)'}}>
      {prizes.map((prize,index) => <g key={prize.name} transform={'rotate(' + index * 60 + ' 110 110)'}>
        <path d="M110 110 L61 25.13 A98 98 0 0 1 159 25.13 Z" fill={prize.color} stroke="#edc287" strokeWidth="1.4"/>
        {prize.mark ? <text x="110" y="49" textAnchor="middle" className="demo-wheel-mark">{prize.mark}</text>
          : <ImbueMark transform="translate(100 30)"/>}
        <text x="110" y="66" textAnchor="middle" className="demo-wheel-label">{prize.name}</text>
      </g>)}
      <circle cx="110" cy="110" r="100" fill="none" stroke="#e0b570" strokeWidth="7"/>
      <circle cx="110" cy="110" r="106" fill="none" stroke="#7b4d2a" strokeWidth="2"/>
      {prizes.map((prize,index) => <circle key={prize.name} cx="110" cy="10" r="2.5" fill="#fff0ba" transform={'rotate(' + (index*60+30) + ' 110 110)'}/>)}
      <circle cx="110" cy="110" r="15" fill="#2d2020" stroke="#dbad6a" strokeWidth="3"/>
      <path d="m110 100 2.5 7.5 7.5 2.5-7.5 2.5-2.5 7.5-2.5-7.5-7.5-2.5 7.5-2.5z" fill="#ead197"/>
    </svg>
    <span className="demo-wheel-pointer"/>
  </div>;
}

/** Render independent reels, with an accessible settled symbol on each one. */
function FortuneReels({ reels=[0,2,4], previous=reels, moving=false }: {
  reels?: readonly number[]; previous?: readonly number[]; moving?: boolean;
}) {
  return <div className="demo-reels" aria-label="Three reels">
    {reels.map((value,index) => {
      const prize = prizes[value]!;
      const first = previous[index] ?? value;
      const strip = moving ? [first, ...Array.from({length:11}, (_, step) => (first + 1 + step + index) % prizes.length), value] : [value];
      return <div className="demo-reel" key={index} data-moving={moving} data-imbue={!prize.mark && !moving || undefined}
        aria-label={'Reel ' + (index+1) + ': ' + (moving ? 'spinning' : prize.name)}>
        <div className="demo-symbol-strip" aria-hidden="true">{strip.map((entry,position) => {
          const item = prizes[entry]!;
          return <div className="demo-reel-face" key={position} data-symbol-imbue={!item.mark || undefined}>
            <strong>{item.mark || <svg viewBox="0 0 20 20" aria-hidden="true"><ImbueMark/></svg>}</strong><span>{item.name}</span>
          </div>;
        })}</div>
      </div>;
    })}
  </div>;
}

const REEL_CARDS = ['holdFast', 'barbedTip', 'emberRune', 'keenEdge', 'ironRune', 'rimePassage'] as const satisfies readonly CardId[];

/** Spin through whole card faces, ending each strip on the selected card. */
function CardReels({values, previous=values, moving=false}: {
  values: readonly number[]; previous?: readonly number[]; moving?: boolean;
}) {
  return <div className="demo-reels demo-card-reels" aria-label="Three card reels">
    {values.map((last, column) => {
      const card = REEL_CARDS[last]!;
      const first = previous[column] ?? last;
      const strip = moving ? [first, ...Array.from({length:5}, (_, step) => (first + step + 1 + column) % REEL_CARDS.length), last] : [last];
      return <div className="demo-card-reel" key={column} aria-label={'Reel ' + (column+1) + ': ' + (moving ? 'spinning' : getCard(card).name)}>
        <div className="demo-card-strip" data-moving={moving || undefined} aria-hidden="true" inert>
          {strip.map((index, position) => <div className="demo-card-reel-cell" key={position}>
            <CardView cardId={REEL_CARDS[index]!} size="offer" isPreview/>
          </div>)}
        </div>
      </div>;
    })}
  </div>;
}

const GRID_SIDE = 3;
const MIDDLE_ROW = Math.floor(GRID_SIDE / 2);

/** Create three independent columns of three card positions. */
function cardBoard(choose: (column:number, row:number) => number) {
  return Array.from({length:GRID_SIDE}, (_, column) => Array.from({length:GRID_SIDE}, (_, row) => choose(column,row)));
}

/** The payline matches adjacent copies across the middle row only. */
function cardGridResult(board: readonly number[][]) {
  let matched: number | undefined;
  let best = 2;
  let streak = 0;
  let last: number | undefined;
  for (const column of board) {
    const cardIndex = column[MIDDLE_ROW]!;
    streak = cardIndex === last ? streak + 1 : 1;
    if (streak > best) { best = streak; matched = cardIndex; }
    last = cardIndex;
  }
  return matched === undefined ? 'No match on the middle row.'
    : best + ' in a row! Demo prize: ' + getCard(REEL_CARDS[matched]!).name + '.';
}

/** Show the whole 3×3 board, with a visible middle-row payline. */
function CardGridDemo({ singlePlay }: { singlePlay: boolean }) {
  const [board,setBoard] = useState(() => cardBoard((column,row) => (column + 2 * row) % REEL_CARDS.length));
  const [previous,setPrevious] = useState<number[][]>();
  const [moving,setMoving] = useState(false);
  const [result,setResult] = useState('');
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const spin = () => {
    if (timer.current !== undefined || (singlePlay && result)) return;
    const next = cardBoard(samplePrize);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setPrevious(reduced ? undefined : board);
    setBoard(next);
    setMoving(true);
    setResult('');
    timer.current = window.setTimeout(() => {
      timer.current = undefined;
      setPrevious(undefined);
      setMoving(false);
      setResult(cardGridResult(next));
    }, reduced ? 30 : 4250);
  };
  return <section className="demo-table demo-grid-table" aria-label="3×3 Card Slot Machine">
    <header className="demo-table-heading"><span>{singlePlay ? "Greed’s Gaming Hall" : "Free demo"}</span><h1>3×3 Card Slot Machine</h1>
      <p>Match all three cards on the highlighted middle row.</p>
    </header>
    <div className="demo-table-actions">
      <button type="button" onClick={spin} disabled={moving || (singlePlay && Boolean(result))}>{moving ? 'Spinning…' : result ? singlePlay ? 'Ticket used' : 'Spin again' : 'Spin 3×3'}</button>
      <p role="status">{result || 'Prizes are for this preview only.'}</p>
    </div>
    <div className="demo-card-grid-scroll" tabIndex={0} aria-label="Scrollable 3 by 3 board">
      <div className="demo-card-grid">
        {board.map((column,index) => <div key={index} className="demo-card-grid-reel">
          <div className="demo-card-grid-strip" data-moving={previous ? true : undefined}
            style={{animationDuration: (3150 + 125 * index) + 'ms'}} inert>
            {[...(previous?.[index] ?? []), ...column].map((entry,row) =>
              <div key={row} className="demo-card-grid-cell"><CardView cardId={REEL_CARDS[entry]!} size="offer" isPreview/></div>)}
          </div>
        </div>)}
        <span className="demo-card-grid-payline" aria-hidden="true"/>
      </div>
    </div>
    <p className="demo-grid-help">Gold border = middle-row payline</p>
  </section>;
}

/** Preview art is drawn from the actual demo rather than an unrelated scene. */
export function EventDemoThumb({ kind }: { kind: EventDemo }) {
  if (kind === 'card-altar') return <div className="demo-thumb placement-thumb" aria-hidden="true"><AltarSigil/></div>;
  return <div className="demo-thumb" aria-hidden="true">{kind === 'wheel' ? <FortuneWheel angle={-18}/> : kind === 'coin' ? <FortuneCoin/> : kind === 'card-reels' || kind === 'card-grid' ? <CardReels values={[0,2,5]}/> : <FortuneReels/>}</div>;
}

/** Run a free Dev-only spin, cancelling timers if this preview is closed. */
export function EventMiniGame({ kind, singlePlay = false }: { kind: EventDemo; singlePlay?: boolean }) {
  return kind === 'card-altar' ? <CardPlacementDemo/> : kind === 'coin' ? <CoinFlipDemo/> : kind === 'card-grid' ? <CardGridDemo singlePlay={singlePlay}/> : <SpinDemo kind={kind} singlePlay={singlePlay}/>;
}

/** Share the spin lifecycle between the wheel and the matching reels. */
function SpinDemo({ kind, singlePlay }: { kind: 'wheel' | 'reels' | 'card-reels'; singlePlay: boolean }) {
  const [moving,setMoving] = useState(false);
  const [angle,setAngle] = useState(0);
  const [reels,setReels] = useState([0,2,4]);
  const [previous,setPrevious] = useState(reels);
  const [result,setResult] = useState('');
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const wheel = kind === 'wheel';
  const cardReels = kind === 'card-reels';
  const title = wheel ? 'Wheel of Fortune' : cardReels ? 'Card Slot Machine' : 'Three-Reel Slot Machine';
  const spin = () => {
    if (timer.current !== undefined || (singlePlay && result)) return;
    setResult('');
    setMoving(true);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const values = Array.from({length:wheel ? 1 : REEL_COUNT}, samplePrize);
    const prize = prizes[values[0]!]!;
    if (wheel) {
      const target = (360 - values[0]! * 60) % 360;
      setAngle(current => current + 1800 + (360 + target - current % 360) % 360);
    } else {
      setPrevious(reels);
      setReels(values);
    }
    timer.current = window.setTimeout(() => {
      timer.current = undefined;
      setMoving(false);
      const matches = new Set(values).size;
      const imbueMatch = values.filter(value => !prizes[value]!.mark).length >= 2;
      const pair = values.find(value => values.filter(candidate => candidate === value).length >= 2);
      setResult(cardReels
        ? pair === undefined ? 'No matching cards this time.'
          : (matches === 1 ? 'Three of a kind! ' : 'A pair! ') + 'Demo prize: ' + getCard(REEL_CARDS[pair]!).name + '.'
        : wheel ? 'You won ' + prize.reward + '.' : imbueMatch ? 'Imbue Card match. You won a demo Imbue Card!' : matches === 1
        ? 'Three of a kind. You won a demo treasure chest!' : matches === 2
          ? 'A pair. You won 15 demo gold!' : 'No match this time.');
    },reduced ? 30 : wheel ? 4450 : cardReels ? 3650 : 2750);
  };
  return <section className="demo-table" aria-label={title}>
    <header className="demo-table-heading">
      <span>{singlePlay ? "Greed’s Gaming Hall" : "Free demo"}</span>
      <h1>{title}</h1>
      <p>{wheel ? 'Spin the wheel and see where the pointer lands.' : cardReels ? 'Match two or three cards to win a demo copy.' : 'Match two or three symbols to win a demo prize.'}</p>
    </header>
    {wheel ? <FortuneWheel angle={angle}/> : cardReels ? <CardReels values={reels} previous={previous} moving={moving}/> : <FortuneReels reels={reels} previous={previous} moving={moving}/>}
    <div className="demo-table-actions">
      <button type="button" onClick={spin} disabled={moving || (singlePlay && Boolean(result))}>{moving ? 'Spinning…' : result ? singlePlay ? 'Ticket used' : 'Spin again' : wheel ? singlePlay ? 'Spin the wheel' : 'Spin free' : 'Spin reels'}</button>
      <p role="status">{result || 'Prizes are for this preview only.'}</p>
    </div>
  </section>;
}
