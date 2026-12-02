// ===================================================================
// UNIT POWER BADGE
// Admin only: a unit's estimated power level in Training. The caller decides
// whether the viewer is an admin (the flag comes from the server).
// ===================================================================

import type { HeroId } from '../../../shared/game/heroes';
import { powerLevelOf, scenarioPowerOf } from '../../../shared/balance/unitPower';

// --- CONSTANTS ---
const POWER_FORMAT = new Intl.NumberFormat('en-US');

// --- COMPONENT ---
/** The power level chip; recomputed each render so admin stat edits show. */
export const UnitPowerBadge = ({ heroId, might, encounter, region, inFooter = false }: { heroId: HeroId; might: number | undefined; encounter: string | undefined; region?: number | undefined; inFooter?: boolean }) => {
  const power = powerLevelOf(heroId, might, region);
  return (
    <span className={inFooter ? 'training-power-footer' : 'unit-power-badge'} title={encounter ? 'Estimated power · ' + encounter : 'Estimated base power'} aria-label={'Power level ' + power}>
      {inFooter ? <strong>Power {POWER_FORMAT.format(power)}</strong> : POWER_FORMAT.format(power)}
    </span>
  );
};

/** Lineup estimate at the stats used when starting the scenario. */
export const ScenarioPowerBadge = ({ heroIds, might, region }: { heroIds: readonly HeroId[]; might: number | undefined; region?: number | undefined }) => {
  const { units, power, overlap } = scenarioPowerOf(heroIds, might, region);
  const number = POWER_FORMAT.format(power);
  return (
    <span className="training-power-footer" title={'Estimated single-target lineup power; ' +
      POWER_FORMAT.format(overlap) + ' points from overlapping threats. Does not model area attacks or team combos.'}>
      <strong>Power {number}</strong>
      <span>{units} {units === 1 ? 'unit' : 'units'}</span>
    </span>
  );
};
