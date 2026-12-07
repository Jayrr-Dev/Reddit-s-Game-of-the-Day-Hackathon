import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { equipmentItem } from '../../../shared/game/equipmentCatalog';
import { HELL_ARTIFACTS, hellGiftOffers, legendaryGiftDrawPenalty, legendaryTollText, type HellArtifactId, type LegendaryGiftToll, type LegendaryTollOf } from '../../../shared/game/hellArtifacts';
import { getCard, type CardId } from '../../../shared/game/cards';
import { CardView } from './CardView';
import { ArtifactIllustration, hasArtifactIllustration } from './ArtifactIllustration';
import { EquipmentRules } from './EquipmentRules';
import { hellGiftArt, HellGiftSeal } from './HellGiftSeal';
import { SinCurseSeal } from './SinCurseSeal';
import { hellCurseRule } from '../../../shared/game/hellArtifactRelics';
import { placeClear, type Box } from './hellGiftPlacement';
import { playArtifactReveal } from '../../lib/gameAudio';
import './hellGiftOffers.css';

type Offer = (typeof HELL_ARTIFACTS)[number] | ReturnType<typeof hellGiftOffers>[number];
type Item = NonNullable<ReturnType<typeof equipmentItem>>;
type Preview = { cards: readonly CardId[] } | { gift: HellArtifactId; item?: Item | undefined; offer: Offer; curse?: true };

/** Read the same card or equipment definition the player will actually receive. */
export function previewFor(offer: Offer, standalone = false): Preview {
  if ('cards' in offer) return { cards: offer.cards };
  if ('card' in offer) return { cards: [offer.card] };
  const item = !standalone && 'item' in offer ? equipmentItem(offer.item) : undefined;
  return { gift: offer.id, item, offer, ...(standalone && hellCurseRule(offer.id) && { curse: true }) };
}

/** Only explicit costs and removal conditions are marked as drawbacks. */
export function GiftEffects({ offer, toll }: { offer: Offer; toll?: LegendaryGiftToll | undefined }) {
  const trade = "price" in offer || ('effect' in offer && offer.effect === 'runRush');
  const conditional = offer.id === "sloth-oath" || offer.id === "lust-blood-toll";
  const parts = trade ? offer.detail.split(/(?<=\.) /, 2)
    : conditional ? offer.detail.split('; ', 2)
    : 'cards' in offer ? ['Add ' + offer.cards.map(card => getCard(card).name).join(' + ') + ' to your run deck.',
        ...(toll && legendaryGiftDrawPenalty(offer) ? [legendaryTollText(offer.id, toll)] : [])] : [offer.detail];
  return <span className="hell-gift-effects">
    {parts.map((text, index) => <span key={text} className="hell-gift-effect" data-drawback={index > 0 || undefined}>
      <span className="hell-gift-effect-sign" aria-hidden="true">{index === 0 ? "+" : "−"}</span>
      <span><span className="sr-only">{index === 0 ? "Benefit: " : "Drawback: "}</span>
        {text.replace(/^[-+−](?=\d)/, "").replace(/^Guard gained -1\.$/, "1 less Guard gained.")}</span>
    </span>)}
  </span>;
}

/** Reuse the real object in both the chooser and the run artifact dialog. */
export function GiftObject({ preview }: { preview: Preview }) {
  return 'cards' in preview ? <div className="hell-gift-preview-cards">
      {preview.cards.map(card => <CardView key={card} cardId={card} size="offer" isPreview />)}
    </div> : <div className="hell-gift-preview-item">
      {preview.curse ? <SinCurseSeal gift={preview.gift}/> : hasArtifactIllustration(preview.gift) ? <ArtifactIllustration id={preview.gift} className="hell-gift-preview-art" size={96} />
        : <span className="sin-artifact-icon" style={{ color: preview.offer.color }}><HellGiftSeal gift={preview.gift} /></span>}
      <div>
        <strong>{preview.curse ? preview.offer.name : hellGiftArt(preview.gift)[0]}</strong>
        <p>{preview.curse ? 'Curse' : preview.item ? preview.item.rarity + ' Artifact' : 'rarity' in preview.offer ? preview.offer.rarity + ' Artifact' : 'Artifact'}</p>
        {preview.item ? <EquipmentRules id={preview.item.id} sectioned /> : <GiftEffects offer={preview.offer} />}
      </div>
    </div>;
}

