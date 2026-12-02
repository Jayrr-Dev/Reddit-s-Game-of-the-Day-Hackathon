import { useEffect, useId, useRef, useState, type RefObject } from 'react';
import { REALM_APPLE, type ShopApple } from '../../../../shared/game/items';
import type { CarryCard } from '../../../../shared/game/carryCards';
import type { ShopOffer, ShopRingId } from '../../../../shared/game/ringShop';
import shopFrame from '../../../assets/npcs/metatron-shop-cave.webp';
import { METATRON_ANGEL_LORE } from '../../../content/metatronAngelLore';
import { playSound } from '../../../lib/gameAudio';
import { MenuBackButton } from '../../ui/MenuBackButton';
import { SpeechBubble } from '../../ui/SpeechBubble';
import { ProgressiveImg, ProgressiveSvgImage } from '../../ui/ProgressiveImage';
import { RingCounter } from './RingCounter';
import './metatron-shop.css';

const GREETINGS = [
  '...',
  'Hello, Demon.',
  'I crave...',
  'Pity.',
  'You scent of Hell.',
  'Hmm, apples...',
  'Barter?',
  'You reek of Ambition',
  'sup.',
  'Are you a fool?',
  'Ah, the new lord.',
  "How's thy sin?",
] as const;

const LEGENDARY_RING_LINES = [
  'The one ring to rule them all',
  'Hold it to the fire. Some makers write where only flame can read.',
  'If a rider in black asks, thou boughtest a spoon.',
  'An unassuming band. It is always the plain ones that trouble kingdoms.',
  "If it whispers that thou art its rightful keeper, don't answer.",
  'If ever thou must be rid of it, look for the fire that forged it.',
] as const;

const SALE_LINES = [
  'Ah, gold matching ambition.',
  'Thou bringest gold. The world exacts a dearer price.',
  'No ring can tell thee what to reach for.',
  'Even fallen things can still catch the light.',
  'Everything I sell remembers who wore it last.',
  'Keep a coin for the road. Want is rarely satisfied.',
] as const;

const APPLE_THANKS = [
  'An apple! Thou didst remember. There, now thou hast made me smile.',
  'Pray, set it here. A fresh apple! I had all but forgotten the smell.',
  'For me? Keep thy gold a moment. Let me find thee something worth seeing.',
] as const;

const REALM_THANKS = [
  'A Realm Apple! May I? Ah, dry as grave sand. I had missed the taste.',
  'Thou broughtest me a Realm Apple! Wait till thou seest what I kept beneath the cloth.',
  'A little taste of home. Truly, thou hast made my day. Come, see what I set aside.',
] as const;

const IDLE_LORE = [
  'Hell hath no fury like a woman scorned',
  "A pilgrim once called me 'sir.' It seemed a poor reason to interrupt a sale.",
  "Thou standest at the Gateway of Souls. This is the road from Earth. Even the dead stop to browse.",
  'Xaten granted seven mortals eternity. Once a century, he calleth them to account.',
  'For theft from Heaven’s treasury was I cast into Hell. To thy kind I sell what I stole.',
  'Thinkest thou I count gold for pleasure? A little more, and I shall buy my freedom.',
  'Seven hundred years the old lord held his seat. Xaten owed him not a day more.',
  "Not so much as one stolen coin may go back with me. Heaven was most particular on that point.",
  "My greatest treasure? The key to Heaven's treasury. The last thing I shall part with.",
] as const;
const FIRST_IDLE_MS = 25_000;
const NEXT_IDLE_MS = 42_000;
const GREETING_DELAY_MS = 2000;
const LETTER_START_MS = 200;
const LETTER_STEP_MS = 42;
const LETTER_FADE_MS = 220;
const METATRON_VOICES = ['metatronBreath', 'metatronMurmur', 'metatronUndertone'] as const;
type MetatronVoice = (typeof METATRON_VOICES)[number];

