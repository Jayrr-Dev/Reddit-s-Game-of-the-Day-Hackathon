import { useEffect, useState } from 'react';
import type { Point } from '../../../hooks/useCardDrag';
import { playSound } from '../../../lib/gameAudio';
import { shakeElement } from '../../../lib/screenShake';
import { FireCrash } from './FireCrash';
import { FuneralMeteor } from './FuneralMeteor';

/** One BIG meteor: a single impact point, independent of the number of enemies hit. */
export function FuneralStarImpact({ point, size, flight, reduced }: {
  point: Point; size: number; flight: number; reduced: boolean;
}) {
  const [phase, setPhase] = useState<'falling' | 'landed' | 'done'>('falling');
  useEffect(() => {
    const land = window.setTimeout(() => {
      setPhase('landed');
      // IMPACT: the barrel's boom and a heavy shake on top of the fire crash.
      playSound('barrelExplosion', .8, 1);
      if (!reduced) shakeElement(document.body, 2);
    }, flight);
    const remove = window.setTimeout(() => setPhase('done'), flight + 1280);
    return () => { window.clearTimeout(land); window.clearTimeout(remove); };
  }, [flight, reduced]);
  if (phase === 'done') return null;
  return <div className="pointer-events-none fixed inset-0 z-[43]" aria-hidden="true">
    {phase === 'falling' && !reduced && <FuneralMeteor x={point.x} y={point.y} size={size * .7} duration={flight} />}
    {phase === 'landed' && <div data-funeral-star-impact className="absolute -translate-1/2"
      style={{ left: point.x, top: point.y, width: reduced ? size * .6 : size, height: reduced ? size * .6 : size }}>
      <FireCrash stacks={20} damage={20} compact={reduced} barrel={!reduced} />
    </div>}
  </div>;
}
