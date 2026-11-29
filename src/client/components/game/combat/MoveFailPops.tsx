// ===================================================================
// MOVE FAIL POPS
// Text feedback when a Pull or Push cannot move its target.
// ===================================================================

import type { FailPop } from '../../../hooks/useMoveFailPops';

// --- COMPONENT ---
/** Shows the outcome over the unit without blocking input. */
export const MoveFailPops = ({ pops }: { pops: readonly FailPop[] }) => (
  <div className="pointer-events-none fixed inset-0 z-40" aria-live="polite">
    {pops.map((pop) => (
      <div
        key={pop.id}
        className="absolute -translate-x-1/2 -translate-y-1/2"
        style={{ left: pop.point.x, top: pop.point.y }}
      >
        <span className="animate-fail-pop block whitespace-nowrap text-base font-bold text-white [paint-order:stroke_fill] [-webkit-text-stroke:3px_black] motion-reduce:animate-none">
          Resisted
        </span>
      </div>
    ))}
  </div>
);
