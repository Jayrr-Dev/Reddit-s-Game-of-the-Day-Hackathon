// ===================================================================
// UNIT POWER BADGE
// Admin only: a unit's power level (unitPower.ts) beside its name on
// the Units tab, so balance can be read at a glance. The caller decides
// whether the viewer is an admin (the flag comes from the server).
// ===================================================================

import type { HeroId } from '../../../shared/game/heroes';
import { powerLevelOf } from '../../../shared/balance/unitPower';

// --- CONSTANTS ---
const POWER_FORMAT = new Intl.NumberFormat('en-US');

// --- COMPONENT ---
/** The power level chip; recomputed each render so admin stat edits show. */
export const UnitPowerBadge = ({ heroId, might, encounter }: { heroId: HeroId; might: number | undefined; encounter: string | undefined }) => {
  const power = powerLevelOf(heroId, might);
  return (
    <span className="unit-power-badge" title={encounter ? 'Estimated power · ' + encounter : 'Estimated base power'} aria-label={'Power level ' + power}>
      {POWER_FORMAT.format(power)}
    </span>
  );
};
