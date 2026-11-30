import { useEffect, useState } from 'react';
import type { Point } from '../../../hooks/useCardDrag';
import { FallingFireball, FireCrash } from './FireCrash';

/** The spell has one impact point independent of the number of enemies hit. */
export function FuneralStarImpact({ point, size, flight, reduced }: {
  point: Point; size: number; flight: number; reduced: boolean;
}) {
  const [phase, setPhase] = useState<'falling' | 'landed' | 'done'>('falling');
  useEffect(() => {
    const land = window.setTimeout(() => setPhase('landed'), flight);
    const remove = window.setTimeout(() => setPhase('done'), flight + 1280);
    return () => { window.clearTimeout(land); window.clearTimeout(remove); };
  }, [flight]);
  if (phase === 'done') return null;
  return <div className="pointer-events-none fixed inset-0 z-[43]" aria-hidden="true">
    {phase === 'falling' && !reduced && <FallingFireball x={point.x} y={point.y}
      duration={flight} delay={0} power={20} scaleOverride={2.4} compact={false} />}
    {phase === 'landed' && <div data-funeral-star-impact className="absolute -translate-1/2"
      style={{ left: point.x, top: point.y, width: reduced ? size * .6 : size, height: reduced ? size * .6 : size }}>
      <FireCrash stacks={20} damage={20} compact={reduced} />
    </div>}
  </div>;
}
