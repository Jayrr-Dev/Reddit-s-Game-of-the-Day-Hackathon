import { memo, useId, type CSSProperties, type ReactNode } from 'react';
import { burnVisualTier, BURN_RIM } from '../../../lib/burnVisual';
import './burn-effect.css';

// Alternating heights and staggered phases keep the lower edge uneven.
const FLAME_TONGUES = [
  [1, 37, 24], [11, 55, 25], [22, 66, 21], [32, 85, 25],
  [43, 108, 29], [53, 143, 39], [63, 93, 24], [73, 69, 24],
  [84, 61, 25], [96, 43, 24],
] as const;

const DENSE_TONGUES = FLAME_TONGUES.filter((_, i) => i === 1 || i === 3 || i === 5 || i === 8);
const EMBERS = [[9,-13],[18,8],[31,-12],[42,16],[57,-23],[67,14],[80,-11],[92,16]] as const;

/** A soft-edged outer tongue, an orange body and a narrow bright core. */
const FlameTongues = memo(function FlameTongues({ compact }: { compact: boolean }) {
  const id = useId();
  return (
    <div className="burn-tongues">
      <svg className="burn-paint" width="0" height="0">
        <defs>
          <linearGradient id={id + '-edge'} x2="0" y2="1" gradientUnits="objectBoundingBox">
            <stop stopColor="#df4a12" stopOpacity=".15" />
            <stop offset=".49" stopColor="#fa5417" stopOpacity=".64" />
            <stop offset=".87" stopColor="#fa7b22" />
            <stop offset="1" stopColor="#e84916" stopOpacity=".13" />
          </linearGradient>
          <linearGradient id={id + '-mid'} x2="0" y2="1" gradientUnits="objectBoundingBox">
            <stop stopColor="#ff841e" stopOpacity=".22" />
            <stop offset=".64" stopColor="#ffa832" />
            <stop offset=".89" stopColor="#ffca57" />
            <stop offset="1" stopColor="#f48c22" stopOpacity=".12" />
          </linearGradient>
          <linearGradient id={id + '-core'} x2="0" y2="1" gradientUnits="objectBoundingBox">
            <stop stopColor="#ffc05e" stopOpacity=".22" />
            <stop offset=".67" stopColor="#ffe9ab" />
            <stop offset="1" stopColor="#ffae39" stopOpacity=".15" />
          </linearGradient>
        </defs>
      </svg>
      {(compact ? DENSE_TONGUES : FLAME_TONGUES).map(([left, height, width], index) => (
        <svg key={left} className="burn-tongue" viewBox="0 0 60 92" preserveAspectRatio="none"
          style={{ left: left + '%', width: width + '%', height: height + '%', animationDelay: -(index * 137 % 710) + 'ms' }}>
          <g className={index % 2 === 0 ? 'burn-tongue-shape' : 'burn-tongue-shape burn-tongue-mirror'}>
            <path className="burn-tongue-edge" fill={`url(#${id}-edge)`} d="M19 87C6 82 3 66 12 51c-1 7 1 10 4 11C13 43 42 25 33 4c14 9 14 25 12 41 4-3 7-8 7-14 11 23 4 43-8 53-7 6-18 7-25 3Z" />
            <path className="burn-tongue-mid" fill={`url(#${id}-mid)`} d="M20 86C9 78 15 65 21 58c-2 7 0 11 4 12-4-19 18-28 14-44 8 9 7 26 3 36 4-1 6-5 8-9 4 12-1 24-8 30-7 6-15 8-22 3Z" />
            <path className="burn-tongue-core" fill={`url(#${id}-core)`} d="M26 87c-7-4-7-11-4-16 0 5 2 7 5 8-1-10 10-14 10-23 6 7 5 15 2 20 3 0 5-2 6-4 2 8-7 17-14 17-2 0-4-1-5-2Z" />
          </g>
        </svg>
      ))}
    </div>
  );
});

/** Render a preview pulse, or loop the flames while the host unit has Burn. */
export const BurnEffect = memo(function BurnEffect({ stacks = 0, impact = false, compact = false }: {
  stacks?: number;
  impact?: boolean;
  compact?: boolean;
}) {
  const stage = stacks > 0 ? burnVisualTier(stacks) : undefined;
  return (
    <div aria-hidden="true" className="burn-effect" data-compact-burn={compact || undefined} data-burn-stage={stage} data-burn-impact={impact || undefined}>
      <span className="burn-heat" />
      <span className="burn-bed">
        <span className="burn-sheet burn-sheet-left" />
        {!compact && <span className="burn-sheet burn-sheet-middle" />}
        {!compact && <span className="burn-sheet burn-sheet-right" />}
        <FlameTongues compact={compact} />
        {(stage === undefined || impact) && EMBERS.slice(0, compact ? 2 : stage === 0 ? 2 : stage === 1 ? 3 : stage === 2 ? 5 : undefined).map(([left, drift], index) => (
          <i key={left} className="burn-ember" style={{
            left: left + '%', '--burn-drift': drift + 'px', animationDelay: index * 35 + 'ms',
          } as CSSProperties} />
        ))}
      </span>
    </div>
  );
});

