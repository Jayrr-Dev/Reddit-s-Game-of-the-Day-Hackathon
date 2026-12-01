import type { StarterName } from '../../../shared/game/starters';
import { Glyph, type GlyphName } from '../ui/Glyph';
import { FantasyOrnament } from '../ui/FantasyOrnament';

export const CLASS_PLAYSTYLE: Record<StarterName, { glyph: GlyphName; line: string }> = {
  Warrior: { glyph: 'battleAxe', line: 'Get close, strike hard, and hold the line.' },
  Mage: { glyph: 'swirl', line: 'Cast elemental spells and keep your options open.' },
  Hexer: { glyph: 'skull', line: 'Lay curses and make the enemy’s next move hurt.' },
  Archer: { glyph: 'bow', line: 'Strike from range and reposition before they close in.' },
};

export function ClassSelectionCheck() {
  return <svg className="starter-tick" width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m5 12 4.5 4.5L19 7" stroke="currentColor" strokeWidth="3.7" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

export function ClassFrame({ name }: { name: StarterName }) {
  return <>
    <FantasyOrnament />
    <span className="class-pick-emblem" aria-hidden="true"><Glyph name={CLASS_PLAYSTYLE[name].glyph} /></span>
  </>;
}
