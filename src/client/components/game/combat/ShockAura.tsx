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
