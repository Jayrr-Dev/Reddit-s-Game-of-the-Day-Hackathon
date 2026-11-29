// ===================================================================
// MOVE FAIL POPS
// Text feedback when a Pull or Push cannot move its target.
// ===================================================================

import { HealthOutcomeLabel } from './HitNumbers';
import type { FailPop } from '../../../hooks/useMoveFailPops';

// --- COMPONENT ---
/** Shows the outcome over the unit without blocking input. */
export const MoveFailPops = ({ pops }: { pops: readonly FailPop[] }) => (
  <div className="pointer-events-none fixed inset-0 z-40" aria-live="polite">
    {pops.map((pop) => (
      <HealthOutcomeLabel key={pop.id} word="Resisted" style={{ left: pop.point.x, top: pop.point.y }} />
    ))}
  </div>
);
