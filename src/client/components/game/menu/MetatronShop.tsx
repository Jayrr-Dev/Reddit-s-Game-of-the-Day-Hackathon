import { useEffect, useId, useRef, useState, type RefObject } from 'react';
import { REALM_APPLE, type ShopApple } from '../../../../shared/game/items';
import { type AppleQuestStage, type AppleQuestStatus, type ShopOffer } from '../../../../shared/game/ringShop';
import { metatronBackdropUrl as shopFrame } from './metatronBackdrop';
import { METATRON_ANGEL_LORE } from '../../../content/metatronAngelLore';
import { APPLE_QUEST_COMPLETE, QUEST_ASK, QUEST_DIALOGUE, REALM_QUEST_COMPLETE } from '../../../content/metatronQuestDialogue';
import { playSound } from '../../../lib/gameAudio';
import { Button } from '../../ui/Button';
import { MenuBackButton } from '../../ui/MenuBackButton';
import { SpeechBubble } from '../../ui/SpeechBubble';
import { SPEECH_EXIT_MS, TypedSpeechText, typedSpeechDuration } from '../../ui/TypedSpeechText';
import { RingCounter } from './RingCounter';
import { ShopHeading } from './ShopChrome';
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

const APPLE_QUEST_LINE = QUEST_ASK.offered;
const REALM_QUEST_LINE = QUEST_ASK.realm;
const FIRST_QUEST_AFTER = 'The whole reliquary smells of an orchard. I had forgotten what a room could be.';
const BOTH_QUESTS_AFTER = 'Some days I miss the light. Most days I miss the fruit. Thou hast made one of those days easier.';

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
  "Mikhael weighed the sin. He never put the sinner on the scales.",
  "When Mikhael called a witness, the pyre was already lit.",
  "Mikhael always asked for last words. I never heard him wait for them.",
  "I once asked Mikhael what mercy cost. He asked why I thought I could afford it.",
  "I sold a ring with two names inside. Heaven had scratched out only one.",
  "There is a crack in the eastern gate. Two voices found it before the masons did.",
  "Mind the wax on that letter. The seal is Heaven's. The thumbprint is not.",
  "The choir left one name out of the hymn. I can still hear where it should go.",
  "I was told to burn the letters unread. An odd command from men who knew them by heart.",
  "Some prayers are answered at the wrong window. That is why they barred the windows.",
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
        <g className="metatron-idle-feathers"><image href={shopFrame} {...frame} /></g>
      </g>
      <g mask={`url(#${id}-head)`}>
        <g className="metatron-idle-head"><image href={shopFrame} {...frame} /></g>
      </g>
    </svg>
  );
}

/** Fade each letter without letting a word break across lines. Then dismiss the bubble. */
function ShopSpeech({ text, isReply, lastVoice, excited, onContinue, actionLabel = 'Continue' }: { text: string; isReply: boolean; lastVoice: RefObject<MetatronVoice | undefined>; excited: boolean; onContinue?: (() => void) | undefined; actionLabel?: 'Continue' | 'Confirm' }) {
  const [leaving, setLeaving] = useState(false);
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const typeMs = reducedMotion ? 0 : typedSpeechDuration(text);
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
    const fade = onContinue ? undefined : window.setTimeout(() => setLeaving(true), readMs);
    const remove = onContinue ? undefined : window.setTimeout(() => setHidden(true), readMs + SPEECH_EXIT_MS);
    return () => { window.clearTimeout(voice); window.clearTimeout(fade); window.clearTimeout(remove); stopVoice?.(); };
  }, [text, lastVoice, excited, onContinue]);
  if (hidden) return null;
  return <SpeechBubble className="metatron-greeting" tail="right" data-purchase={isReply || undefined} data-speech-leaving={leaving || undefined} aria-label={text} aria-hidden={leaving || undefined}>
    <TypedSpeechText text={text} accessible={false} />
    {onContinue && <Button variant="menu" className="metatron-quest-continue" onClick={onContinue}>{actionLabel}</Button>}
  </SpeechBubble>;
}