function GiftPreview({ id, name, preview }: { id: string; name: string; preview: Preview }) {
  const panel = useRef<HTMLDivElement>(null);
  const curse = 'gift' in preview && preview.curse === true;
  useLayoutEffect(() => {
    const node = panel.current;
    const anchor = node?.parentElement?.querySelector('button');
    if (!node || !anchor) return;
    const scene = anchor.closest('.sin-prelude');
    const rewards = anchor.closest('.sin-artifacts');
    const speech = Array.from(scene?.querySelectorAll('.game-speech-bubble') ?? []);
    node.showPopover();
    const place = () => {
      const bounds = scene?.getBoundingClientRect();
      const spot = anchor.getBoundingClientRect();
      const left = Math.max(8, (bounds?.left ?? 0) + 8);
      const right = Math.min(window.innerWidth - 8, (bounds?.right ?? window.innerWidth) - 8);
      const top = Math.max(8, (bounds?.top ?? 0) + 8);
      const bottom = Math.min(window.innerHeight - 8, (bounds?.bottom ?? window.innerHeight) - 8);
      const boundsBox = { left, top, right, bottom };
      const stock = rewards?.getBoundingClientRect() ?? spot;
      const gap = 10;
      const targetWidth = Math.min(curse ? 352 : 288, Math.max(0, right - left));
      const rightWidth = Math.min(right, stock.right + gap);
      const zones: Box[] = [
        { ...boundsBox, right: Math.min(right, stock.left - gap) },
        { ...boundsBox, left: Math.max(left, rightWidth) },
        { ...boundsBox, bottom: Math.min(bottom, stock.top - gap) },
        { ...boundsBox, top: Math.max(top, stock.bottom + gap) },
      ];
      const voices = speech.map(element => element.getBoundingClientRect())
        .filter(rect => rect.width && rect.height);
      // CANDIDATES: the four clear strips around the list, plus an overlay over the
      // whole scene. A clipped preview hides card text, so any clipping costs more
      // than covering other rows; the overlay only has to keep the hovered row visible.
      const strips = zones.map((zone, side) => ({ zone, side, blocked: voices }))
        .filter(({ zone }) => zone.right - zone.left >= Math.min(targetWidth, 236) && zone.bottom - zone.top >= 96);
      const overlay = { zone: boundsBox, side: 4, blocked: [spot, ...voices] };
      let best: { left: number; top: number; width: number; maxHeight: number; score: number } | undefined;
      for (const { zone, side, blocked } of [...strips, overlay]) {
        const width = Math.min(targetWidth, Math.max(0, zone.right - zone.left));
        const maxHeight = Math.max(0, zone.bottom - zone.top);
        node.style.width = width + 'px';
        node.style.maxHeight = 'none';
        const naturalHeight = node.offsetHeight;
        const height = Math.min(naturalHeight, maxHeight);
        const x = side === 0 ? zone.right - width : side === 1 ? zone.left : spot.left + (spot.width - width) / 2;
        const y = side === 2 || side === 4 ? Math.min(zone.bottom, spot.top - gap) - height
          : side === 3 ? zone.top : spot.top + (spot.height - height) / 2;
        const position = placeClear({ left: x, top: y, right: x + width, bottom: y + height }, zone, blocked);
        const clipped = naturalHeight - height;
        const score = (targetWidth - width) ** 2 + (clipped > 0 ? 1e6 + clipped ** 2 : 0)
          + position.overlap * 100 + side;
        if (!best || score < best.score) best = { ...position, width, maxHeight, score };
      }
      if (!best) return;
      node.style.width = best.width + 'px';
      node.style.maxHeight = best.maxHeight + 'px';
      node.style.left = best.left + 'px';
      node.style.top = best.top + 'px';
    };
    place();
    const resize = new ResizeObserver(place);
    resize.observe(node);
    resize.observe(anchor);
    if (scene) resize.observe(scene);
    if (rewards) resize.observe(rewards);
    for (const voice of speech) resize.observe(voice);
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      resize.disconnect();
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
      if (node.matches(':popover-open')) node.hidePopover();
    };
  }, [curse]);
  return <div ref={panel} popover="manual" className="hell-gift-preview" data-gift-curse={curse || undefined} id={id} role="region" aria-label={name + " preview"}>
    <GiftObject preview={preview} />
  </div>;
}

