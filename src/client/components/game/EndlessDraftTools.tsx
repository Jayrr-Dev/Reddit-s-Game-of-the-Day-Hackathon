import { dailyModeName } from '../../../shared/game/features';
import { useState } from 'react';
import type { CardId } from '../../../shared/game/cards';
import { createCombatant } from '../../../shared/game/combatant';
import { Glyph } from '../ui/Glyph';
import { IconButton } from '../ui/IconButton';
import { MenuBackButton } from '../ui/MenuBackButton';
import { PileDialog } from './combat/PileDialog';
import { MysteryChest } from './menu/MysteryChest';

const PREVIEW = createCombatant(66, 66);

/** Keep draft navigation outside the card list so it never takes a pick's space. */
export function EndlessDraftTools({ cards, level, savedBoxes, busy, onExit, onDiscard, onProfile }: {
  cards: readonly CardId[]; level: number; /** Pandora's Boxes saved for a wave break in this run. */ savedBoxes: number; busy: boolean; onExit: () => void; onDiscard: () => void; onProfile: () => void;
}) {
  const [deckOpen, setDeckOpen] = useState(false);
  return <>
    <div className="endless-draft-chrome absolute z-10 pointer-events-none">
      <MenuBackButton className="pointer-events-auto" label={'Back to ' + dailyModeName() + ' menu'} disabled={busy} onClick={onExit} />
      <nav className="absolute right-3 top-3 flex items-center gap-1.5" aria-label="Draft controls">
        <IconButton icon="cards" className="draft-tool disabled:opacity-45" label="View drafted deck" aria-haspopup="dialog"
          disabled={!cards.length || busy} onClick={() => setDeckOpen(true)} />
        {savedBoxes > 0 && <span className="draft-tool draft-profile draft-boxes" role="img" title="Pandora's Box saved for a wave break"
          aria-label={savedBoxes + " Pandora's Box saved for a wave break"}><MysteryChest className="draft-box-art" /> {savedBoxes}</span>}
        <button type="button" className="draft-tool draft-profile" title="Profile" aria-label={'Profile, Level ' + level}
          disabled={busy} onClick={onProfile}><Glyph name="breastplate" className="size-4" /> Lv {level}</button>
        <span className="draft-exit-group">
          <button type="button" className="draft-tool draft-exit disabled:opacity-45" aria-label="Discard draft" aria-haspopup="dialog"
            disabled={busy} onClick={onDiscard}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
              strokeLinecap="round" strokeLinejoin="round" className="size-4" aria-hidden="true">
              <path d="M12 4H5v16h7m-2-8h10m-4-4 4 4-4 4" />
            </svg>
          </button>
          <span className="draft-exit-tooltip" role="tooltip" aria-hidden="true">Discard draft</span>
        </span>
      </nav>
    </div>
    {deckOpen && <PileDialog pile="deck" titleOverride="Drafted deck" cards={cards} attacker={PREVIEW}
      killsThisTurn={0} usesSpent={{}} onClose={() => setDeckOpen(false)} />}
  </>;
}
