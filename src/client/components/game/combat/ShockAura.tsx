import { effectTierOf } from '../../../lib/effectScale';
import './shock-aura.css';

// Three short branching arcs fire out of phase around the same unit.
const ARCS = [
  { bolt: 'M38 15 24 27 30 29 14 42 20 45 10 59 M24 27 15 25 10 33 M14 42 5 45',
    sparks: 'M37 23l3-2m-28 29-4 2m11 5-3 4' },
  { bolt: 'M65 21 83 28 76 35 92 42 81 51 88 55 82 68 M83 28 90 24 96 30 M92 42 97 44',
    sparks: 'M78 21l2-4m13 34 4 2m-9 7 4 2' },
  { bolt: 'M17 78 31 68 39 73 56 59 59 66 76 54 M31 68 27 61 M56 59 52 54 62 48',
    sparks: 'M21 71l-6-1m21 10 3-3m31-13 4-1' },
  { bolt: 'M25 16 40 25 35 36 53 42 48 52 70 64 M40 25 49 17 58 21 M48 52 37 60',
    sparks: 'M52 26l5 1m10 31 6-1' },
  { bolt: 'M68 9 56 27 66 34 48 50 56 55 36 80 M56 27 46 23 40 16 M50 65 62 75 72 69',
    sparks: 'M65 17l6-4m-27 64-5 6' },
  { bolt: 'M15 48 27 54 20 65 40 77 37 86 68 94 M40 77 53 72 61 78',
    sparks: 'M31 85l-3 5m29-12 7 2' },
] as const;

/** A persistent local crackle, distinct from the Shock damage burst. */
export const ShockAura = ({ stacks }: { stacks: number }) => {
  const tier = effectTierOf(stacks);
  return <svg className="shock-aura" data-shock-tier={tier} aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
    {ARCS.slice(0, 3 + tier).map(({ bolt, sparks }) => (
      <g className="shock-aura-arc" key={bolt}>
        <path className="shock-aura-glow" d={bolt} vectorEffect="non-scaling-stroke" />
        <path className="shock-aura-core" d={bolt} vectorEffect="non-scaling-stroke" />
        <path className="shock-aura-sparks" d={sparks} vectorEffect="non-scaling-stroke" />
      </g>
    ))}
  </svg>;
};

const APPLICATION_BOLT = 'M64 4 48 33 61 32 44 65 52 63 37 96 M53 24 37 22 24 35 M50 48 68 45 77 57 91 51 M44 65 29 60 14 72 M53 45 37 37 34 42';

/** A single bright strike at the instant Shock first takes hold. */
export const ShockApplication = ({ stacks, burst = false }: { stacks: number; burst?: boolean }) => {
  const tier = effectTierOf(stacks);
  const branches = tier >= 3 ? 'M70 19 86 20 95 42 M41 72 23 81 7 75 M47 43 31 47 16 36'
    : tier === 2 ? 'M59 23 77 24 91 38 M43 69 26 79 12 74' : tier === 1 ? 'M54 34 72 31 80 38' : '';
  const bolt = APPLICATION_BOLT + branches;
  return <svg className="shock-aura shock-application" data-shock-tier={tier} data-shock-burst={burst || undefined}
    viewBox="0 0 100 100" aria-hidden="true">
    <path className="shock-application-outer" d={bolt} />
    <path className="shock-application-core" d={bolt} />
    <path className="shock-aura-sparks" d="M21 50l-8-3m62-21 7-9m3 55 9 7m-66 3-4 8m46-23 2 7" />
  </svg>;
};
