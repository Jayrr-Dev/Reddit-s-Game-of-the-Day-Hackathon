// --- CURIO ODDS ---
// Slay the Spire style "pity" odds for Curio stops. Each Curio that is not a fight
// raises the next fight chance, and each road Curio without the roaming Sloth raises
// the next shop chance. Both reset when they hit, and when a new region begins.

// --- CONSTANTS ---
/** Base chance that a road Curio is the roaming Sloth shop. */
export const ROAMING_SLOTH_PERCENT = 8;
export const CURIO_FIGHT_BASE_PERCENT = 10;
export const CURIO_FIGHT_STEP_PERCENT = 10;
export const ROAMING_SLOTH_STEP_PERCENT = 5;
/** Any of the 6 shop Sins can be the roadside encounter, and its ramp slows to 2% per miss (Sam, 2026-12-07). */
export const ROADSIDE_SINS_CONQUEST_VERSION = 115;
export const ROADSIDE_SINS_STEP_PERCENT = 2;

// --- TYPES ---
export type CurioOutcome = 'sloth' | 'ambush' | 'event';
/** How many Curios in a row missed each special outcome. */
export type CurioMisses = { fightMisses: number; shopMisses: number };
/** Misses saved on the run, tagged with the region they were counted in. */
export type CurioOdds = CurioMisses & { region: number };

const FRESH_MISSES: CurioMisses = { fightMisses: 0, shopMisses: 0 };

// --- CHANCES ---
/** Fight chance in percent after a run of Curios without a fight. */
export const curioFightChance = (fightMisses: number) =>
  Math.min(
    100,
    CURIO_FIGHT_BASE_PERCENT + CURIO_FIGHT_STEP_PERCENT * fightMisses
  );

/** How much the roadside shop chance rises per miss under a run's rules. */
export const roadsideStepPercent = (version: number) =>
  version >= ROADSIDE_SINS_CONQUEST_VERSION
    ? ROADSIDE_SINS_STEP_PERCENT
    : ROAMING_SLOTH_STEP_PERCENT;

/** Roadside shop chance in percent after a run of road Curios without one. */
export const roamingSlothChance = (
  shopMisses: number,
  stepPercent: number = ROAMING_SLOTH_STEP_PERCENT
) => Math.min(100, ROAMING_SLOTH_PERCENT + stepPercent * shopMisses);

/** Misses that still count here; a new region starts both chances fresh. */
export const curioMissesIn = (
  odds: CurioOdds | undefined,
  region: number
): CurioMisses =>
  odds && odds.region === region
    ? { fightMisses: odds.fightMisses, shopMisses: odds.shopMisses }
    : FRESH_MISSES;

// --- ROLL ---
/**
 * One roll of 0-99 decides the Curio. Sloth keeps the lowest band (so her base 8% lands
 * on exactly the rolls it always did), the fight takes the band right after it, and
 * the normal event draw keeps whatever is left. Only the event draw loses odds.
 */
export function rollCurioOutcome(
  roll: number,
  misses: CurioMisses,
  slothEligible: boolean,
  slothStepPercent: number = ROAMING_SLOTH_STEP_PERCENT
): CurioOutcome {
  const slothBand = slothEligible
    ? roamingSlothChance(misses.shopMisses, slothStepPercent)
    : 0;
  if (roll < slothBand) return 'sloth';
  return roll < slothBand + curioFightChance(misses.fightMisses)
    ? 'ambush'
    : 'event';
}

/** Misses after this Curio: a hit resets its own count, anything else adds one. */
export const nextCurioOdds = (
  misses: CurioMisses,
  outcome: CurioOutcome,
  slothEligible: boolean
): CurioMisses => ({
  fightMisses: outcome === 'ambush' ? 0 : misses.fightMisses + 1,
  shopMisses:
    outcome === 'sloth' ? 0 : misses.shopMisses + Number(slothEligible),
});
