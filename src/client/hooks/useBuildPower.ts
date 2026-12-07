// ===================================================================
// BUILD POWER (ADMIN)
// The estimated power of the player's current build, for the plate
// beside "Lv N" in combat. Admin only and behind FEATURES.adminBuildPower;
// everyone else gets undefined and sees the plate unchanged.
// ===================================================================

import { useMemo } from 'react';
import { currentBuildPower } from '../../shared/balance/playerPower';
import { COST_CURVE_CONFIG } from '../../shared/balance/costCurveConfig';
import { getCard } from '../../shared/game/cards';
import { combatantBonuses } from '../../shared/game/combatant';
import { FEATURES } from '../../shared/game/features';
import type { CardId } from '../../shared/game/cards';
import type { Combatant } from '../../shared/game/types';
import { useIsAdmin } from '../lib/adminRole';

// --- HOOK ---
/** Power of this deck at the player's current stats, or undefined for non-admins. */
export const useBuildPower = (deck: readonly CardId[], player: Combatant): number | undefined => {
  const isShown = useIsAdmin() && FEATURES.adminBuildPower;
  const stats = combatantBonuses(player);
  // Stats are a fresh object each render; key on their content so the
  // 400-hand estimate only reruns when the build really changes.
  const statsKey = JSON.stringify(stats);
  return useMemo(
    () => (isShown ? currentBuildPower(COST_CURVE_CONFIG, deck.map(getCard), stats, player.maxHp) : undefined),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- stats tracked by statsKey
    [isShown, deck, statsKey, player.maxHp]
  );
};