export const MetatronShop = ({ onClose }: { onClose: () => void }) => {
  const lastVoice = useRef<MetatronVoice>(undefined);
  const lastLegendaryLine = useRef<string>(undefined);
  const [greeting] = useState(() => GREETINGS[Math.floor(Math.random() * GREETINGS.length)]);
  const [entryQuest, setEntryQuest] = useState<AppleQuestStatus>();
  const [questDialogue, setQuestDialogue] = useState<{ stage: AppleQuestStage; beat: number }>();
  const [line, setLine] = useState<number | null>(null);
  const [reaction, setReaction] = useState<{ serial: number; appleLine?: string; saleLine?: string }>({ serial: 0 });
  const [buying, setBuying] = useState(false);
  const [idleLore] = useState(shuffleIdleLore);
  const [idleCount, setIdleCount] = useState(0);
  const [showWait, setShowWait] = useState(false);
  const [greetingReady, setGreetingReady] = useState(false);
  const [scene, setScene] = useState<'loading' | 'ready' | 'unavailable'>('loading');
  useEffect(() => {
    const timer = window.setTimeout(() => setGreetingReady(true), GREETING_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (buying || questDialogue || idleCount >= idleLore.length) return;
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
  }, [buying, questDialogue, reaction.serial, idleCount, idleLore.length]);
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
  function previewQuest(stage?: AppleQuestStage) {
    setQuestDialogue(stage ? { stage, beat: 0 } : undefined);
    setShowWait(false);
    setReaction(previous => ({ serial: previous.serial + 1 }));
  }
  function startQuestOffer(stage: AppleQuestStage) {
    setEntryQuest(stage);
    previewQuest(stage);
  }
  function advanceQuestDialogue() {
    if (!questDialogue) return;
    const { stage, beat } = questDialogue;
    const isLastBeat = beat >= QUEST_DIALOGUE[stage].length - 1;
    setQuestDialogue(isLastBeat ? undefined : { stage, beat: beat + 1 });
    setReaction(previous => ({ serial: previous.serial + 1, ...(isLastBeat && { saleLine: '' }) }));
  }
  function thankForQuest(stage: AppleQuestStage) {
    setQuestDialogue(undefined);
    setEntryQuest(stage === 'realm' ? 'completed' : 'first-completed');
    setShowWait(false);
    setReaction(previous => ({ serial: previous.serial + 1, appleLine: stage === 'realm' ? REALM_QUEST_COMPLETE : APPLE_QUEST_COMPLETE }));
  }
  const speech = questDialogue ? QUEST_DIALOGUE[questDialogue.stage][questDialogue.beat] : showWait ? idleLore[idleCount - 1] :
    reaction.appleLine ?? reaction.saleLine ?? (line === null ? entryQuest === 'offered' ? APPLE_QUEST_LINE : entryQuest === 'realm' ? REALM_QUEST_LINE : entryQuest === 'first-completed' ? FIRST_QUEST_AFTER : entryQuest === 'completed' ? BOTH_QUESTS_AFTER : greeting : SALE_LINES[line]);
  return (
  <section
    role="dialog"
    aria-label="Shop"
    className="metatron-shop absolute inset-0 z-40 isolate flex flex-col justify-between overflow-hidden bg-[#17121e] p-3 animate-rise motion-reduce:animate-none sm:p-4"
  >
    <div className="metatron-scene-layer">
      <div className="metatron-scene-frame">
        <div className="metatron-scene-art" data-scene-state={scene}>
          <img
            src={shopFrame}
            fetchPriority="high"
            loading="eager"
            decoding="async"
            onLoad={() => setScene('ready')}
            onError={() => setScene('unavailable')}
            alt="Metatron the Fallen Angel at a tall counter in a candlelit reliquary"
            width={SCENE_WIDTH}
            height={SCENE_HEIGHT}
            className="metatron-scene-painting absolute inset-0 -z-10 h-full w-full object-contain"
          />
          {scene === 'ready' && <><MetatronIdle key={reaction.serial} />
          <div className="metatron-candlelight motion-reduce:hidden" aria-hidden="true">
            {SHOP_CANDLES.map(([x, y], index) => (
              <span key={x} style={{ left: x + '%', top: y + '%', animationDelay: (index * -.43) + 's' }} />
            ))}
          </div></>}
        </div>
        {!buying && !!speech && ((scene !== 'loading' && greetingReady) || reaction.serial > 0 || showWait) && <ShopSpeech key={showWait ? 'wait-' + idleCount : reaction.serial + ':' + (entryQuest ?? '')} isReply={reaction.serial > 0 || showWait} text={speech ?? ''} lastVoice={lastVoice} excited={!questDialogue && !showWait && !!reaction.appleLine} onContinue={questDialogue ? advanceQuestDialogue : undefined} actionLabel={questDialogue && questDialogue.beat >= QUEST_DIALOGUE[questDialogue.stage].length - 1 ? 'Confirm' : 'Continue'} />}
      </div>
    </div>

    {scene === 'loading' && <div className="metatron-scene-wait" aria-hidden="true">Loading shop art…</div>}

    <MenuBackButton onClick={onClose} disabled={buying} />
    <ShopHeading name="Metatron the Fallen Angel" />

    <RingCounter onSale={greetPurchase} onReroll={greetReroll} onBuyingChange={setBuying} onEntryQuest={setEntryQuest} onQuestComplete={thankForQuest} onQuestOffered={startQuestOffer} />
  </section>
  );
};
