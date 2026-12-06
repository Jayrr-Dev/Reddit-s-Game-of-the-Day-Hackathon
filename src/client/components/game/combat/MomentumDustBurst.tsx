// ===================================================================
// MOMENTUM DUST BURST
// A Momentum blow landing: a shock ring and puffs of dust thrown out
// from the target, bigger and denser at each Momentum tier. The top
// tier (x2) also shakes the field. Styles: index.css "MOMENTUM DUST".
// ===================================================================

import { useEffect, useRef, type CSSProperties } from 'react';
import type { MomentumDust } from '../../../lib/momentumImpact';
import { shakeElement } from '../../../lib/screenShake';

// --- CONSTANTS ---
/** Dust puffs per tier, spread evenly around the target. */
const PUFFS_PER_TIER = [0, 5, 7, 10] as const;
/** Field shake strength per tier (tier 1 does not shake). */
const SHAKE_PER_TIER = [0, 0, 0.6, 1.2] as const;

// --- COMPONENT ---
/** One dust burst, centred on the hit target (place on a fixed layer). */
export const MomentumDustBurst = ({ dust }: { dust: MomentumDust }) => {
  const ref = useRef<HTMLSpanElement>(null);
  // SHAKE: once, as the burst mounts.
  useEffect(() => {
    const scale = SHAKE_PER_TIER[dust.tier];
    const arena = ref.current?.closest('.fixed')?.parentElement;
    if (scale && arena) shakeElement(arena, scale);
  }, [dust.tier]);
  const puffs = PUFFS_PER_TIER[dust.tier];
  return <span ref={ref} className="momentum-dust" data-tier={dust.tier}
    style={{ left: dust.point.x, top: dust.point.y } as CSSProperties}>
    <span className="momentum-dust-ring" />
    {Array.from({ length: puffs }, (_, index) => <span key={index} className="momentum-dust-puff"
      style={{ '--puff-angle': `${(360 / puffs) * index + dust.id * 37}deg`, '--puff-delay': `${(index % 3) * 30}ms` } as CSSProperties} />)}
  </span>;
};
