// ===================================================================
// RANKED DAILY OPENING STAGES
// The Daily Run's non-card steps (Sam, 2026-12-08): pick 1 to 3 of 3
// decksets (2 refreshes per slot), take a Curse or a Blessing after the 5th
// pick, then 1 of 3 amulets and 2 of 5 rings. Every tile reuses the
// Training deckset tile (framed art, icon, description, "i" info button).
// Offers come from shared/game/rankedDaily.ts; the server checks every pick.
// ===================================================================

import { useState, type ReactNode } from 'react';
import { equipmentItem } from '../../../shared/game/equipmentCatalog';
import type { BorrowedStat } from '../../../shared/game/borrowedPowers';
import {
  RANKED_DAILY_DECKSET_REFRESHES, RANKED_DAILY_DECKSET_SLOTS, rankedDailyDecksetAt,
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
import { ModalDialog } from '../ui/ModalDialog';
import { PileDialog } from './combat/PileDialog';
import { EquipmentArt } from './EquipmentArt';
import { DECK_PREVIEW_PLAYER, DecksetKeywordBadges, DecksetSplash, EntryButton, InfoButton } from './ScenarioPicker';
// WHY: the Training tile styles live with the combat table sheet; this screen can open before any fight loads it.
import './combat/dueling-table.css';
import './rankedDailyOpening.css';

// --- SHARED ---
/** A row of framed Training tiles. */
const TileRow = ({ count, label, children }: { count: number; label: string; children: ReactNode }) =>
  <section className="training-entries daily-pick-row" data-training-tab="decks" data-count={count} aria-label={label}>{children}</section>;

/** A tile's big centred icon over the parchment art strip. */
const IconArt = ({ look, kind }: { look: Look; kind?: RankedDailyBoonKind }) =>
  <span className="training-art daily-icon-art" data-boon={kind} aria-hidden="true">
    <Glyph name={look.glyph} className={'daily-icon-glyph ' + look.toneClass} />
  </span>;

// --- DECKSETS ---
type DecksetStageProps = {
  day: string; refreshes: readonly number[]; chosen: readonly number[];
  onToggle: (slot: number) => void; onRefresh: (slot: number) => void;
};

/** One deckset slot: the Training deckset tile, its info button, and its own Refresh. */
function DecksetTile({ day, slot, refreshes, isChosen, onToggle, onRefresh, onView }: {
  day: string; slot: number; refreshes: number; isChosen: boolean;
  onToggle: () => void; onRefresh: () => void; onView: (name: string, cards: readonly CardId[]) => void;
}) {
  const id = rankedDailyDecksetAt(day, slot, refreshes);
  if (!id) return null;
  const deck = namedDeckset(id);
  const cards = sandboxDeckCards(id);
  const splash = decksetSplashOf(id);
  const name = deck?.name ?? decksetShortName(id);
  const refreshesLeft = RANKED_DAILY_DECKSET_REFRESHES - refreshes;
  return <div className="training-custom-tile daily-pick-tile">
    <EntryButton entry={{ id, name, ...(deck?.blurb && { blurb: deck.blurb }), icon: splash ? undefined : decksetIconOf(id) }}
      preview={splash ? <DecksetSplash src={splash} icon={decksetIconOf(id)} /> : null}
      details={<DecksetKeywordBadges cards={cards} />} isActive={isChosen} onPick={onToggle} />
    <InfoButton name={name} label="View cards" onInfo={() => onView(name, cards)} />
    <Button variant="menu" className="daily-refresh" disabled={refreshesLeft <= 0} onClick={onRefresh}
      aria-label={'Refresh ' + name + ', ' + refreshesLeft + ' left'}>
      <Glyph name="cards" className="mr-1.5 size-3.5" />Refresh ({refreshesLeft})
    </Button>
  </div>;
}

/** Three deckset slots in an even row; tap to keep, "i" to see the cards, Refresh to swap that slot. */
export function DecksetStage({ day, refreshes, chosen, onToggle, onRefresh }: DecksetStageProps) {
  const [viewed, setViewed] = useState<{ name: string; cards: readonly CardId[] } | null>(null);
  const slots = Array.from({ length: RANKED_DAILY_DECKSET_SLOTS }, (_, slot) => slot);
  return <>
    <TileRow count={RANKED_DAILY_DECKSET_SLOTS} label="Choose 1 to 3 decksets">
      {slots.map(slot => <DecksetTile key={slot} day={day} slot={slot} refreshes={refreshes[slot] ?? 0} isChosen={chosen.includes(slot)}
        onToggle={() => onToggle(slot)} onRefresh={() => onRefresh(slot)} onView={(name, cards) => setViewed({ name, cards })} />)}
    </TileRow>
    {viewed && <PileDialog pile="deck" cards={viewed.cards} showCardPower={false} groupByRarity titleOverride={viewed.name}
      attacker={DECK_PREVIEW_PLAYER} usesSpent={{}} killsThisTurn={0} focusCloseOnOpen onClose={() => setViewed(null)} />}
  </>;
}

// --- CURSE OR BLESSING ---
/** The glossary word whose icon stands for each boon stat. */
const STAT_TERMS: Partial<Record<BorrowedStat, string>> = {
  meleePercent: 'Melee', rangePercent: 'Range', magicPercent: 'Magic', afflictionDamagePercent: 'Affliction',
  bleedDamagePercent: 'Bleed', shieldPercent: 'Guard', shieldFlat: 'Guard', healingPercent: 'Healing', accuracyPercent: 'Accuracy',
};
const ENERGY_LOOK: Look = { glyph: 'bolt', toneClass: 'text-energy' };
const CURSE_LOOK: Look = { glyph: 'skull', toneClass: 'text-hex' };
const BLESSING_LOOK: Look = { glyph: 'heart', toneClass: 'text-heal' };

/** The icon for a boon's main stat. */
const boonLook = (stat: BorrowedStat): Look => lookOfTerm(STAT_TERMS[stat] ?? '') ?? ENERGY_LOOK;

/** A boon's rules split into its upside (green) and, for Curses, its drawback (red). */
const BoonLines = ({ detail }: { detail: string }) =>
  <span className="daily-boon-lines">
    {detail.split(/(?<=\.) /).map(line => line.startsWith('-')
      ? <span key={line} className="text-hp">− {line.slice(1)}</span>
      : <span key={line} className="text-heal">+ {line.replace(/^\+/, '')}</span>)}
  </span>;

const SIDES: Record<RankedDailyBoonKind, { name: string; blurb: string; look: Look }> = {
  curse: { name: 'Curse', blurb: 'A big upside that comes with a drawback. Pick 1 of 3.', look: CURSE_LOOK },
  blessing: { name: 'Blessing', blurb: 'A smaller upside with no drawback. Pick 1 of 3.', look: BLESSING_LOOK },
};

/** The first choice: Curse or Blessing. */
export function BoonSideStage({ onSide }: { onSide: (kind: RankedDailyBoonKind) => void }) {
  return <TileRow count={2} label="Choose a Curse or a Blessing">
    {(['curse', 'blessing'] as const).map(kind => <div key={kind} className="training-custom-tile daily-pick-tile">
      <EntryButton entry={{ id: kind, name: SIDES[kind].name, blurb: SIDES[kind].blurb }} preview={<IconArt look={SIDES[kind].look} kind={kind} />}
        isActive={false} onPick={() => onSide(kind)} />
    </div>)}
  </TileRow>;
}

/** The three Curses or Blessings on offer. */
export function BoonStage({ offers, selected, onSelect }: { offers: readonly RankedDailyBoon[]; selected: number | null; onSelect: (index: number) => void }) {
  return <TileRow count={offers.length} label="Choose one">
    {offers.map((boon, index) => <div key={boon.id} className="training-custom-tile daily-pick-tile">
      <EntryButton entry={{ id: boon.id, name: boon.name, nameClass: boon.kind === 'curse' ? 'text-hex' : 'text-heal' }}
        preview={<IconArt look={boonLook(boon.stat)} kind={boon.kind} />} details={<BoonLines detail={boon.detail} />}
        isActive={selected === index} onPick={() => onSelect(index)} />
    </div>)}
  </TileRow>;
}

// --- EQUIPMENT ---
type GearItem = NonNullable<ReturnType<typeof equipmentItem>>;

/** Full text of one piece of gear: description, bullets and flavour. */
function GearInfo({ item, onClose }: { item: GearItem; onClose: () => void }) {
  return <ModalDialog title={item.name} onDismiss={onClose}
    actions={<Button variant="menuPrimary" className="col-span-2" autoFocus onClick={onClose}>OK</Button>}>
    <p className="mb-2 text-ink-muted">{item.rarity} {item.slot === 'ring' ? 'Ring' : 'Amulet'} · {item.family}</p>
    <p className="mb-2 text-ink">{item.description}</p>
    {'flavor' in item && item.flavor && <p className="italic text-ink-muted">{item.flavor}</p>}
  </ModalDialog>;
}

/** A row of amulets or rings in framed tiles; tap toggles a pick, "i" shows the full text. */
export function GearStage({ ids, chosen, onToggle }: { ids: readonly string[]; chosen: readonly number[]; onToggle: (index: number) => void }) {
  const [info, setInfo] = useState<GearItem | null>(null);
  return <>
    <TileRow count={ids.length} label="Choose equipment">
      {ids.map((id, index) => {
        const item = equipmentItem(id);
        if (!item) return null;
        return <div key={id} className="training-custom-tile daily-pick-tile">
          <EntryButton entry={{ id, name: item.name, blurb: item.description }}
            preview={<span className="training-art daily-icon-art" aria-hidden="true"><EquipmentArt item={item} className="daily-gear-art" size={56} /></span>}
            details={<span className="daily-gear-rarity" data-rarity={item.rarity}>{item.rarity}</span>}
            isActive={chosen.includes(index)} onPick={() => onToggle(index)} />
          <InfoButton name={item.name} label="Details" onInfo={() => setInfo(item)} />
        </div>;
      })}
    </TileRow>
    {info && <GearInfo item={info} onClose={() => setInfo(null)} />}
  </>;
}
