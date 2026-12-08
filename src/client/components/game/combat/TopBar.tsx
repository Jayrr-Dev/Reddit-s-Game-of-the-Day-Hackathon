// ===================================================================
// TOP BAR
// A thin strip (20px) across the top of a fight: the arena name on the left,
// the stop in the centre; run gold opens the right-hand panel and the
// tools, score and pause gear sit at the far right. Each hero carries its
// own HP plate on the field, so nothing per-hero is repeated up here.
// ===================================================================

import type { ReactNode } from 'react';
import { Glyph } from '../../ui/Glyph';
import { GoldAmount } from '../GoldAmount';
import { SettingsDialog } from '../menu/SettingsDialog';

// --- TYPES ---
export type TopBarProps = {
  location: string;
  where: string;
  score: number;
  scoreUnit?: string;
  runGold?: number | undefined;
  onOpenDeck: () => void;
  deckLabel?: string;
  deckDisabled?: boolean;
  onOpenCharacter: () => void;
  onOpenTestCards?: (() => void) | undefined;
  testCardsDisabled?: boolean;
  onOpenMenu: () => void;
  directSettings?: { controls: ReactNode; onOpenChange: (open: boolean) => void } | undefined;
  /** When set, an Exit Battle button sits in the top-left corner. */
  onExitBattle?: (() => void) | undefined;
};

const BattleGear = ({ label, onClick }: { label: string; onClick: () => void }) => (
  <button type="button" onClick={onClick} aria-label={label}
    // Preserve the icon footprint and enlarged tap area of the battle gear.
    className="relative grid size-5 place-items-center rounded-full text-accent before:absolute before:-inset-2.5 before:content-[''] active:scale-95">
    <Glyph name="cog" className="size-3.5" />
  </button>
);

// --- COMPONENT ---
/** Renders the strip. */
export const TopBar = ({
  location,
  where,
  score,
  scoreUnit = 'pts',
  runGold,
  onOpenMenu,
  directSettings,
  onOpenDeck,
  deckLabel = 'View deck',
  deckDisabled = false,
  onOpenCharacter,
  onOpenTestCards,
  testCardsDisabled = false,
  onExitBattle,
}: TopBarProps) => (
  <header className="table-header relative z-(--combat-layer-top-bar) shrink-0">
    {/* Pinned under the arena plaque so the name keeps its centred plaque. */}
    {onExitBattle && (
      <button type="button" className="table-exit" title="Exit Battle" aria-label="Exit Battle" onClick={onExitBattle}>
        <Glyph name="back" className="size-3" />
        <span>Exit Battle</span>
      </button>
    )}
    <div className="table-brand">
      <strong title={location}>{location}</strong>
    </div>
    <span className="table-location" data-training-location={where === 'Illusion Training' ? '' : undefined}>{where}</span>
    <div className="table-tools">
      {/* First in the row: on wide screens it opens the empty right-hand panel. */}
      {runGold !== undefined && <span className="table-gold font-display font-bold text-accent [&_svg]:size-3" title="Run gold"><GoldAmount amount={runGold}/></span>}
      <button type="button" title="Character sheet" aria-label="Character sheet" onClick={onOpenCharacter}>
        <Glyph name="bag" className="size-3.5" />
      </button>
      <button
        type="button"
        className="table-book"
        aria-label={deckLabel}
        title={deckLabel}
        aria-haspopup="dialog"
        disabled={deckDisabled}
        onClick={onOpenDeck}
      >
        <svg viewBox="0 0 24 20" fill="currentColor" aria-hidden="true">
          <path d="M2 2q5-2 9 1v14q-5-3-9-1zm20 0q-5-2-9 1v14q5-3 9-1z" />
        </svg>
      </button>
      {onOpenTestCards && <button type="button" title="Add a test card" aria-label="Add a test card" aria-haspopup="dialog"
        disabled={testCardsDisabled} onClick={onOpenTestCards}><Glyph name="cards" className="size-3.5" /></button>}
      <span className="font-display font-bold text-accent">{score} {scoreUnit}</span>
      {directSettings ? <SettingsDialog onOpenChange={directSettings.onOpenChange}
        renderTrigger={open => <BattleGear label="Settings" onClick={open} />}>
        {directSettings.controls}
      </SettingsDialog> : <BattleGear label="Pause menu" onClick={onOpenMenu} />}
    </div>
  </header>
);