/** Draw each memory at most once per shop visit. */
function shuffleIdleLore() {
  const lines: string[] = [...IDLE_LORE, ...Object.values(METATRON_ANGEL_LORE)];
  for (let i = lines.length - 1; i > 0; i--) {
    const other = Math.floor(Math.random() * (i + 1));
    [lines[i], lines[other]] = [lines[other]!, lines[i]!];
  }
  return lines;
}

const SCENE_WIDTH = 1200;
const SCENE_HEIGHT = 675;
/** Candle flame positions in the new cave painting, in scene percent. */
const SHOP_CANDLES = [[14, 43], [10.8, 65], [20.6, 55.6], [84.9, 50.8], [93.3, 64.4]] as const;

/** Animate only the feathers and skull inside the approved painting. */
function MetatronIdle() {
  const id = useId();
  const frame = { width: SCENE_WIDTH, height: SCENE_HEIGHT };
  const region = { x: 0, y: 0, ...frame, maskUnits: 'userSpaceOnUse' };
  return (
    <svg className="metatron-idle pointer-events-none absolute inset-0 -z-10 h-full w-full"
      viewBox={`0 0 ${SCENE_WIDTH} ${SCENE_HEIGHT}`} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <defs>
        <radialGradient id={`${id}-soft-edge`}>
          <stop offset=".54" stopColor="white" />
          <stop offset="1" stopColor="black" />
        </radialGradient>
        <mask id={`${id}-head`} {...region}>
          <ellipse cx="600" cy="178" rx="155" ry="124" fill={`url(#${id}-soft-edge)`} />
        </mask>
        <mask id={`${id}-feathers`} {...region}>
          <ellipse cx="487" cy="298" rx="58" ry="75" fill={`url(#${id}-soft-edge)`} />
          <ellipse cx="713" cy="298" rx="58" ry="75" fill={`url(#${id}-soft-edge)`} />
        </mask>
      </defs>
      <g mask={`url(#${id}-feathers)`}>
        <g className="metatron-idle-feathers"><ProgressiveSvgImage href={shopFrame} {...frame} /></g>
      </g>
      <g mask={`url(#${id}-head)`}>
        <g className="metatron-idle-head"><ProgressiveSvgImage href={shopFrame} {...frame} /></g>
      </g>
    </svg>
  );
}

/** Fade each letter without letting a word break across lines. Then dismiss the bubble. */
function ShopSpeech({ text, isReply, lastVoice, excited }: { text: string; isReply: boolean; lastVoice: RefObject<MetatronVoice | undefined>; excited: boolean }) {
  const [leaving, setLeaving] = useState(false);
  const [hidden, setHidden] = useState(false);
  let index = 0;
  useEffect(() => {
    const characters = text.replace(/\s/g, '').length;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const typeMs = reducedMotion ? 0 : LETTER_START_MS + Math.max(0, characters - 1) * LETTER_STEP_MS + LETTER_FADE_MS;
    const readMs = typeMs + (text.length >= 65 ? 8400 : 6800);
    let stopVoice: (() => void) | undefined;
    const voice = window.setTimeout(() => {
      if (text === '...') return;
      if (excited) {
        stopVoice = playSound('metatronDelight', .96 + Math.random() * .16, .74 + Math.random() * .12);
        return;
      }
      const short = text.length < 24;
      const takes = (short ? METATRON_VOICES.slice(0, 2) : METATRON_VOICES).filter(take => take !== lastVoice.current);
      const take = takes[Math.floor(Math.random() * takes.length)]!;
      const rate = (short ? 1.04 : .95) + (Math.random() - .5) * .18;
      const gain = .49 + Math.random() * .15;
      lastVoice.current = take;
      stopVoice = playSound(take, rate, gain);
    }, 220);
    const fade = window.setTimeout(() => setLeaving(true), readMs);
    const remove = window.setTimeout(() => setHidden(true), readMs + 360);
    return () => { window.clearTimeout(voice); window.clearTimeout(fade); window.clearTimeout(remove); stopVoice?.(); };
  }, [text, lastVoice, excited]);
  if (hidden) return null;
  return <SpeechBubble className="metatron-greeting" data-purchase={isReply || undefined} data-leaving={leaving || undefined} aria-label={text} aria-hidden={leaving || undefined}>
    <span aria-hidden="true">{text.split(/(\s+)/).map((word, position) => /^\s+$/.test(word) ? word : <span key={position} className="metatron-word">
      {Array.from(word, (letter, local) => <span key={local} className="metatron-letter" style={{ animationDelay: LETTER_START_MS + index++ * LETTER_STEP_MS + 'ms' }}>{letter}</span>)}
    </span>)}</span>
  </SpeechBubble>;
}

