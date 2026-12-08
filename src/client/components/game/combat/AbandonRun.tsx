// ===================================================================
// ABANDON RUN
// The pause menu's way out of a run. One tap asks first; the second
// confirms. Abandoning ends the march like a defeat: the score so far
// is kept and the results screen follows.
// ===================================================================

import { useState } from 'react';
import { Button } from '../../ui/Button';

// --- COMPONENT ---
/** Renders "Abandon run", then a confirm / keep-going pair. */
export const AbandonRun = ({ onConfirm, daily = false }: { onConfirm: () => void; daily?: boolean }) => {
  const [isAsking, setIsAsking] = useState(false);
  if (!isAsking)
    return (
      <Button
        variant="menu"
        onClick={() => setIsAsking(true)}
      >
        Abandon run
      </Button>
    );
  return (
    <div className="grid w-full gap-2">
      <p className="text-center text-xs text-ink-muted">
        {daily ? 'End this Daily Run? Your score so far is kept. This does not reset your ranked attempt.' : 'End the march here? Your score so far is kept.'}
      </p>
      <Button variant="menuPrimary" onClick={onConfirm}>
        Yes, abandon
      </Button>
      <Button variant="menu" onClick={() => setIsAsking(false)}>
        {daily ? 'Keep playing' : 'Keep marching'}
      </Button>
    </div>
  );
};
