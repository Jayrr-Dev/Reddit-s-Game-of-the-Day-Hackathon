import { getCard, type CardId } from '../../../shared/game/cards';
import type { StarterName } from '../../../shared/game/starters';
import { Glyph, type GlyphName } from '../ui/Glyph';
import { FantasyOrnament } from '../ui/FantasyOrnament';

const CLASS_PLAYSTYLE: Record<StarterName, { glyph: GlyphName; line: string }> = {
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

/** Show the same illustrated class summary for campaign and Daily Run choices. */
export function ClassPresentation({ name, focus, cards, selected }: {
  name: StarterName;
  focus: readonly string[];
  cards: readonly CardId[];
  selected: boolean;
}) {
  const counts = new Map<CardId, number>();
  for (const id of cards) counts.set(id, (counts.get(id) ?? 0) + 1);
  return <>
    <ClassFrame name={name} />
    <span className="starter-art" data-style={name} aria-hidden="true" />
    <span className="starter-copy">
      <strong>{name}</strong>
      <span className="class-pick-focus">{focus.join(' · ')}</span>
      <span className="class-pick-blurb">{CLASS_PLAYSTYLE[name].line}</span>
      <span className="class-pick-pack">
        <span className="class-pick-pack-label">Starting cards</span>
        {[...counts].map(([id, count]) => <span key={id}>{getCard(id).name}{count > 1 && <small> ×{count}</small>}</span>)}
      </span>
    </span>
    {selected && <ClassSelectionCheck />}
  </>;
}
