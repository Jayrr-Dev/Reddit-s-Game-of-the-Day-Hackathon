import { memo, useEffect, useState, type CSSProperties } from 'react';
import { BurnEffect } from './BurnEffect';
import { seeded } from '../../../lib/seeded';
import './pov-burn.css';

const EMBER_COUNT = 30;

const emberStyle = (id: number, index: number): CSSProperties => {
  const seed = id * 53 + index;
  const side = index % 2 === 0 ? -1 : 1;
  const distance = seeded(seed, 1) ** 1.65 * 42;
  return {
    left: `${side < 0 ? 3 + distance : 97 - distance}%`,
    bottom: `${seeded(seed, 2) * 12 - 3}%`,
    '--ember-drift': `${side * (3 + seeded(seed, 3) * 9)}vw`,
    '--ember-rise': `-${12 + seeded(seed, 4) * 43}vh`,
    '--ember-time': `${590 + seeded(seed, 5) * 660}ms`,
    '--ember-delay': `${seeded(seed, 6) * 120}ms`,
    '--ember-size': `${1.1 + seeded(seed, 7) * 2.8}px`,
    '--ember-tilt': `${side * (15 + seeded(seed, 8) * 29)}deg`,
  } as CSSProperties;
};

/** A brief first-person flare. The center stays clear for combat and targeting. */
export const PovBurn = ({ id, strength }: { id: number; strength: number }) => (
  <div className="pov-burn" data-pov-burn-tick style={{ '--burn-peak': Math.min(.86, .43 + strength * .17) } as CSSProperties}>
    <div className="pov-burn__flames">
      <span><BurnEffect stacks={strength >= 1.3 ? 10 : 5} compact /></span>
      <span><BurnEffect stacks={strength >= 1.3 ? 10 : 5} compact /></span>
    </div>
    <div className="pov-burn__rim" />
    {Array.from({ length: EMBER_COUNT }, (_, index) => (
      <i key={index} className="pov-burn__ember" style={emberStyle(id, index)} />
    ))}
  </div>
);

const STACK_FOR_STAGE = [1, 5, 10, 20] as const;

/** The heat remains visible until Burn clears; the brief tick flare is separate. */
export const PovBurning = memo(function PovBurning({ stage }: { stage: number | undefined }) {
  const [linger, setLinger] = useState<number>();
  useEffect(() => {
    if (stage !== undefined) { setLinger(stage); return; }
    const timer = window.setTimeout(() => setLinger(undefined), 460);
    return () => window.clearTimeout(timer);
  }, [stage]);
  const shown = stage ?? linger;
  if (shown === undefined) return null;
  const stacks = STACK_FOR_STAGE[shown] ?? STACK_FOR_STAGE[0];
  return (
    <div className="pov-burning" data-pov-burn-stage={shown} data-burning={stage !== undefined || undefined}>
      <div className="pov-burning__heat" />
      <span className="pov-burning__side"><BurnEffect stacks={stacks} /></span>
      <span className="pov-burning__side"><BurnEffect stacks={stacks} /></span>
    </div>
  );
});
