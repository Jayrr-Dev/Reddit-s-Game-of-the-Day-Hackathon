import './shock-aura.css';

// Three short branching arcs fire out of phase around the same unit.
const ARCS = [
  { bolt: 'M38 15 24 27 30 29 14 42 20 45 10 59 M24 27 15 25 10 33 M14 42 5 45',
    sparks: 'M37 23l3-2m-28 29-4 2m11 5-3 4' },
  { bolt: 'M65 21 83 28 76 35 92 42 81 51 88 55 82 68 M83 28 90 24 96 30 M92 42 97 44',
    sparks: 'M78 21l2-4m13 34 4 2m-9 7 4 2' },
  { bolt: 'M17 78 31 68 39 73 56 59 59 66 76 54 M31 68 27 61 M56 59 52 54 62 48',
    sparks: 'M21 71l-6-1m21 10 3-3m31-13 4-1' },
] as const;

/** A persistent local crackle, distinct from the Shock damage burst. */
export const ShockAura = () => (
  <svg className="shock-aura" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
    {ARCS.map(({ bolt, sparks }) => (
      <g className="shock-aura-arc" key={bolt}>
        <path className="shock-aura-glow" d={bolt} vectorEffect="non-scaling-stroke" />
        <path className="shock-aura-core" d={bolt} vectorEffect="non-scaling-stroke" />
        <path className="shock-aura-sparks" d={sparks} vectorEffect="non-scaling-stroke" />
      </g>
    ))}
  </svg>
);


const APPLICATION_BOLT = 'M64 4 48 33 61 32 44 65 52 63 37 96 M53 24 37 22 24 35 M50 48 68 45 77 57 91 51 M44 65 29 60 14 72 M53 45 37 37 34 42';

/** A single bright strike at the instant Shock first takes hold. */
export const ShockApplication = () => (
  <svg className="shock-aura shock-application" viewBox="0 0 100 100" aria-hidden="true">
    <path className="shock-application-outer" d={APPLICATION_BOLT} />
    <path className="shock-application-core" d={APPLICATION_BOLT} />
    <path className="shock-aura-sparks" d="M21 50l-8-3m62-21 7-9m3 55 9 7m-66 3-4 8m46-23 2 7" />
  </svg>
);
