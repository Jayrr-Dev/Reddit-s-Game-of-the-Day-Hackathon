import type { CSSProperties } from 'react';
import type { PhysicalGainTone } from '../../../lib/gainCircle';
import { seeded } from '../../../lib/seeded';
import './pov-buff-streaks.css';

const LANES = [5, 10, 16, 23, 31, 69, 77, 84, 90, 95] as const;

/** Tapering streaks rise at the edges, leaving the fight and the center icon clear. */
export const PovBuffStreaks = ({ id, kind, tone, delayMs }: {
  id: number; kind: string; tone: PhysicalGainTone; delayMs: number;
}) => (
  <div className="pov-buff-streaks" data-physical-buff={kind} data-tone={tone} aria-hidden="true">
    {LANES.map((left, index) => (
      <i key={left} style={{
        left: left + '%',
        bottom: (14 + seeded(id, index + 19) * 31) + '%',
        height: (9 + seeded(id, index + 31) * 16) + '%',
        '--streak-delay': delayMs + (index % 5) * 21 + 'ms',
        '--streak-time': (440 + seeded(id, index + 40) * 185) + 'ms',
      } as CSSProperties} />
    ))}
  </div>
);