export const MetatronShop = ({ onClose, onTestInventory }: { onClose: () => void; onTestInventory?: (items: ShopRingId[], visit: string, carry: CarryCard[]) => void }) => {
  const lastVoice = useRef<MetatronVoice>(undefined);
  const lastLegendaryLine = useRef<string>(undefined);
  const [greeting] = useState(() => GREETINGS[Math.floor(Math.random() * GREETINGS.length)]);
  const [line, setLine] = useState<number | null>(null);
  const [reaction, setReaction] = useState<{ serial: number; appleLine?: string; saleLine?: string }>({ serial: 0 });
  const [buying, setBuying] = useState(false);
  const [idleLore] = useState(shuffleIdleLore);
  const [idleCount, setIdleCount] = useState(0);
  const [showWait, setShowWait] = useState(false);
  const [greetingReady, setGreetingReady] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setGreetingReady(true), GREETING_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (buying || idleCount >= idleLore.length) return;
    let timer: number | undefined;
    const schedule = () => {
      window.clearTimeout(timer);
      if (document.hidden) return;
      timer = window.setTimeout(() => {
        setIdleCount(count => count + 1);
        setShowWait(true);
      }, idleCount === 0 ? FIRST_IDLE_MS : NEXT_IDLE_MS);
    };
    schedule();
    document.addEventListener('pointerdown', schedule);
    document.addEventListener('keydown', schedule);
    document.addEventListener('visibilitychange', schedule);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('pointerdown', schedule);
      document.removeEventListener('keydown', schedule);
      document.removeEventListener('visibilitychange', schedule);
    };
  }, [buying, reaction.serial, idleCount, idleLore.length]);
  function greetPurchase(purchase?: Pick<ShopOffer, 'slot' | 'rarity'>) {
    const legendaryRing = purchase?.slot === 'ring' && purchase.rarity === 'Legendary';
    setShowWait(false);
    if (legendaryRing) {
      const options = LEGENDARY_RING_LINES.filter(text => text !== lastLegendaryLine.current);
      const saleLine = options[Math.floor(Math.random() * options.length)]!;
      lastLegendaryLine.current = saleLine;
      setReaction(previous => ({ serial: previous.serial + 1, saleLine }));
      return;
    }
    setReaction(previous => ({ serial: previous.serial + 1 }));
    const roll = Math.random();
    setLine(previous => previous === null ? Math.floor(roll * SALE_LINES.length) :
      (previous + 1 + Math.floor(roll * (SALE_LINES.length - 1))) % SALE_LINES.length);
  }
  function greetReroll(apple: ShopApple) {
    setShowWait(false);
    const pool = apple === REALM_APPLE ? REALM_THANKS : APPLE_THANKS;
    const roll = Math.random();
    setReaction(previous => {
      const lines = pool.filter(text => text !== previous.appleLine);
      return { serial: previous.serial + 1, appleLine: lines[Math.floor(roll * lines.length)]! };
    });
  }
  const speech = showWait ? idleLore[idleCount - 1] :
    reaction.appleLine ?? reaction.saleLine ?? (line === null ? greeting : SALE_LINES[line]);
  return (
  <section
    role="dialog"
    aria-label="Shop"
    className="absolute inset-0 z-40 isolate flex flex-col justify-between overflow-hidden bg-[#17121e] p-3 animate-rise motion-reduce:animate-none sm:p-4"
  >
    <div className="metatron-scene-layer">
      <ProgressiveImg src={shopFrame} className="metatron-scene-fill" alt="" />
      <div className="metatron-scene-frame">
        <div className="metatron-scene-art">
          <ProgressiveImg
            src={shopFrame}
            alt="Metatron the Fallen Angel at a tall counter in a candlelit reliquary"
            width={SCENE_WIDTH}
            height={SCENE_HEIGHT}
            className="absolute inset-0 -z-10 h-full w-full object-contain"
          />
          <MetatronIdle key={reaction.serial} />
          <div className="metatron-candlelight motion-reduce:hidden" aria-hidden="true">
            {SHOP_CANDLES.map(([x, y], index) => (
              <span key={x} style={{ left: x + '%', top: y + '%', animationDelay: (index * -.43) + 's' }} />
            ))}
          </div>
        </div>
        {!buying && (greetingReady || reaction.serial > 0 || showWait) && <ShopSpeech key={showWait ? 'wait-' + idleCount : reaction.serial} isReply={reaction.serial > 0 || showWait} text={speech ?? ''} lastVoice={lastVoice} excited={!showWait && !!reaction.appleLine} />}
      </div>
      <MetatronCaveFrame />
    </div>

    <MenuBackButton onClick={onClose} disabled={buying} />
    <header className="metatron-shop-heading w-fit self-end rounded-md bg-[#17111d]/90 px-3 py-2 text-right">
      <h2 className="font-display text-sm font-black uppercase tracking-widest text-accent">
        Shop
      </h2>
      <p className="text-xs text-ink">Metatron the Fallen Angel</p>
    </header>

    <RingCounter onSale={greetPurchase} onReroll={greetReroll} onBuyingChange={setBuying} {...(onTestInventory && { onTestInventory })} />
  </section>
  );
};

