// ===================================================================
// USE MOMENTUM FEEDBACK
// The Momentum popup to show now, if any. It fires whenever the hero's
// Momentum multiplier rises, whatever caused it (a Charge, a card that
// grants Momentum, Rampage), not only on the Charge button.
// ===================================================================

import { useState } from 'react';
import { momentumMultiplierOf } from '../../shared/game/combatant';
import type { CombatState } from '../../shared/game/types';
import { momentumGainOf, type MomentumGain } from '../lib/momentumImpact';

// --- TYPES ---
/** The newest gain, with a running count so each one replays. */
export type MomentumFeedback = MomentumGain & { count: number };

// --- HOOK ---
/** Watch the hero's Melee multiplier and announce each rise. */
export const useMomentumFeedback = (shown: CombatState) => {
  const multiplier =
    shown.player.statuses.momentum > 0 ? momentumMultiplierOf(shown.player) : 1;
  const [seenMultiplier, setSeenMultiplier] = useState(multiplier);
  const [feedback, setFeedback] = useState<MomentumFeedback>();

  // Adjusted while rendering (React's pattern for state that follows a
  // changed input), so no effect re-renders twice.
  if (multiplier !== seenMultiplier) {
    setSeenMultiplier(multiplier);
    const gain = momentumGainOf(seenMultiplier, multiplier);
    if (gain)
      setFeedback((last) => ({ ...gain, count: (last?.count ?? 0) + 1 }));
  }

  return feedback;
};
