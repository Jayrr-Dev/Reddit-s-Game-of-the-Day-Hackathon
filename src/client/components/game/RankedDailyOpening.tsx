// ===================================================================
// RANKED DAILY OPENING STAGES
// The Daily Run's non-card steps (Sam, 2026-12-08): pick 1 or 2 of 3
// decksets (2 refreshes shared by all slots), take a Curse or a Blessing after the 5th
// pick, then 1 of 3 amulets and 2 of 5 rings. Every tile reuses the
// Training deckset tile (framed art, icon, description, "i" info button).
// Offers come from shared/game/rankedDaily.ts; the server checks every pick.
// ===================================================================

import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { equipmentItem } from '../../../shared/game/equipmentCatalog';
import type { BorrowedStat } from '../../../shared/game/borrowedPowers';
import {
  RANKED_DAILY_DECKSET_MAX, RANKED_DAILY_DECKSET_REFRESHES, RANKED_DAILY_DECKSET_SLOTS, rankedDailyDecksetSlots,
  type RankedDailyBoon, type RankedDailyBoonKind,
} from '../../../shared/game/rankedDaily';
import { decksetShortName, namedDeckset, sandboxDeckCards } from '../../../shared/game/sandboxDecks';
import type { CardId } from '../../../shared/game/cards';
import { decksetIconOf } from '../../content/decksetIcon';
import { decksetSplashOf } from '../../content/decksetSplash';
import { lookOfTerm } from '../../content/glossaryLooks';
import type { Look } from '../../content/visuals';
import { Button } from '../ui/Button';
import { Glyph } from '../ui/Glyph';
import { RichText } from '../ui/RichText';
import { PileDialog } from './combat/PileDialog';
import { FantasyOrnament } from '../ui/FantasyOrnament';
import { JewelryInfo } from './JewelryInfo';
import { EquipmentArt } from './EquipmentArt';
import { DailyBlessingIcon } from './DailyBlessingIcon';
import { SinCurseSeal } from './SinCurseSeal';
import { isHellArtifact } from '../../../shared/game/hellArtifacts';
import '../ui/fantasyFrame.css';
import './menu/ring-counter.css';
import { DECK_PREVIEW_PLAYER, DecksetKeywordBadges, DecksetSplash, EntryButton, InfoButton } from './ScenarioPicker';
// WHY: the Training tile styles live with the combat table sheet; this screen can open before any fight loads it.
import './combat/dueling-table.css';
import sinRegionPride from '../../assets/npcs/sin-region-pride.webp';
import cathedralNave from '../../assets/terrain/cathedral-nave.webp';
import { FEATURES } from '../../../shared/game/features';
import { RANKED_DAILY_DECKSET_TITLES } from '../../../shared/game/rankedDaily';
import './rankedDailyOpening.css';
import type { FeaturedDecksetId } from '../../../shared/game/decksetCatalog';
import { playSound } from '../../lib/gameAudio';

// --- SHARED ---
/** A row of framed Training tiles. */
const TileRow = ({ count, label, children }: { count: number; label: string; children: ReactNode }) =>
  <section className="training-entries daily-pick-row" data-training-tab="decks" data-count={count} aria-label={label}>{children}</section>;

// --- DECKSETS ---
/** Keyword chips per deckset tile: its most common ones only (Sam, 2026-12-08). */
const DAILY_KEYWORD_CHIPS = 6;

type DecksetStageProps = {
  day: string; refreshOrder: readonly number[]; chosen: readonly number[];
  onToggle: (slot: number) => void; onRefresh: (slot: number) => void;
  /** Hovering a deckset previews its music theme (Sam, 2026-12-08); undefined when the pointer leaves. */
  onHover?: (deckset: FeaturedDecksetId | undefined) => void;
};

/** One deckset slot: the Training deckset tile, its info button, and a Refresh that spends the shared pool. */
function DecksetTile({ id, refreshesLeft, isChosen, onToggle, onRefresh, onView }: {
  id: FeaturedDecksetId; refreshesLeft: number; isChosen: boolean;
  onToggle: () => void; onRefresh: () => void; onView: (name: string, cards: readonly CardId[]) => void;
}) {
  const deck = namedDeckset(id);
  const cards = sandboxDeckCards(id);
  const splash = decksetSplashOf(id);
  const name = RANKED_DAILY_DECKSET_TITLES[id] ?? (deck?.name ?? decksetShortName(id)).replace(/ Deckset$/, '');
  return <div className="training-custom-tile daily-pick-tile daily-deckset-tile">
    <EntryButton entry={{ id, name, ...(deck?.blurb && { blurb: deck.blurb }), icon: splash ? undefined : decksetIconOf(id) }}
      preview={splash ? <DecksetSplash src={splash} icon={decksetIconOf(id)} /> : null}
      details={<DecksetKeywordBadges cards={cards} limit={DAILY_KEYWORD_CHIPS} packed />} isActive={isChosen} onPick={onToggle} />
    {FEATURES.dailyDecksetInfo && <InfoButton name={name} label="View cards" onInfo={() => onView(name, cards)} />}
    <Button variant="menu" className="daily-refresh" disabled={refreshesLeft <= 0} onClick={onRefresh}
      aria-label={'Refresh ' + name + ', ' + refreshesLeft + ' left'}>
      <Glyph name="cards" className="mr-1.5 size-3.5" />Refresh ({refreshesLeft})
    </Button>
  </div>;
}

