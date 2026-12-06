// ===================================================================
// GILDED LOWLANDS POWER BANDS
// Base stats the Gilded Lowlands units had before they were raised to
// their power bands (grunts about 6.5, officers about 45). Runs issued
// before GILDED_BANDS_CONQUEST_VERSION replay with these, so an old
// action log still produces the same fight.
// ===================================================================

import type { HeroId } from './heroes.ts';
import { REGIONAL_VARIANTS } from './regionUnits.ts';
import type { HeroDef } from './types.ts';

// --- TYPES ---
type LegacyStats = Pick<Partial<HeroDef>, 'maxHp' | 'innateMight'>;

// --- PRE-BAND STATS ---
/** The stats each changed catalog unit had before the band change. */
const PRE_BAND_STATS: Partial<Record<string, LegacyStats>> = {
  squire: { maxHp: 14 },
  archer: { maxHp: 10 },
  shieldmaiden: { maxHp: 18 },
  holt: { maxHp: 50 },
  lysa: { maxHp: 46 },
  hedgeWizard: { innateMight: 0.5 },
};

// --- LOOKUP ---
/**
 * The old stats for one unit, or undefined when it never changed. A
 * regional variant built on Squire, Archer or Shieldmaiden inherited
 * their HP, so it gets the old HP back unless it sets its own.
 */
export const preBandStatsOf = (id: HeroId): LegacyStats | undefined => {
  const own = PRE_BAND_STATS[id];
  if (own) return own;
  const variant = (REGIONAL_VARIANTS as Record<string, readonly unknown[]>)[id];
  const template = variant?.[1] as string | undefined;
  const overrides = variant?.[5] as Partial<HeroDef> | undefined;
  const inherited =
    template === undefined ? undefined : PRE_BAND_STATS[template]?.maxHp;
  return inherited !== undefined && overrides?.maxHp === undefined
    ? { maxHp: inherited }
    : undefined;
};
