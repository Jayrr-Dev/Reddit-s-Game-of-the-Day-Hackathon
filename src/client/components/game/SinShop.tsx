import { GoldAmount } from './GoldAmount';
import { BLACKSMITH_DIALOGUE_TIMING, BLACKSMITH_IDLE_LINES, blacksmithVisitLine } from '../../../shared/game/sinShopDialogue';
import { EventRuleText } from './EventRuleText';
import { getItem } from '../../../shared/game/items';
import { WorldItemArt } from './WorldItemArt';
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { isActiveCard } from '../../../shared/game/cardAvailability';
import type { SinCurioOffer, SinCurioScene } from '../../../shared/game/sinCurios';
import { FantasyOrnament } from '../ui/FantasyOrnament';
import { SpeechBubble } from '../ui/SpeechBubble';
import { SPEECH_EXIT_MS, TypedSpeechText, typedSpeechDuration } from '../ui/TypedSpeechText';
import { Button } from '../ui/Button';
import { EventOptionIcon } from './EventOptionIcon';
import { CardView } from './CardView';
import { CardZoom, ZoomDialog } from './CardZoom';
import { JewelryInfo } from './JewelryInfo';
import { GoldCoins } from './profileParts';
import { MysteryChest } from './menu/MysteryReveal';
import { ShopBalance, ShopHeading } from './menu/ShopChrome';
import { ShopJewelryArt } from './menu/ShopJewelryArt';
import { SinShopPlaque } from './SinShopPlaque';
import { useSpeechClearOfPlaque } from './useSpeechClearOfPlaque';
import './menu/metatron-shop.css';
import './sinShops.css';

type Merchant = Exclude<SinCurioScene, 'wrath'>;

// The line gets a full reading pause after the last letter has appeared.
const MERCHANT_DIALOGUE_READ_MS = 3200;
const merchantDialogueHold = (line: string, stepMs?: number) =>
  Math.max(5000, typedSpeechDuration(line, stepMs) + MERCHANT_DIALOGUE_READ_MS);

function MerchantGreeting({ line, className, tail, stepMs, managedBySmith, smithLeaving }: {
  line: string; className: string; tail: 'left' | 'right'; stepMs: number | undefined;
  managedBySmith: boolean; smithLeaving: boolean;
}) {
  const [phase, setPhase] = useState<'shown' | 'leaving' | 'hidden'>('shown');
  useEffect(() => {
    // The Blacksmith already has a timed entrance, greeting and idle dialogue.
    if (managedBySmith) return;
    const hold = merchantDialogueHold(line, stepMs);
    const fade = window.setTimeout(() => setPhase('leaving'), hold);
    const retire = window.setTimeout(() => setPhase('hidden'), hold + SPEECH_EXIT_MS);
    return () => {
      window.clearTimeout(fade);
      window.clearTimeout(retire);
    };
  }, [line, managedBySmith, stepMs]);

  if (phase === 'hidden') return null;
  const leaving = smithLeaving || phase === 'leaving';
  return <SpeechBubble className={className} tail={tail} data-speech-leaving={leaving || undefined} aria-hidden={leaving || undefined}>
    <TypedSpeechText text={line} stepMs={stepMs}/>
  </SpeechBubble>;
}

export function sinMerchant(sin: SinCurioScene | undefined) {
  return sin === 'wrath' ? undefined : sin;
}

