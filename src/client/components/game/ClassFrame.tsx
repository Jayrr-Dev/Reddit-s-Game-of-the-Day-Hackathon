import type { StarterName } from '../../../shared/game/starters';
import { Glyph, type GlyphName } from '../ui/Glyph';
import { FantasyOrnament } from '../ui/FantasyOrnament';

const CLASS_PLAYSTYLE: Record<StarterName, { glyph: GlyphName; line: string }> = {
  Warrior: { glyph: 'battleAxe', line: 'Charge and close the gap. Strike hard, knock back enemies and reset your attacks.' },
  Mage: { glyph: 'swirl', line: 'Channel powerful spells that rain meteors, lasers and fire on the board.' },
  Hexer: { glyph: 'skull', line: 'Lay curses, control your enemies and shoot lightning from your fingertips.' },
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

/** Show the same illustrated class summary for campaign and Daily Run choices. */
export function ClassPresentation({ name, focus, selected }: {
  name: StarterName;
  focus: readonly string[];
  selected: boolean;
}) {
  return <>
    <ClassFrame name={name} />
    <span className="starter-art" data-style={name} aria-hidden="true" />
    <span className="starter-copy">
      <strong>{name}</strong>
      <span className="class-pick-focus">{focus.join(' · ')}</span>
      <span className="class-pick-blurb">{CLASS_PLAYSTYLE[name].line}</span>
    </span>
    {selected && <ClassSelectionCheck />}
  </>;
}