/** Pointer and keyboard can explore gifts; clicking pins the preview and selects the offer. */
export function HellGiftOffers({ offers, themed, standalone = false, selected, onSelect, legendaryTollOf }: {
  /** Prices each Legendary card offer; absent, no drawback is shown. */
  legendaryTollOf?: LegendaryTollOf | undefined;
  offers: readonly Offer[]; themed: boolean; standalone?: boolean; selected: HellArtifactId | undefined;
  onSelect: (id: HellArtifactId) => void;
}) {
  const prefix = useId();
  const list = useRef<HTMLUListElement>(null);
  const [temporary, setTemporary] = useState<HellArtifactId>();
  const [pinned, setPinned] = useState<HellArtifactId>();
  const active = temporary ?? pinned;

  useEffect(() => {
    if (!active) return;
    const dismiss = () => { setTemporary(undefined); setPinned(undefined); };
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !list.current?.contains(event.target)) dismiss();
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) dismiss();
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [active]);

  return <ul className="sin-artifact-list" ref={list}>
    {offers.map((offer, row) => {
      const curse = standalone && hellCurseRule(offer.id);
      const name = curse ? offer.name : hellGiftArt(offer.id)[0];
      const preview = previewFor(offer, standalone);
      const object = 'gift' in preview;
      const open = active === offer.id;
      const id = prefix + '-' + offer.id;
      const clearTemporary = () => setTemporary(current => current === offer.id ? undefined : current);
      return <li className="hell-gift-option" key={offer.id}
        onPointerEnter={event => {
          if (event.pointerType === 'mouse') setTemporary(offer.id);
        }}
        onPointerLeave={clearTemporary}
        onBlur={event => {
          if (!event.currentTarget.contains(event.relatedTarget)) clearTemporary();
        }}>
        <button type="button" className="sin-artifact" aria-pressed={selected === offer.id}
          aria-expanded={open} aria-controls={open ? id : undefined}
          onFocus={event => {
            if (event.currentTarget.matches(':focus-visible')) setTemporary(offer.id);
          }}
          onClick={() => {
            playArtifactReveal(row);
            onSelect(offer.id);
            setTemporary(undefined);
            setPinned(current => current !== offer.id ? offer.id : undefined);
          }}>
          {curse ? <SinCurseSeal gift={offer.id}/> : <span className="sin-artifact-icon" style={{ color: offer.color }}>{hasArtifactIllustration(offer.id) ? <ArtifactIllustration id={offer.id} className="hell-gift-object-thumb" size={29} /> : <HellGiftSeal gift={offer.id} />}</span>}
          <span><strong>{name}{themed && <span className="sin-artifact-kind">{curse ? 'Curse' : object ? 'Artifact' : 'Card'}</span>}</strong>
            <GiftEffects offer={offer} toll={legendaryTollOf?.(offer.id)} /></span>
        </button>
        {open && <GiftPreview id={id} name={name} preview={preview} />}
      </li>;
    })}
  </ul>;
}
