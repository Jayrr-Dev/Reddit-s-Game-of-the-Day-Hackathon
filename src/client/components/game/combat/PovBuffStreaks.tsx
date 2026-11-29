import { useRef, type CSSProperties } from 'react';
import type { PhysicalGainTone } from '../../../lib/gainCircle';
import { POP_LOOK, toneVarOf } from '../../../content/visuals';
import type { PlayerHitPop } from '../../../hooks/useHitPops';
import { playSound } from '../../../lib/gameAudio';
import { seeded, spread } from '../../../lib/seeded';
import './pov-buff-streaks.css';

const LANES = [5, 9, 13, 18, 24, 29, 34, 40, 47, 54, 60, 66, 71, 76, 82, 87, 91, 95] as const;
const PHYSICAL_INK: Record<PhysicalGainTone, string> = { green: '#73f3a4', red: '#ff666b', white: '#fff' };

/** Tapering streaks rise at the edges, leaving the fight and the center icon clear. */
export const PovBuffStreaks = ({ pop, tone, delayMs }: {
  pop: PlayerHitPop; tone?: PhysicalGainTone | undefined; delayMs: number;
}) => {
  const { id, kind } = pop;
  const playedCleanse = useRef(false);
  if (kind === 'hit') return null;
  const color = tone ? PHYSICAL_INK[tone] : toneVarOf(POP_LOOK[kind]);
  return <div className="pov-buff-streaks" data-gain-streaks={kind} data-physical-buff={tone ? kind : undefined}
    data-tone={tone} style={{ color }} aria-hidden="true">
    {kind === 'cleanse' && <span className="pov-cleanse-wash" style={{ animationDelay: `${delayMs}ms` }}
      onAnimationStart={() => {
        if (playedCleanse.current) return;
        playedCleanse.current = true;
        playSound('cleansePowerUp', 1, .9);
      }} />}
    {LANES.map((left, index) => {
      const nearCenter = left >= 34 && left <= 66;
      return <i key={left} style={{
        left: left + spread(id, index + 8) * 1.7 + '%',
        bottom: (nearCenter ? 4 : 11) + seeded(id, index + 33) * (nearCenter ? 12 : 40) + '%',
        height: (nearCenter ? 5 : 9) + seeded(id, index + 63) * (nearCenter ? 10 : 16) + '%',
        '--streak-width': 2.2 + seeded(id, index + 87) * 1.6 + 'px',
        '--streak-tilt': spread(id, index + 121) * 5 + 'deg',
        '--streak-delay': delayMs + seeded(id, index + 153) * 145 + 'ms',
        '--streak-time': 650 + seeded(id, index + 183) * 250 + 'ms',
        '--streak-peak': nearCenter ? .66 : .72 + seeded(id, index + 211) * .26,
      } as CSSProperties} />;
    })}
  </div>;
};
