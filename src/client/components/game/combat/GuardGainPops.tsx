// ===================================================================
// GUARD GAIN POPS
// When you gain Guard, a bare shield + "+N" in the Guard chip's
// colour (no background) floats up from the Guard shield and fades out.
// The pop is right-aligned to the shield and grows leftward, so a wide
// number never spills right onto the draw pile next to the shield.
// ===================================================================

import { STATUS_LOOK } from '../../../content/visuals';
import { useGainPops } from '../../../hooks/useGainPops';
import { DEFAULT_TYPICAL_HIT, popFontPx } from '../../../lib/popSize';
import { Glyph } from '../../ui/Glyph';

// --- CONSTANTS ---
/** Gains are drawn smaller than damage numbers of the same amount. */
const GAIN_SCALE = 0.6;

// --- COMPONENT ---
/** Renders the floating "+N" Guard gains, right-aligned above their parent (the Guard shield). */
export const GuardGainPops = ({ guard }: { guard: number }) => {
  const pops = useGainPops(guard);
  return (
    <div className="pointer-events-none absolute right-0 bottom-full">
      {pops.map((pop) => (
        <span
          key={pop.id}
          className={`absolute right-0 bottom-0 flex items-center gap-0.5 font-display font-black whitespace-nowrap animate-gain-float drop-shadow-[0_0_3px_black] [-webkit-text-stroke:1px_var(--color-surface-sunken)] ${STATUS_LOOK.guard.toneClass}`}
          style={{
            fontSize: popFontPx(pop.amount, DEFAULT_TYPICAL_HIT, GAIN_SCALE),
          }}
        >
          <Glyph name={STATUS_LOOK.guard.glyph} className="size-[0.9em]" />
          {`+${pop.amount}`}
        </span>
      ))}
    </div>
  );
};