/** Three deckset slots in an even row; tap to keep, "i" to see the cards, Refresh to swap that slot. */
export function DecksetStage({ day, refreshOrder, chosen, onToggle, onRefresh, onHover }: DecksetStageProps) {
  const [viewed, setViewed] = useState<{ name: string; cards: readonly CardId[] } | null>(null);
  const slots = rankedDailyDecksetSlots(day, refreshOrder) ?? [];
  // One pool for every slot (Sam, 2026-12-08: "share the refresh count").
  const refreshesLeft = RANKED_DAILY_DECKSET_REFRESHES - refreshOrder.length;
  return <>
    <TileRow count={RANKED_DAILY_DECKSET_SLOTS} label={`Choose 1 to ${RANKED_DAILY_DECKSET_MAX} decksets`}>
      {slots.map((id, slot) => <div key={slot} className="contents" onMouseEnter={() => onHover?.(id)} onMouseLeave={() => onHover?.(undefined)}><DecksetTile id={id} refreshesLeft={refreshesLeft} isChosen={chosen.includes(slot)}
        onToggle={() => onToggle(slot)} onRefresh={() => onRefresh(slot)} onView={(name, cards) => setViewed({ name, cards })} /></div>)}
    </TileRow>
    {viewed && <PileDialog pile="deck" cards={viewed.cards} showCardPower={false} groupByRarity titleOverride={viewed.name}
      attacker={DECK_PREVIEW_PLAYER} usesSpent={{}} killsThisTurn={0} focusCloseOnOpen onClose={() => setViewed(null)} />}
  </>;
}

// --- SHELF POPOVER ---
/** Gap kept between the popover and the screen or panel edge, in px. */
const POPOVER_EDGE_GAP = 6;

/**
 * Item details centred above the disc, nudged sideways just enough to stay
 * inside the panel and the viewport (Sam, 2026-12-08: "have it auto adjust").
 * WHY measure: the shelf's width and the item count vary, so no fixed rule fits every edge item.
 */
function ShelfPopover({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shift, setShift] = useState(0);
  useLayoutEffect(() => {
    const popover = ref.current;
    if (!popover) return;
    const box = popover.getBoundingClientRect();
    const panel = popover.closest('main')?.getBoundingClientRect();
    const left = Math.max(0, panel?.left ?? 0) + POPOVER_EDGE_GAP;
    const right = Math.min(window.innerWidth, panel?.right ?? window.innerWidth) - POPOVER_EDGE_GAP;
    const base = box.left - shift;
    const width = box.width;
    const next = base < left ? left - base : base + width > right ? right - (base + width) : 0;
    if (Math.abs(next - shift) > .5) setShift(next);
  }, [shift]);
  return <div ref={ref} className="ring-counter-popover fantasy-float" data-jewelry style={{ '--pop-shift': shift + 'px' } as CSSProperties}>{children}</div>;
}

// --- SHOP SHELF ---
/** One item on the shelf: name plate and round art disc. Tapping the disc picks it; hover or focus shows details. */
type ShelfItem = { key: string; name: string; rarity?: string; art: ReactNode; info: ReactNode };

/**
 * Items laid out like the shops (Sam, 2026-12-08: "keep it like how my shops
 * does it"), with no buttons under them: the disc itself is the pick.
 */
function ShopShelf({ items, chosen, label, onToggle }: {
  items: readonly ShelfItem[]; chosen: readonly number[]; label: string; onToggle: (index: number) => void;
}) {
  const [inspecting, setInspecting] = useState<number | null>(null);
  return <ul className="ring-counter-stock daily-shelf" data-count={items.length} aria-label={label}>
    {items.map((item, index) => {
      const isTaken = chosen.includes(index);
      return <li key={item.key} className="ring-counter-item" data-rarity={item.rarity} data-taken={isTaken || undefined}
        onMouseEnter={() => setInspecting(index)} onMouseLeave={() => setInspecting(null)}>
        <span className="ring-counter-name">{item.name}</span>
        <button type="button" className="ring-counter-disc" aria-label={'Take ' + item.name} aria-pressed={isTaken} data-own-sound
          onFocus={() => setInspecting(index)} onBlur={() => setInspecting(null)} onClick={() => { playSound('equip', 1, .6); onToggle(index); }}>
          {item.art}{isTaken && <span className="daily-taken-mark" aria-hidden="true">✓</span>}
        </button>
        {inspecting === index && <ShelfPopover>{item.info}</ShelfPopover>}
      </li>;
    })}
  </ul>;
}

