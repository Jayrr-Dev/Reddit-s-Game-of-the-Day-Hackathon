// ===================================================================
// SLOWER GRUNT / ELITE GROWTH
// Sam (2026-12-07): late Elites (33,090 at Act 9) out-powered the Region
// Boss (27,213), so Grunts and Elites now grow at the Officer rate (the
// Slay the Spire elite rate, cut 20%): ×1.72, ×2.52, then ×2.08 per act,
// instead of the normal rate ×2.36, ×2.68, then ×2.51.
// Older runs keep the faster growth so their replays match.
// Import-free so run.ts, combat.ts and the balance code can share it.
// ===================================================================
export const SLOW_TIER_GROWTH_CONQUEST_VERSION = 151;
/** Sam (2026-12-07): from v152 Officers grow the same steady ×1.70, so Officer squads stop dwarfing the rest. */
export const SLOW_OFFICER_GROWTH_CONQUEST_VERSION = 152;
/** Sam (2026-12-07): from v153 the steady rate is ×1.78, lifting Act 9 squads back to ~24k-40k. */
export const STEADY_GROWTH_178_CONQUEST_VERSION = 153;

/** The steady per-act growth of Grunts, Elites and Officers for new runs, and for v151-v152 runs. */
export const STEADY_GROWTH = 1.78;
export const LEGACY_STEADY_GROWTH = 1.7;

/** Per-act growth (Act 2 onward) of the old normal rate and the new, slower rate. */
const OLD_GROWTH = [2.36, 2.68, 2.51, 2.51, 2.51, 2.51, 2.51, 2.51] as const;

/**
 * New power over old power for a Grunt or Elite in a region (0 = Act 1).
 * Act 1 is unchanged; later acts shrink by the compounded rate gap.
 */
export const slowGrowthPowerRatio = (region: number, steady: number = STEADY_GROWTH): number =>
  OLD_GROWTH.slice(0, region).reduce((ratio, old) => ratio * steady / old, 1);

/**
 * HP and damage factor: power grows with HP × damage, so each takes the
 * square root of the power ratio.
 */
export const slowGrowthStatFactor = (region: number, steady: number = STEADY_GROWTH): number => Math.sqrt(slowGrowthPowerRatio(region, steady));

/** The locked Officer per-act growth (Act 2 onward) before v152. */
const OLD_OFFICER_GROWTH = [1.72, 2.52, 2.08, 2.08, 2.08, 2.08, 2.08, 2.08] as const;

/** New power over old power for an Officer in a region (0 = Act 1). */
export const slowOfficerPowerRatio = (region: number, steady: number = STEADY_GROWTH): number =>
  OLD_OFFICER_GROWTH.slice(0, region).reduce((ratio, old) => ratio * steady / old, 1);

/** Officer HP and damage factor: the square root of its power ratio. */
export const slowOfficerStatFactor = (region: number, steady: number = STEADY_GROWTH): number => Math.sqrt(slowOfficerPowerRatio(region, steady));
