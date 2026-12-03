import { getItem } from '../../../shared/game/items';
import { WorldItemArt } from './WorldItemArt';
import { useEffect, useId, useState, type ReactNode } from 'react';
import type { SinCurioOffer, SinCurioScene } from '../../../shared/game/sinCurios';
import { FantasyOrnament } from '../ui/FantasyOrnament';
import { MenuBackButton } from '../ui/MenuBackButton';
import { CardView } from './CardView';
import { JewelryInfo } from './JewelryInfo';
import { GoldCoins } from './profileParts';
import { MysteryChest } from './menu/MysteryReveal';
import { ShopCardBack } from './menu/ShopCardBack';
import { ShopJewelryArt } from './menu/ShopJewelryArt';
import './menu/metatron-shop.css';
import './sinShops.css';

type Merchant = Exclude<SinCurioScene, 'wrath'>;

export function sinMerchant(sin: SinCurioScene | undefined) {
  return sin === 'wrath' ? undefined : sin;
}

export function SinShop({ merchant, title, art, offers, gold, smith, roaming, preview, result, children, canBuy, onBuy, onLeave }: {
  merchant: Merchant; title: string; art: ReactNode; offers: readonly (SinCurioOffer | null)[];
  gold?: number | undefined; smith?: boolean; roaming?: boolean; preview?: boolean; result?: string | undefined; children?: ReactNode;
  canBuy?: (offer: SinCurioOffer) => boolean; onBuy?: (index: number) => void; onLeave?: (() => void) | undefined;
}) {
  const headingId = useId();
  const detailsId = useId();
  const [selected, setSelected] = useState<number>();
  const inspected = selected === undefined || children ? undefined : offers[selected];
  useEffect(() => {
    if (!inspected) return;
    const dismiss = (event: PointerEvent) => {
      if (event.target instanceof Element && !event.target.closest('[data-sin-shop-inspect]')) setSelected(undefined);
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

  return <section className="sin-shop" data-merchant={smith ? "forge" : merchant} data-preview={preview || undefined} aria-labelledby={headingId}>
    <div className="metatron-scene-layer"><div className="metatron-scene-frame">
      <div className="metatron-scene-art sin-shop-portrait">{art}</div>
    </div></div>
    {!preview && onLeave && <MenuBackButton label={roaming ? 'Leave encounter' : 'Leave shop'} onClick={onLeave}/>}
    <header className="metatron-shop-heading sin-shop-header w-fit self-end rounded-md bg-[#17111d]/90 px-3 py-2 text-right">
      <h2 id={headingId} className="font-display text-sm font-black uppercase tracking-widest text-accent">{smith ? 'Blacksmith' : roaming ? 'Roadside encounter' : 'Shop'}</h2>
      <p className="text-xs text-ink">{title}</p>
      {!smith && (merchant === 'envy' || merchant === 'lust') && <p className="text-[10px] text-ink/80">
        {merchant === 'envy' ? 'Poison and mixed goods' : 'Bleed, Magic and magical gear'}
      </p>}
    </header>

      {gold !== undefined && <span className="ring-counter-gold end-3 sm:end-4" aria-live="polite">
        <GoldCoins/> {gold.toLocaleString()} Run Gold
      </span>}
    <div className="ring-counter sin-shop-stock-area" aria-label={title + ' stock'}>
      {children ? <div className="sin-shop-imbue fantasy-float">
        <FantasyOrnament/>
        {result && <p className="text-accent" role="status">{result}</p>}
        {children}
      </div> : <>
        <div className="ring-counter-layer"><div className="ring-counter-frame"><div className="ring-counter-shelf">
          <ul className="ring-counter-stock" aria-label="Shop stock">
            {offers.map((offer, index) => {
              if (!offer) return <li className="ring-counter-item" key={index}><span className="ring-counter-name">Sold</span></li>;
              const card = offer.kind === 'card' && !offer.mystery;
              const box = offer.kind === 'card' && offer.mystery;
              const inspecting = index === selected;
              return <li key={index} className="ring-counter-item" data-rarity={offer.rarity} data-box={box || undefined}>
                <span className="ring-counter-name" title={offer.name}>{offer.name}</span>
                <button type="button" className="ring-counter-disc" data-card={card || undefined} data-sin-shop-inspect
                  aria-label={'Inspect ' + offer.name} aria-expanded={inspecting} aria-controls={inspecting ? detailsId : undefined}
                  onClick={() => setSelected(inspecting ? undefined : index)}>
                  {offer.kind === 'item' ? <ShopJewelryArt offer={offer}/> : offer.kind === 'world' ? <WorldItemArt item={getItem(offer.id)} className="shop-item-art"/> : box ? <MysteryChest/> : <ShopCardBack/>}
                </button>
                {inspecting && (offer.kind === 'item' ? (
                  <div className="ring-counter-popover fantasy-float" id={detailsId} data-sin-shop-inspect data-jewelry>
                    <JewelryInfo id={offer.id} name={offer.name} slot={offer.slot} givenRarity={offer.rarity}/>
                  </div>
                ) : offer.kind === 'world' ? (
                  <div className="ring-counter-popover fantasy-float" id={detailsId} data-sin-shop-inspect>
                    <FantasyOrnament/><strong>{offer.name}</strong><small>Rare world item</small><p>{getItem(offer.id).description}</p>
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