// --- CURSE OR BLESSING ---
/** The glossary word whose icon stands for each boon stat. */
const STAT_TERMS: Partial<Record<BorrowedStat, string>> = {
  meleePercent: 'Melee', rangePercent: 'Range', magicPercent: 'Magic', afflictionDamagePercent: 'Affliction',
  bleedDamagePercent: 'Bleed', shieldPercent: 'Guard', shieldFlat: 'Guard', healingPercent: 'Healing', accuracyPercent: 'Accuracy',
};
const ENERGY_LOOK: Look = { glyph: 'bolt', toneClass: 'text-energy' };

/** The icon for a boon's main stat. */
const boonLook = (stat: BorrowedStat): Look => lookOfTerm(STAT_TERMS[stat] ?? '') ?? ENERGY_LOOK;

/** A glyph sized to fill a shelf disc. */
const DiscGlyph = ({ look }: { look: Look }) => <Glyph name={look.glyph} className={'daily-disc-glyph ' + look.toneClass} />;

/** Curses keep their Sin seals; each Blessing has its own angelic emblem. */
const BoonArt = ({ boon }: { boon: RankedDailyBoon }) =>
  boon.kind === 'blessing' ? <DailyBlessingIcon id={boon.id} /> :
  isHellArtifact(boon.id) ? <span className="daily-curse-seal"><SinCurseSeal gift={boon.id} /></span> : <DiscGlyph look={boonLook(boon.stat)} />;


/** A boon's rules, one line each, through the shared rules-text renderer (+% green, -% red). */
const BoonLines = ({ detail }: { detail: string }) => <>
  {detail.split(/(?<=\.) /).map(line => <span key={line}><RichText text={line} /></span>)}
</>;

const SIDES: Record<RankedDailyBoonKind, { name: string; blurb: string; flavor: string }> = {
  curse: { name: 'Curse', blurb: 'Great power from Hell, paid for in pain.', flavor: 'Hell gives freely. It collects every fight.' },
  blessing: { name: 'Blessing', blurb: 'A gentler gift from Heaven, with no price.', flavor: 'A quiet grace. Less power, nothing owed.' },
};

/** Splash art per side: the Cursed deckset's hex painting and the Healing deckset's holy one. */
// BLURRED CARD BACKDROPS: hellfire for the Curse, a cathedral for the Blessing.
const SIDE_BACKDROP: Record<RankedDailyBoonKind, string> = { curse: sinRegionPride, blessing: cathedralNave };
const SIDE_SPLASH: Record<RankedDailyBoonKind, string> = { curse: 'cursedSet', blessing: 'healingSet' };

/** The side's art: a deckset painting with the curse seal or the blessing heart as its mark. */
const SideArt = ({ kind }: { kind: RankedDailyBoonKind }) => {
  const splash = decksetSplashOf(SIDE_SPLASH[kind]);
  return splash ? <DecksetSplash src={splash} icon={decksetIconOf(SIDE_SPLASH[kind])} /> : null;
};

/** The first choice: Curse or Blessing, as two framed cards with a rule line and flavour text. */
export function BoonSideStage({ onSide }: { onSide: (kind: RankedDailyBoonKind) => void }) {
  return <section className="training-entries daily-pick-row" data-training-tab="decks" data-count={2} aria-label="Choose a Curse or a Blessing">
    {(['curse', 'blessing'] as const).map(kind => <div key={kind} className="training-custom-tile daily-pick-tile daily-side-tile">
      <img className="daily-side-bg" src={SIDE_BACKDROP[kind]} alt="" aria-hidden />
      <EntryButton entry={{ id: kind, name: SIDES[kind].name, blurb: SIDES[kind].blurb, nameClass: kind === 'curse' ? 'text-hex' : 'text-heal' }}
        preview={<SideArt kind={kind} />} details={<span className="daily-flavor">{SIDES[kind].flavor}</span>}
        isActive={false} onPick={() => onSide(kind)} />
    </div>)}
  </section>;
}

/** The three Curses or Blessings on offer. */
export function BoonStage({ offers, selected, onSelect }: { offers: readonly RankedDailyBoon[]; selected: number | null; onSelect: (index: number) => void }) {
  return <ShopShelf label="Choose one" chosen={selected === null ? [] : [selected]} onToggle={onSelect}
    items={offers.map(boon => ({ key: boon.id, name: boon.name, rarity: boon.kind === 'curse' ? 'Epic' : 'Uncommon', art: <BoonArt boon={boon} />,
      info: <><FantasyOrnament /><strong>{boon.name}</strong><small>{SIDES[boon.kind].name}</small><BoonLines detail={boon.detail} /></> }))} />;
}

// --- EQUIPMENT ---
/** Amulets or rings on the shelf, with the shop's own art and item details. */
export function GearStage({ ids, chosen, onToggle }: { ids: readonly string[]; chosen: readonly number[]; onToggle: (index: number) => void }) {
  const items = ids.flatMap(id => {
    const item = equipmentItem(id);
    return item && (item.slot === 'ring' || item.slot === 'amulet') ? [{ key: id, name: item.name, rarity: item.rarity,
      art: <EquipmentArt item={item} className="shop-item-art" size={64} />,
      info: <JewelryInfo id={id} name={item.name} slot={item.slot} /> }] : [];
  });
  return <ShopShelf label="Choose equipment" items={items} chosen={chosen} onToggle={onToggle} />;
}
