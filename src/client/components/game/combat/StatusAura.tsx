// ===================================================================
// STATUS AURA
// The slow-turning sigil a unit wears while it carries a lasting status
// (Hex, Frost). One shell so every aura shares size, spin and fade:
// "waiting" is faint, "primed" is brighter and turns faster.
// PERFORMANCE: one element, transform and opacity only (index.css
// "STATUS AURA"); reduced motion holds a still sigil.
// ===================================================================

import type { ReactNode } from 'react';

// --- TYPES ---
export type StatusAuraState = 'waiting' | 'primed';

interface StatusAuraProps {
  /** Tailwind text colour; the sigil draws in currentColor. */
  toneClass: string;
  state: StatusAuraState;
  compact?: boolean;
  /** Sigil strokes on a 10 x 10 box. */
  children: ReactNode;
}

// --- COMPONENT ---
/** Renders a sigil centred over its parent's box. */
export const StatusAura = ({ toneClass, state, compact, children }: StatusAuraProps) => (
  <span
    className={`pointer-events-none absolute left-1/2 top-1/2 aspect-square w-[54.6%] -translate-x-1/2 -translate-y-1/2 ${toneClass}`}
    data-compact-hex-brand={compact || undefined}
    aria-hidden="true"
  >
    <span className="status-aura absolute inset-0" data-state={state}>
      <svg viewBox="0 0 10 10"
        className="status-aura-spin block size-full overflow-visible drop-shadow-[0_0_4px_currentColor]">
        <g className="status-aura-rest">{children}</g>
      </svg>
    </span>
  </span>
);
