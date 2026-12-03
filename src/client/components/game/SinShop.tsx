import { EventRuleText } from './EventRuleText';
import { getItem } from '../../../shared/game/items';
import { WorldItemArt } from './WorldItemArt';
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import type { SinCurioOffer, SinCurioScene } from '../../../shared/game/sinCurios';
import { FantasyOrnament } from '../ui/FantasyOrnament';
import { SpeechBubble } from '../ui/SpeechBubble';
import { TypedSpeechText } from '../ui/TypedSpeechText';
import { MenuBackButton } from '../ui/MenuBackButton';
import { CardView } from './CardView';
import { JewelryInfo } from './JewelryInfo';
import { GoldCoins } from './profileParts';
import { MysteryChest } from './menu/MysteryReveal';
import { ShopCardBack } from './menu/ShopCardBack';
import { ShopBalance, ShopHeading } from './menu/ShopChrome';
import { ShopJewelryArt } from './menu/ShopJewelryArt';
import './menu/metatron-shop.css';
import './sinShops.css';

type Merchant = Exclude<SinCurioScene, 'wrath'>;

export function sinMerchant(sin: SinCurioScene | undefined) {
  return sin === 'wrath' ? undefined : sin;
}

export function SinShop({ merchant, title, art, offers, gold, smith, roaming, preview, skin, displayCards, greeting, result, children, canBuy, onBuy, onLeave }: {
  merchant: Merchant; title: string; art: ReactNode; offers: readonly (SinCurioOffer | null)[];
  gold?: number | undefined; skin?: 'caskwright'; displayCards?: boolean; greeting?: string; smith?: boolean; roaming?: boolean; preview?: boolean; result?: string | undefined; children?: ReactNode;
  canBuy?: (offer: SinCurioOffer) => boolean; onBuy?: (index: number) => void; onLeave?: (() => void) | undefined;
}) {
  const headingId = useId();
  const sceneRef = useRef<HTMLElement>(null);
  const stockRef = useRef<HTMLUListElement>(null);
  useLayoutEffect(() => {
    if (merchant !== 'sloth' || !roaming || !sceneRef.current || !stockRef.current) return;
    const scene = sceneRef.current;
    const stock = stockRef.current;
    const update = () => {
      const depth = scene.getBoundingClientRect().bottom - stock.getBoundingClientRect().top;
      scene.style.setProperty('--sloth-stock-depth', Math.ceil(depth) + 'px');
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(scene);
    observer.observe(stock);
    return () => {
      observer.disconnect();
      scene.style.removeProperty('--sloth-stock-depth');
    };
  }, [merchant, roaming, children]);
  const detailsId = useId();
  const [selected, setSelected] = useState<number>();
  const inspected = selected === undefined || children ? undefined : offers[selected];
  const greetingOverStock = !skin && (merchant === 'envy' || merchant === 'sloth') && !smith && !children;
  useEffect(() => {
    if (!inspected) return;
    const dismiss = (event: PointerEvent) => {
      if (event.target instanceof Element && !event.target.closest('[data-sin-shop-inspect], [data-readable-stock] .card-face')) setSelected(undefined);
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
    {!preview && onLeave && <MenuBackButton label={roaming ? 'Leave encounter' : 'Leave shop'} onClick={onLeave}/>}
    {skin ? <ShopHeading name={title} id={headingId} /> : <header className="metatron-shop-heading sin-shop-header w-fit self-end rounded-md bg-[#17111d]/90 px-3 py-2 text-right">
      {!roaming && <h2 id={headingId} className="font-display text-sm font-black uppercase tracking-widest text-accent">{smith ? 'Blacksmith' : 'Shop'}</h2>}
      {roaming ? <>
        <p className="sin-shop-roaming-label">Roadside encounter</p>
        <h2 id={headingId} className="sin-shop-roaming-title">{title}</h2>
      </> : <p className="text-xs text-ink">{title}</p>}
      {!smith && (merchant === 'envy' || merchant === 'lust') && <p className="text-[10px] text-ink/80">
        {merchant === 'envy' ? 'Poison and mixed goods' : 'Bleed, Magic and magical gear'}
      </p>}
    </header>}
    {skin && gold !== undefined && <ShopBalance gold={gold} />}
    {greeting && !greetingOverStock && <SpeechBubble className="sin-shop-greeting" tail={smith || skin === 'caskwright' ? 'left' : 'right'}><TypedSpeechText key={greeting} text={greeting}/></SpeechBubble>}

      {!skin && gold !== undefined && <span className="ring-counter-gold end-3 sm:end-4" aria-live="polite">
        <GoldCoins/> {gold.toLocaleString()} Run Gold
      </span>}
    <div className="ring-counter sin-shop-stock-area" aria-label={title + ' stock'}>
      {children ? <div className="sin-shop-imbue fantasy-float">
        <FantasyOrnament/>
        {result && <p className="text-accent" role="status"><EventRuleText text={result}/></p>}
        {children}
      </div> : <>
        <div className="ring-counter-layer"><div className="ring-counter-frame"><div className="ring-counter-shelf">
          {greeting && greetingOverStock && <SpeechBubble className="sin-shop-shelf-greeting" tail="right"><TypedSpeechText key={greeting} text={greeting}/></SpeechBubble>}
          <ul ref={stockRef} className="ring-counter-stock" aria-label="Shop stock">
            {offers.map((offer, index) => {
              if (!offer) return <li className="ring-counter-item" key={index}><span className="ring-counter-name">Sold</span></li>;
              const card = offer.kind === 'card' && !offer.mystery;
              const box = offer.kind === 'card' && offer.mystery;
              const inspecting = index === selected;
              const faceUp = card && displayCards;
              return <li key={index} className="ring-counter-item" data-rarity={offer.rarity} data-box={box || undefined}>
                {!faceUp && <span className="ring-counter-name" title={offer.name}>{offer.name}</span>}
                {faceUp ? <CardView cardId={offer.id} label={'Inspect ' + offer.name} onClick={() => setSelected(inspecting ? undefined : index)} /> : <button type="button" className="ring-counter-disc" data-card={card || undefined} data-sin-shop-inspect
                  aria-label={'Inspect ' + offer.name} aria-expanded={inspecting} aria-controls={inspecting ? detailsId : undefined}
                  onClick={() => setSelected(inspecting ? undefined : index)}>
                  {offer.kind === 'item' ? <ShopJewelryArt offer={offer}/> : offer.kind === 'world' ? <WorldItemArt item={getItem(offer.id)} className="shop-item-art"/> : box ? <MysteryChest/> : <ShopCardBack/>}
                </button>}
                {inspecting && (offer.kind === 'item' ? (
                  <div className="ring-counter-popover fantasy-float" id={detailsId} data-sin-shop-inspect data-jewelry>
                    <JewelryInfo id={offer.id} name={offer.name} slot={offer.slot} givenRarity={offer.rarity}/>
                  </div>
                ) : offer.kind === 'world' ? (
                  <div className="ring-counter-popover fantasy-float" id={detailsId} data-sin-shop-inspect>
                    <FantasyOrnament/><strong>{offer.name}</strong><small>Rare world item</small><p className="whitespace-pre-line">{getItem(offer.id).description}</p>
                  </div>
                ) : offer.mystery ? (
                  <div className="ring-counter-popover fantasy-float" id={detailsId} data-sin-shop-inspect>
                    <FantasyOrnament/><strong>{offer.name}</strong><p>Imbue one card here, outside battle.</p>
                  </div>
                ) : (
                  <div className="shop-full-card fantasy-float" id={detailsId} data-sin-shop-inspect>
                    <FantasyOrnament/><CardView cardId={offer.id} label={'Close ' + offer.name + ' card preview'} onClick={() => setSelected(undefined)}/>
                  </div>
                ))}
                {preview ? <span className="ring-counter-price"><GoldCoins/> {offer.price}</span> :
                  <button type="button" className="ring-counter-price" disabled={!canBuy?.(offer)}
                    aria-label={(box ? 'Open ' : 'Buy ') + offer.name + ' for ' + offer.price + ' Gold'}
                    onClick={() => { setSelected(undefined); onBuy?.(index); }}>
                    <GoldCoins/> {offer.price}
                  </button>}
              </li>;
            })}
          </ul>
          {(result || offers.length === 0) && <div className="ring-counter-readout">
            <p role="status">{result ?? 'No stock available on this visit.'}</p>
          </div>}
        </div></div></div>
      </>}
    </div>
  </section>;
}
