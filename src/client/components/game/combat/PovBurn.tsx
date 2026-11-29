import type { CSSProperties } from 'react';
import { seeded } from '../../../lib/seeded';
import './pov-burn.css';

const EMBER_COUNT = 40;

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
  <div className="pov-burn" style={{ '--burn-peak': Math.min(.86, .43 + strength * .17) } as CSSProperties}>
    <div className="pov-burn__air"><span /><span /><span /></div>
    <div className="pov-burn__rim" />
    {Array.from({ length: EMBER_COUNT }, (_, index) => (
      <i key={index} className="pov-burn__ember" style={emberStyle(id, index)} />
    ))}
  </div>
);