/** Keep the cave mouth independent of the painting so only the rocks stretch. */
function MetatronCaveFrame() {
  return (
    <svg className="metatron-cave-frame" viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden="true">
      <path className="metatron-cave-edge" fillRule="evenodd" d="M0 0H1000V600H0Z M83 113 121 91 151 63 202 62 247 42 302 40 363 24 422 29 478 15 545 21 594 13 661 27 722 25 772 41 829 45 868 70 909 85 929 117 955 143 947 188 968 220 957 272 973 321 959 366 966 411 944 449 942 478 912 508 875 519 835 544 778 551 726 569 671 568 608 582 546 574 487 583 422 575 365 582 302 567 246 568 197 551 147 546 107 523 71 512 59 479 39 454 45 417 25 380 38 339 24 302 39 261 29 231 47 198 43 161 67 142Z" />
      <path className="metatron-cave-plane" d="M0 0H242L202 62 151 63 121 91 83 113 67 142 43 161 47 198 29 231 18 174 43 112 80 75 132 47 168 16Z M1000 0H788L829 45 868 70 909 85 929 117 955 143 947 188 968 220 983 170 956 100 923 63 870 45 845 17Z M0 600H229L197 551 147 546 107 523 71 512 59 479 39 454 45 417 25 380 13 445 30 502 68 552 123 571 153 600Z M1000 600H778L835 544 875 519 912 508 942 478 944 449 966 411 982 452 967 500 927 550 873 571 839 600Z" />
      <path className="metatron-cave-facet" d="M0 0H170L132 47 80 75 43 112 18 174 0 186Z M1000 0H845L870 45 923 63 956 100 983 170 1000 210Z M0 600H153L123 571 68 552 30 502 13 445 0 434Z M1000 600H839L873 571 927 550 967 500 982 452 1000 423Z" />
    </svg>
  );
}