export function SinShop({ merchant, title, art, offers, gold, smith, smithName, roaming, preview, skin, displayCards, greeting, greetingLines, repeatGreetingFrom, result, children, services, canBuy, onBuy, onLeave, runHeader }: {
  merchant: Merchant; title: string; art: ReactNode; offers: readonly (SinCurioOffer | null)[];
  gold?: number | undefined; skin?: 'caskwright'; displayCards?: boolean; greeting?: string; greetingLines?: readonly string[]; repeatGreetingFrom?: number; smith?: boolean; smithName?: string; roaming?: boolean; preview?: boolean; result?: string | undefined; children?: ReactNode;
  /** Paid services shown under the stock. */
  services?: ReactNode;
  runHeader?: boolean;
  canBuy?: (offer: SinCurioOffer) => boolean; onBuy?: (index: number) => void; onLeave?: (() => void) | undefined;
}) {
  const headingId = useId();
  const [speechBeat, setSpeechBeat] = useState(smith ? -1 : 0);
  const [speechStage, setSpeechStage] = useState<'read' | 'fade'>('read');
  // The smith speaks one line per visit: after it fades, the bubble stays empty (idle remark aside).
  const [smithLine] = useState(() => smith ? blacksmithVisitLine(greetingLines ?? []) : undefined);
  const [impatientLine, setImpatientLine] = useState<string>();
  const idlePromptShown = useRef(false);
  const replayCount = repeatGreetingFrom !== undefined ? (greetingLines?.length ?? 0) - repeatGreetingFrom : 0;
  const speechIndex = repeatGreetingFrom !== undefined && replayCount > 0 && speechBeat >= repeatGreetingFrom
    ? repeatGreetingFrom + (speechBeat - repeatGreetingFrom) % replayCount
    : speechBeat;
  const speechStepMs = smith ? BLACKSMITH_DIALOGUE_TIMING.step : undefined;
  const spokenLine = smith && smithLine ? (speechBeat === 0 ? smithLine : undefined) : greetingLines?.[speechIndex] ?? greeting;
  const visibleSpeech = impatientLine ?? spokenLine;
  useEffect(() => {
    if (smith && speechBeat === -1) {
      const timer = window.setTimeout(() => setSpeechBeat(0), BLACKSMITH_DIALOGUE_TIMING.entry);
      return () => window.clearTimeout(timer);
    }
    if (!spokenLine) return;
    if (smith && smithLine) {
      // Read, fade out, then retire the line for good (beat 1 has no line).
      const delay = speechStage === 'read' ? typedSpeechDuration(spokenLine, speechStepMs) + BLACKSMITH_DIALOGUE_TIMING.read : SPEECH_EXIT_MS;
      const timer = window.setTimeout(() => {
        if (speechStage === 'read') setSpeechStage('fade');
        else {
          setSpeechBeat(1);
          setSpeechStage('read');
        }
      }, delay);
      return () => window.clearTimeout(timer);
    }
    if (!greetingLines || (!replayCount && speechBeat + 1 >= greetingLines.length)) return;
    const timer = window.setTimeout(() => setSpeechBeat(beat => beat + 1), merchantDialogueHold(spokenLine, speechStepMs) + SPEECH_EXIT_MS + 400);
    return () => window.clearTimeout(timer);
  }, [greetingLines, replayCount, smith, smithLine, speechBeat, speechStage, speechStepMs, spokenLine]);

  const sceneRef = useRef<HTMLElement>(null);
  const stockRef = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const scene = sceneRef.current;
    if (!smith || !scene || speechBeat < 1) return;
    let idleTimer: number | undefined;
    let fadeTimer: number | undefined;
    const reset = () => {
      if (idleTimer !== undefined) window.clearTimeout(idleTimer);
      if (fadeTimer !== undefined) window.clearTimeout(fadeTimer);
      setImpatientLine(undefined);
      if (idlePromptShown.current) return;
      idleTimer = window.setTimeout(() => {
        if (document.hidden) return;
        idlePromptShown.current = true;
        const line = BLACKSMITH_IDLE_LINES[Math.floor(Math.random() * BLACKSMITH_IDLE_LINES.length)]!;
        setImpatientLine(line);
        fadeTimer = window.setTimeout(() => setImpatientLine(undefined), typedSpeechDuration(line, speechStepMs) + BLACKSMITH_DIALOGUE_TIMING.read);
      }, BLACKSMITH_DIALOGUE_TIMING.quiet);
    };
    reset();
    scene.addEventListener('pointerdown', reset);
    scene.addEventListener('keydown', reset);
    scene.addEventListener('scroll', reset, true);
    document.addEventListener('visibilitychange', reset);
    return () => {
      if (idleTimer !== undefined) window.clearTimeout(idleTimer);
      if (fadeTimer !== undefined) window.clearTimeout(fadeTimer);
      scene.removeEventListener('pointerdown', reset);
      scene.removeEventListener('keydown', reset);
      scene.removeEventListener('scroll', reset, true);
      document.removeEventListener('visibilitychange', reset);
    };
  }, [smith, speechBeat, speechStepMs]);

  useLayoutEffect(() => {
    if ((!smith && merchant !== 'gluttony' && (merchant !== 'sloth' || !roaming)) || !sceneRef.current || !stockRef.current) return;
    const scene = sceneRef.current;
    const stock = stockRef.current;
    const update = () => {
      const sceneBounds = scene.getBoundingClientRect();
      const stockBounds = stock.getBoundingClientRect();
      if (merchant === 'gluttony') {
        const art = stock.querySelector('.sin-shop-offer-display')?.getBoundingClientRect();
        if (art) scene.style.setProperty('--gluttony-stock-art-center', (art.top - stockBounds.top + art.height / 2) + 'px');
        else scene.style.removeProperty('--gluttony-stock-art-center');
        return;
      }
      if (smith) {
        scene.style.setProperty('--gar-stock-center', (stockBounds.left - sceneBounds.left + stockBounds.width / 2) + 'px');
        scene.style.setProperty('--gar-stock-top', (stockBounds.top - sceneBounds.top) + 'px');
      } else {
        scene.style.setProperty('--sloth-stock-depth', Math.ceil(sceneBounds.bottom - stockBounds.top) + 'px');
      }
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(scene);
    observer.observe(stock);
    return () => {
      observer.disconnect();
      scene.style.removeProperty('--sloth-stock-depth');
      scene.style.removeProperty('--gar-stock-center');
      scene.style.removeProperty('--gar-stock-top');
      scene.style.removeProperty('--gluttony-stock-art-center');
    };
  }, [merchant, roaming, smith, children]);
  const detailsId = useId();
  const [selected, setSelected] = useState<number>();
  const inspected = selected === undefined || children ? undefined : offers[selected];
  const stock = offers.flatMap((offer, index) => offer?.kind === 'card' && !isActiveCard(offer.id) ? [] : [{ offer, index }]);
  const shelfExit = Boolean(!preview && onLeave && !smith && !children);
  useSpeechClearOfPlaque(sceneRef, visibleSpeech);
  const greetingKey = JSON.stringify([merchant, skin, smith, speechBeat, visibleSpeech]);
  const greetingOverStock = !skin && (merchant === 'envy' || merchant === 'sloth') && !smith && !children;
  useEffect(() => {
    if (!inspected) return;
    const dismiss = (event: PointerEvent) => {
      if (event.target instanceof Element && !event.target.closest('[data-sin-shop-inspect], .ring-counter-item > .card-face')) setSelected(undefined);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      setSelected(undefined);
    };
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('keydown', escape);
    };
  }, [inspected]);

  return <section ref={sceneRef} className="sin-shop" data-merchant={skin ?? (smith ? "forge" : merchant)} data-readable-stock={displayCards || undefined} data-preview={preview || undefined} data-roaming={roaming || undefined} aria-labelledby={headingId}>
    <div className="metatron-scene-layer"><div className="metatron-scene-frame">
      <div className="metatron-scene-art sin-shop-portrait">{art}</div>
    </div></div>
    {!preview && onLeave && !shelfExit && (smith
      ? <Button variant="menu" className="gar-leave-shop absolute z-10" aria-label="Leave shop" onClick={onLeave}><EventOptionIcon label="Leave"/> Leave</Button>
      : <button type="button" aria-label={roaming ? 'Leave encounter' : 'Leave shop'} title={roaming ? 'Leave encounter' : 'Leave shop'} className="absolute left-3 top-3 z-10 grid size-10 place-items-center rounded-full border border-accent/35 bg-surface-sunken/85 hover:border-accent [&>svg]:size-5" onClick={onLeave}><EventOptionIcon label="Leave"/></button>)}
    {skin ? <ShopHeading name={title} id={headingId} /> : smith ? <header className="metatron-shop-heading sin-shop-header w-fit self-end rounded-md bg-[#17111d]/90 px-3 py-2 text-right">
      <h2 id={headingId} className="font-display text-sm font-black uppercase tracking-widest text-accent">{smithName ?? 'Blacksmith'}</h2>
      <p className="text-xs text-ink">{title}</p>
      {!runHeader && gold !== undefined && <div className="sin-smith-gold" aria-live="polite"><GoldAmount amount={gold}/></div>}
    </header> : <SinShopPlaque merchant={merchant} title={title} headingId={headingId}>
      {!runHeader && gold !== undefined && <p className="sin-shop-plaque-gold" aria-live="polite"><GoldAmount amount={gold}/></p>}
    </SinShopPlaque>}
    {skin && !runHeader && gold !== undefined && <ShopBalance gold={gold} />}
    {visibleSpeech && !greetingOverStock && <MerchantGreeting key={greetingKey} className="sin-shop-greeting"
      tail={smith || skin === 'caskwright' ? 'left' : 'right'} line={visibleSpeech} stepMs={speechStepMs}
      managedBySmith={Boolean(smith)} smithLeaving={Boolean(smith && speechStage === 'fade')} />}

    <div className="ring-counter sin-shop-stock-area" aria-label={title + ' stock'}>
      {children ? <div className="sin-shop-imbue fantasy-float">
        <FantasyOrnament/>
        {result && <p className="text-accent" role="status"><EventRuleText text={result}/></p>}
        {children}
      </div> : <>
        <div className="ring-counter-layer"><div className="ring-counter-frame"><div className="ring-counter-shelf" data-shelf-exit={shelfExit || undefined}>
          {visibleSpeech && greetingOverStock && <MerchantGreeting key={greetingKey} className="sin-shop-shelf-greeting"
            tail="right" line={visibleSpeech} stepMs={speechStepMs} managedBySmith={false} smithLeaving={false} />}
          <ul ref={stockRef} className="ring-counter-stock" aria-label="Shop stock">
            {stock.map(({ offer, index }) => {
              if (!offer) return <li className="ring-counter-item" key={index}><span className="ring-counter-name">Sold</span></li>;
              const card = offer.kind === 'card' && !offer.mystery;
              const box = offer.kind === 'card' && offer.mystery;
              const legendary = offer.kind === 'item' && offer.rarity === 'Legendary';
              const inspecting = index === selected;
              // Every plain card offer shows its real face; mystery boxes, jewelry and world items keep their icons.
              const faceUp = card;
              return <li key={index} className="ring-counter-item" data-rarity={offer.rarity} data-box={box || undefined}>
                <div className="sin-shop-offer-display">
                  {faceUp ? (
                    <CardView cardId={offer.id} label={'Inspect ' + offer.name} onClick={() => setSelected(inspecting ? undefined : index)} />
                  ) : <div className="sin-shop-offer-icon">
                    <span className="ring-counter-name" title={offer.name}>
                      {legendary ? <span key={offer.id} className="legendary-shimmer">{offer.name}</span> : offer.name}
                    </span>
                    <button type="button" className="ring-counter-disc" data-card={card || undefined} data-sin-shop-inspect
                      aria-label={'Inspect ' + offer.name} aria-expanded={inspecting} aria-controls={inspecting ? detailsId : undefined}
                      onClick={() => setSelected(inspecting ? undefined : index)}>
                      {legendary && <span key={offer.id} className="ring-counter-rim-gleam" aria-hidden="true" />}
                      {offer.kind === 'item' ? <ShopJewelryArt offer={offer}/> : offer.kind === 'world' ? <WorldItemArt item={getItem(offer.id)} className="shop-item-art"/> : <MysteryChest/>}
                    </button>
                  </div>}
                </div>
                {inspecting && (offer.kind !== 'card' || offer.mystery) && <ZoomDialog label={offer.name} onClose={() => setSelected(undefined)}>{offer.kind === 'item' ? (
                  <div className="ring-counter-popover fantasy-float" id={detailsId} data-sin-shop-inspect data-jewelry>
                    <JewelryInfo id={offer.id} name={offer.name} slot={offer.slot} givenRarity={offer.rarity}/>
                  </div>
                ) : offer.kind === 'world' ? (
                  <div className="ring-counter-popover fantasy-float" id={detailsId} data-sin-shop-inspect>
                    <FantasyOrnament/><strong>{offer.name}</strong><small>Rare world item</small><p className="whitespace-pre-line">{getItem(offer.id).description}</p>
                  </div>
                ) : (
                  <div className="ring-counter-popover fantasy-float" id={detailsId} data-sin-shop-inspect>
                    <FantasyOrnament/><strong>{offer.name}</strong><p>Imbue one card here, outside battle.</p>
                  </div>
                )}</ZoomDialog>}
                {/* A modal card zoom never collides with the Sin's speech bubble or the shelf. */}
                {inspecting && offer.kind === 'card' && !offer.mystery && <CardZoom id={offer.id} onClose={() => setSelected(undefined)} />}
                {preview ? <span className="ring-counter-price"><GoldCoins/> {offer.price}</span> :
                  <button type="button" className="ring-counter-price" disabled={!canBuy?.(offer)}
                    aria-label={(box ? 'Open ' : 'Buy ') + offer.name + ' for ' + offer.price + ' Gold'}
                    onClick={() => { setSelected(undefined); onBuy?.(index); }}>
                    <span className="sin-shop-price-cost" aria-hidden="true"><GoldCoins/> {offer.price}</span>
                    <span className="sin-shop-price-label" aria-hidden="true">{box ? 'Open' : 'Buy'}</span>
                  </button>}
              </li>;
            })}
          </ul>
          {(result || stock.length === 0) && <div className="ring-counter-readout">
            <p role="status">{result ?? 'No stock available on this visit.'}</p>
          </div>}
          {/* Leave sits under the wares, sized like a button rather than a bar; View services sits to its right. */}
          {(shelfExit || services) && <div className="sin-shop-shelf-actions">
            {shelfExit && <Button variant="menu" className="sin-shop-leave" aria-label={roaming ? "Leave encounter" : "Leave shop"} onClick={onLeave}>
              <EventOptionIcon label="Leave"/> Leave
            </Button>}
            {services}
          </div>}
        </div></div></div>
      </>}
    </div>
  </section>;
}
