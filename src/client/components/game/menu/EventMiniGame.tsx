import { useEffect, useId, useRef, useState } from 'react';
import { Button } from '../../ui/Button';
import { FortuneIcon } from './FortuneIcon';
import { FortuneRewardReveal, fortuneVisual, type FortuneVisual } from './FortuneRewardReveal';
import { EventRuleText } from '../EventRuleText';
import { FortuneSlip } from './FortuneSlip';
import { FORTUNE_REWARDS as prizes, FORTUNE_SECTOR, FORTUNE_PREVIEW_HP, resolveFortuneSpin, fortuneHealthAfter } from './fortuneRewards';
import { GRID_PRIZES, GRID_STOP_TIMES, GRID_STRIP_FILL, fortuneGrid, fortuneGridPrize } from './fortuneGrid';
import { CardArtwork, CardView } from '../CardView';
import { getCard, type CardId } from '../../../../shared/game/cards';
import './eventMiniGames.css';
import { CardPlacementDemo } from './CardPlacementDemo';
import { AltarSigil } from '../AltarSigil';

export type EventDemo = 'wheel' | 'reels' | 'coin' | 'card-reels' | 'card-grid' | 'card-altar';
const REEL_COUNT = 3;
type Wager = { price: number; affordable: boolean; onSpin: () => boolean; onCoins: (amount: number) => void };

function spinLabel(moving: boolean, hasResult: boolean, wager?: Wager) {
  if (moving) return 'Spinning…';
  if (!wager) return hasResult ? 'Spin again' : 'Spin';
  if (!wager.affordable) return 'Need ' + wager.price + ' coins';
  return wager.price === 0 ? 'Spin free' : 'Spin · ' + wager.price + ' coins';
}

