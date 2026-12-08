// ===================================================================
// RANKED DAILY OPENING STAGES
// The Daily Run's non-card steps (Sam, 2026-12-08): pick 1 to 3 of 3
// decksets (2 refreshes per slot), take a Curse or a Blessing after the 5th
// pick, then 1 of 3 amulets and 2 of 5 rings. Offers come from
// shared/game/rankedDaily.ts; the server checks every pick again.
// ===================================================================

import { equipmentItem } from '../../../shared/game/equipmentCatalog';
import {
  RANKED_DAILY_DECKSET_REFRESHES, RANKED_DAILY_DECKSET_SLOTS, rankedDailyDecksetAt,
  type RankedDailyBoon, type RankedDailyBoonKind,
} from '../../../shared/game/rankedDaily';
import { decksetShortName } from '../../../shared/game/sandboxDecks';
import { decksetIconOf } from '../../content/decksetIcon';
import { decksetSplashOf } from '../../content/decksetSplash';
import { ProgressiveImg } from '../ui/ProgressiveImage';
import { EquipmentArt } from './EquipmentArt';
import './rankedDailyOpening.css';

// --- DECKSETS ---
type DecksetStageProps = {
  day: string; refreshes: readonly number[]; chosen: readonly number[];
  onToggle: (slot: number) => void; onRefresh: (slot: number) => void;
};

/** One deckset slot: splash art, name, and its own Refresh button. */
function DecksetTile({ day, slot, refreshes, isChosen, onToggle, onRefresh }: {
  day: string; slot: number; refreshes: number; isChosen: boolean; onToggle: () => void; onRefresh: () => void;
}) {
  const id = rankedDailyDecksetAt(day, slot, refreshes);
  if (!id) return null;
  const splash = decksetSplashOf(id);
  const icon = decksetIconOf(id);
  const refreshesLeft = RANKED_DAILY_DECKSET_REFRESHES - refreshes;
  return <div className="daily-pick-tile" data-selected={isChosen || undefined}>
    <button type="button" className="daily-pick-face" aria-pressed={isChosen} onClick={onToggle}>
      <span className="daily-deckset-art" aria-hidden="true">
        {splash && <ProgressiveImg src={splash} alt="" decoding="async" />}
        {icon && <img className="daily-deckset-mark" src={icon} alt="" />}
      </span>
      <strong>{decksetShortName(id)}</strong>
    </button>
    <button type="button" className="daily-refresh" disabled={refreshesLeft <= 0} onClick={onRefresh}
      aria-label={'Refresh ' + decksetShortName(id) + ', ' + refreshesLeft + ' left'}>Refresh ({refreshesLeft})</button>
  </div>;
}

/** Three deckset slots in an even row; tap to keep, Refresh to swap that slot. */
export function DecksetStage({ day, refreshes, chosen, onToggle, onRefresh }: DecksetStageProps) {
  const slots = Array.from({ length: RANKED_DAILY_DECKSET_SLOTS }, (_, slot) => slot);
  return <section className="daily-pick-row" aria-label="Choose 1 to 3 decksets">
    {slots.map(slot => <DecksetTile key={slot} day={day} slot={slot} refreshes={refreshes[slot] ?? 0} isChosen={chosen.includes(slot)}
      onToggle={() => onToggle(slot)} onRefresh={() => onRefresh(slot)} />)}
  </section>;
}

// --- CURSE OR BLESSING ---
const SIDE_COPY: Record<RankedDailyBoonKind, { title: string; blurb: string }> = {
  curse: { title: 'Curse', blurb: 'A big upside with a drawback.' },
  blessing: { title: 'Blessing', blurb: 'A smaller upside, no drawback.' },
};

/** The first choice: Curse or Blessing. */
export function BoonSideStage({ onSide }: { onSide: (kind: RankedDailyBoonKind) => void }) {
  return <section className="daily-pick-row" data-count="2" aria-label="Choose a Curse or a Blessing">
    {(['curse', 'blessing'] as const).map(kind => <button type="button" key={kind} className="daily-pick-face daily-boon" data-boon={kind}
      onClick={() => onSide(kind)}>
      <strong>{SIDE_COPY[kind].title}</strong><span>{SIDE_COPY[kind].blurb}</span>
    </button>)}
  </section>;
}

/** The three Curses or Blessings on offer. */
export function BoonStage({ offers, selected, onSelect }: { offers: readonly RankedDailyBoon[]; selected: number | null; onSelect: (index: number) => void }) {
  return <section className="daily-pick-row" aria-label="Choose one">
    {offers.map((boon, index) => <button type="button" key={boon.id} className="daily-pick-face daily-boon" data-boon={boon.kind}
      aria-pressed={selected === index} data-selected={selected === index || undefined} onClick={() => onSelect(index)}>
      <strong>{boon.name}</strong><span>{boon.detail}</span>
    </button>)}
  </section>;
}

// --- EQUIPMENT ---
/** A row of amulets or rings; tapping toggles a pick. */
export function GearStage({ ids, chosen, onToggle }: { ids: readonly string[]; chosen: readonly number[]; onToggle: (index: number) => void }) {
  return <section className="daily-pick-row" data-count={ids.length} aria-label="Choose equipment">
    {ids.map((id, index) => {
      const item = equipmentItem(id);
      if (!item) return null;
      const isChosen = chosen.includes(index);
      return <button type="button" key={id} className="daily-pick-face daily-gear" aria-pressed={isChosen} data-selected={isChosen || undefined}
        title={item.description} onClick={() => onToggle(index)}>
        <EquipmentArt item={item} className="daily-gear-art" size={48} />
        <strong>{item.name}</strong><span>{item.description}</span>
      </button>;
    })}
  </section>;
}
