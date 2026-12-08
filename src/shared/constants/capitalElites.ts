// ===================================================================
// HARDER REGION CAPITALS
// Sam (2026-12-08): "Make the capital city harder fights with more elites
// and higher chance for blessed." Scoped to Region Boss capitals only;
// City Boss cities keep the v157/v158 numbers.
// ===================================================================

/** Runs issued at this Conquest version or later get the harder capital fights. */
export const CAPITAL_ELITES_CONQUEST_VERSION = 159;

/** Extra Elite units added to the first wave of every non-boss capital fight (approach + streets). */
export const CAPITAL_EXTRA_ELITES = 1;

/** Largest first wave after the extra Elite, so the field keeps its 6-cell cap. */
export const CAPITAL_MAX_WAVE_UNITS = 6;

/** Percent of capital fights with a Godly Blessed unit (cities stay at GODLY_CITY_SPAWN.chancePercent, 8). */
export const CAPITAL_GODLY_CHANCE_PERCENT = 20;
