// ===================================================================
// POV GAIN CIRCLE
// When you heal or gain a buff, a magic circle opens on your screen
// (the villain's eyes, like PovImpact's hits): it spins up from the
// middle, holds, then flares out. Which circle comes from gainCircleOf
// (a simple green one for a heal, one of its own per buff); its colour
// and the icon in the middle come from POP_LOOK. The circle itself is
// the shared MagicCircle, so there is one circle system.
// PERFORMANCE: transform and opacity only; it fades itself out.
// ===================================================================

import type { CSSProperties } from 'react';
import type { PlayerHitPop } from '../../../hooks/useHitPops';
import { gainCircleOf } from '../../../lib/gainCircle';
import { spread } from '../../../lib/seeded';
import { POP_LOOK, toneVarOf } from '../../../content/visuals';
import { Glyph } from '../../ui/Glyph';
import { MagicCircle } from '../fx/MagicCircle';
import { GainLine, popLabelStyle } from './HitNumbers';

const HEAL_NUMBER_SCALE = 1.3;

/** Nearby heals vary their offsets without shifting when the view re-renders. */
const healLabelStyle = (pop: PlayerHitPop, delayMs: number): CSSProperties => {
  const style = popLabelStyle(pop.labelSlot, delayMs + 90);
  if (!pop.labelSlot) return style;
  return { ...style, marginLeft: spread(pop.id, 13) * 25, marginTop: spread(pop.id, 19) * 19 };
};

// --- COMPONENT ---
/** One gain's circle over the whole view; nothing for hits, Guard or debuffs. */
export const PovGainCircle = ({ pop, delayMs = 0 }: { pop: PlayerHitPop; delayMs?: number }) => {
  const circle = gainCircleOf(pop);
  if (!circle || pop.kind === 'hit') return null;
  const look = POP_LOOK[pop.kind];
  const style: CSSProperties = { color: toneVarOf(look), animationDelay: `${delayMs}ms` };
  return (
    <>
      <span className="pov-gain-circle" data-gain={pop.kind === 'heal' ? 'heal' : 'buff'} style={style}>
        <MagicCircle complexity={circle.complexity} seed={circle.seed} color="currentColor" />
        {pop.kind !== 'heal' && <Glyph name={look.glyph} className="pov-gain-circle-glyph" />}
      </span>
      {pop.kind === 'heal' && (
        <span className="pov-heal-value combat-pop-label" style={healLabelStyle(pop, delayMs)}>
          <GainLine kind="heal" amount={pop.amount} typical={pop.typical} sizeMultiplier={HEAL_NUMBER_SCALE} />
        </span>
      )}
    </>
  );
};