/** Choose a display-only outcome. No run RNG or saved game is consulted. */
const samplePrize = () => Math.floor(Math.random() * prizes.length);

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
      {prizes.map((prize,index) => <g key={prize.name} transform={'rotate(' + index * FORTUNE_SECTOR + ' 110 110)'}>
        <path d="M110 110 L61 25.13 A98 98 0 0 1 159 25.13 Z" fill={prize.color} stroke="#edc287" strokeWidth="1.4"/>
        <FortuneIcon x={91} y={33} size={38} kind={prize.kind === 'hazard' ? 'blank' : prize.kind} />
      </g>)}
      <circle cx="110" cy="110" r="100" fill="none" stroke="#e0b570" strokeWidth="7"/>
      <circle cx="110" cy="110" r="106" fill="none" stroke="#7b4d2a" strokeWidth="2"/>
      {prizes.map((prize,index) => <circle key={prize.name} cx="110" cy="10" r="2.5" fill="#fff0ba" transform={'rotate(' + (index * FORTUNE_SECTOR + FORTUNE_SECTOR / 2) + ' 110 110)'}/>)}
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
      return <div className="demo-reel" key={index} data-moving={moving}
        aria-label={'Reel ' + (index+1) + ': ' + (moving ? 'spinning' : prize.name)}>
        <div className="demo-symbol-strip" aria-hidden="true">{strip.map((entry,position) => {
          const item = prizes[entry]!;
          return <div className="demo-reel-face" key={position} data-symbol={item.kind}>
            <strong><FortuneIcon kind={item.kind} /></strong><span>{item.name}</span>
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

/** Only the landing cells get a rare-or-better card; the strip shows art, not rules. */
function CardGridDemo({ singlePlay, wager }: { singlePlay: boolean; wager?: Wager }) {
  const helpId = useId();
  const [helpOpen,setHelpOpen] = useState(false);
  const [board,setBoard] = useState(() => fortuneGrid((column,row) => (column + 2 * row) % GRID_PRIZES.length));
  const [strips,setStrips] = useState<number[][]>();
  const [moving,setMoving] = useState(false);
  const [result,setResult] = useState<{ card?: CardId }>();
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  function spin() {
    if (timer.current !== undefined || (singlePlay && result) || (wager && !wager.onSpin())) return;
    const next = fortuneGrid(() => Math.floor(Math.random() * GRID_PRIZES.length));
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setStrips(reduced ? undefined : next.map((column,i) => [
      ...board[i]!, ...Array.from({ length: GRID_STRIP_FILL }, () => Math.floor(Math.random() * GRID_PRIZES.length)), ...column,
    ]));
    setBoard(next);
    setMoving(true);
    setResult(undefined);
    timer.current = window.setTimeout(() => {
      timer.current = undefined;
      setStrips(undefined);
      setMoving(false);
      const card = fortuneGridPrize(next);
      setResult(card ? { card } : {});
    }, reduced ? 30 : GRID_STOP_TIMES.at(-1)! + 80);
  }

  return <section className="demo-table event-prototype fortune-stage demo-grid-table" aria-label="3x3 Card Slot Machine">
    <header className="demo-table-heading fortune-grid-title">
      <h1>3×3 Card Slot Machine</h1>
      <div className="fortune-grid-help" onKeyDown={event => {
        if (event.key === 'Escape' && helpOpen) { event.preventDefault(); event.stopPropagation(); setHelpOpen(false); }
      }}>
        <button type="button" aria-label="How to play" aria-expanded={helpOpen} aria-controls={helpId}
          onClick={() => setHelpOpen(open => !open)}>i</button>
        {helpOpen && <p id={helpId} className="fortune-grid-help-panel">Match all three cards on the gold middle row. <EventRuleText text="Wins reveal a Rare, Epic, or Legendary Imbue."/> This demo does not add cards to your collection.</p>}
      </div>
    </header>
    <p className="fortune-grid-flavour">Greed oils the gears with candle wax. Something inside is hungry.</p>
    <div className="fortune-machine fortune-grid-machine" data-reveal={!!result?.card || undefined}>
      <div className="demo-card-grid-scroll" data-spinning={moving || undefined} aria-hidden="true">
        <div className="demo-card-grid">
          {board.map((column,index) => <div key={index} className="demo-card-grid-reel">
            <div className="demo-card-grid-strip" data-moving={!!strips || undefined}
              style={{animationDuration: GRID_STOP_TIMES[index] + 'ms'}} inert>
              {(strips?.[index] ?? column).map((entry,row) => {
                const card = GRID_PRIZES[entry]!;
                return <div key={row} className="demo-card-grid-cell">
                  <div className="fortune-grid-tile" data-tier={getCard(card).rarity}><CardArtwork cardId={card} showGlyph={false}/></div>
                </div>;
              })}
            </div>
          </div>)}
          <span className="demo-card-grid-payline" data-match={!!result?.card || undefined}/>
        </div>
      </div>
      {result?.card && <FortuneRewardReveal result={{ kind: 'card', card: result.card }} />}
    </div>
    {result && !result.card && <p className="fortune-grid-flavour" role="status">The cabinet swallows its grin.</p>}
    {(!singlePlay || !result) && <Button variant="menuPrimary" disabled={moving || wager?.affordable === false} onClick={spin}><EventRuleText text={spinLabel(moving, !!result, wager)}/></Button>}
  </section>;
}

/** Preview art is drawn from the actual demo rather than an unrelated scene. */
export function EventDemoThumb({ kind }: { kind: EventDemo }) {
  if (kind === 'card-altar') return <div className="demo-thumb placement-thumb" aria-hidden="true"><AltarSigil/></div>;
  return <div className="demo-thumb" aria-hidden="true">{kind === 'wheel' ? <FortuneWheel angle={-18}/> : kind === 'coin' ? <FortuneCoin/> : kind === 'card-reels' || kind === 'card-grid' ? <CardReels values={[0,2,5]}/> : <FortuneReels/>}</div>;
}

/** Run a free Dev-only spin, cancelling timers if this preview is closed. */
export function EventMiniGame({ kind, singlePlay = false, wager }: { kind: EventDemo; singlePlay?: boolean; wager?: Wager }) {
  return kind === 'card-altar' ? <CardPlacementDemo/> : kind === 'coin' ? <CoinFlipDemo/> : kind === 'card-grid' ? <CardGridDemo singlePlay={singlePlay} {...(wager && { wager })}/> : <SpinDemo kind={kind} singlePlay={singlePlay} {...(wager && { wager })}/>;
}

/** Share the spin lifecycle between the wheel and the matching reels. */
function SpinDemo({ kind, singlePlay, wager }: { kind: 'wheel' | 'reels' | 'card-reels'; singlePlay: boolean; wager?: Wager }) {
  const [moving,setMoving] = useState(false);
  const [angle,setAngle] = useState(0);
  const [reels,setReels] = useState([0,2,4]);
  const [previous,setPrevious] = useState(reels);
  const [result,setResult] = useState<{ text: string; tone: 'quiet' | 'win' | 'loss'; visual?: FortuneVisual }>();
  const [hp,setHp] = useState(FORTUNE_PREVIEW_HP);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const wheel = kind === 'wheel';
  const cardReels = kind === 'card-reels';
  const title = wheel ? 'Wheel of Fortune' : cardReels ? 'Card Slot Machine' : 'Three-Reel Slot Machine';
  const spin = () => {
    if (timer.current !== undefined || (singlePlay && result) || hp === 0 || (wager && !wager.onSpin())) return;
    setResult(undefined);
    setMoving(true);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const values = Array.from({length:wheel ? 1 : REEL_COUNT}, samplePrize);
    if (wheel) {
      const target = (360 - values[0]! * FORTUNE_SECTOR) % 360;
      setAngle(current => current + 1800 + (360 + target - current % 360) % 360);
    } else {
      setPrevious(reels);
      setReels(values);
    }
    timer.current = window.setTimeout(() => {
      timer.current = undefined;
      setMoving(false);
      if (cardReels) {
        const pair = values.find(value => values.filter(candidate => candidate === value).length >= 2);
        setResult(pair === undefined ? { tone: 'quiet', text: 'The cards turn their backs.' }
          : { tone: 'win', text: getCard(REEL_CARDS[pair]!).name + ' falls into your hand.', visual: { kind: 'card', card: REEL_CARDS[pair]! } });
        return;
      }
      const reward = resolveFortuneSpin(wheel ? 'wheel' : 'reels', values);
      setHp(current => fortuneHealthAfter(current, reward));
      if (reward?.kind === 'gold') wager?.onCoins(wheel ? reward.wheelAmount : reward.amount);
      const tone = !reward ? 'quiet' : reward.kind === 'hazard' || reward.kind === 'curse' ? 'loss' : 'win';
      setResult({ tone, text: reward?.fortune ?? 'The house keeps its silence.', ...(reward && { visual: fortuneVisual(reward, wheel, hp) }) });
    },reduced ? 30 : wheel ? 4450 : cardReels ? 3650 : 2750);
  };
  return <section className="demo-table event-prototype fortune-stage" aria-label={title} data-game={kind}>
    <header className="demo-table-heading"><h1>{title}</h1></header>
    {kind === 'reels' && <p className="fortune-health" aria-label={'Preview health: ' + hp + ' of ' + FORTUNE_PREVIEW_HP}><EventRuleText text={hp + ' / ' + FORTUNE_PREVIEW_HP + ' HP'}/></p>}
    <div className="fortune-machine" data-reveal={!!result?.visual || undefined} data-win={result?.tone === 'win' || undefined}>
      {wheel ? <FortuneWheel angle={angle}/> : cardReels
        ? <CardReels values={reels} previous={previous} moving={moving}/>
        : <FortuneReels reels={reels} previous={previous} moving={moving}/>}
      {result?.visual && <FortuneRewardReveal result={result.visual} />}
    </div>
    {result && <FortuneSlip text={result.text} tone={result.tone}/>}
    {(!singlePlay || !result) && hp > 0 &&
      <Button variant="menuPrimary" onClick={spin} disabled={moving || wager?.affordable === false}><EventRuleText text={spinLabel(moving, !!result, wager)}/></Button>}
  </section>;
}