// --- BURN TICK SMOKE ---
// [left %, sideways drift px, start delay ms] for each dark puff. Sizes and colours live in burn-effect.css.
const SMOKE_PUFFS = [[34, -9, 0], [52, 6, 70], [66, 12, 150], [45, -4, 230]] as const;

/** A short plume of black smoke that rises off the flames when Burn deals its damage. */
const BurnSmoke = () => (
  <span className="burn-smoke">
    {SMOKE_PUFFS.map(([left, drift, delay]) => (
      <i key={left} className="burn-smoke-puff" style={{
        left: left + '%', '--smoke-drift': drift + 'px', animationDelay: delay + 'ms',
      } as CSSProperties} />
    ))}
  </span>
);

// --- UNIT BURN ---
/**
 * Keeps the fire anchored to the unit, including its last hit and death. Each Burn tick (a new
 * hitId) remounts the swell wrapper, so the standing fire flares bigger once and smoke rises.
 */
export const UnitBurn = ({ stacks, hitId, dying, compact = false, surround = false }: { stacks: number; hitId: number | null; dying: boolean; compact?: boolean; surround?: boolean }) =>
  stacks <= 0 && hitId === null ? null : (
    <div className="unit-burn" data-fading={dying || undefined} data-burn-layer={burnVisualTier(stacks)} data-burn-surround={surround || undefined} aria-hidden="true">
      {!surround && stacks > 0 && (
        <div key={hitId ?? 'idle'} className="burn-swell" data-burn-ticked={hitId !== null || undefined}>
          <BurnEffect stacks={stacks} compact={compact} />
        </div>
      )}
      {!surround && hitId !== null && stacks <= 0 && <BurnEffect key={hitId} stacks={1} compact={compact} impact />}
      {hitId !== null && <BurnSmoke key={'smoke-' + hitId} />}
    </div>
  );

/** Paint an alpha rim and layer the fire around the pose, not across the face. */
export function SpriteBurn({ stacks, hitId, compact = false, children }: {
  stacks: number; hitId: number | null; compact?: boolean; children: ReactNode;
}) {
  const id = 'sprite-burn-' + useId();
  const active = stacks > 0 || hitId !== null;
  const tier = burnVisualTier(stacks);
  const rim = BURN_RIM[tier];
  const simple = compact;
  return <div className="relative h-full w-full">
    {active && !simple && <svg aria-hidden="true" className="absolute size-0">
      <defs>
        <filter id={id} x="-25%" y="-25%" width="150%" height="150%" colorInterpolationFilters="sRGB">
          <feMorphology in="SourceAlpha" operator="dilate" radius={rim.spread} result="outside" />
          <feTurbulence type="fractalNoise" baseFrequency=".09 .035" numOctaves="2" seed="4" result="noise" />
          <feOffset in="noise" dy="0" result="flow">
            <animate attributeName="dy" values="0;-18;-34;0" dur="1.5s" repeatCount="indefinite" />
          </feOffset>
          <feDisplacementMap in="outside" in2="flow" scale={rim.distortion} xChannelSelector="R" yChannelSelector="G" result="licks" />
          <feComposite in="licks" in2="SourceAlpha" operator="out" result="edge" />
          <feFlood floodColor="#ff5720" floodOpacity={rim.flame} result="orange" />
          <feComposite in="orange" in2="edge" operator="in" result="fire" />
          <feGaussianBlur in="fire" stdDeviation={rim.blur} result="glow" />
          <feMorphology in="SourceAlpha" operator="dilate" radius={rim.spread / 2} result="rim" />
          <feFlood floodColor="#ffcb56" floodOpacity={rim.core} result="gold" />
          <feComposite in="gold" in2="rim" operator="in" result="core" />
          <feMerge><feMergeNode in="glow" /><feMergeNode in="fire" /><feMergeNode in="core" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
    </svg>}
    <div className="relative h-full w-full" data-sprite-burn={active ? (simple ? 'compact' : 'full') : undefined}
      data-burn-layer={active ? tier : undefined}
      style={active && !simple ? { '--sprite-burn-filter': 'url(#' + id + ')' } as CSSProperties : undefined}>{children}</div>
  </div>;
}
