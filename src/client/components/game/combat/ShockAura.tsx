import './shock-aura.css';

// Three short branching arcs fire out of phase around the same unit.
const ARCS = [
  'M37 20 26 31 35 34 18 48 29 49 17 66 M26 31 16 34 12 44 M18 48 9 55',
  'M70 27 82 37 71 44 86 56 76 60 84 77 M82 37 90 33 94 42 M86 56 96 61',
  'M26 76 38 65 45 71 56 56 59 66 72 56 M38 65 34 57 M56 56 62 48',
] as const;

/** A persistent local crackle, distinct from the Shock damage burst. */
export const ShockAura = () => (
  <svg className="shock-aura" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
    {ARCS.map(arc => (
      <g className="shock-aura-arc" key={arc}>
        <path className="shock-aura-glow" d={arc} vectorEffect="non-scaling-stroke" />
        <path className="shock-aura-core" d={arc} vectorEffect="non-scaling-stroke" />
      </g>
    ))}
  </svg>
);
