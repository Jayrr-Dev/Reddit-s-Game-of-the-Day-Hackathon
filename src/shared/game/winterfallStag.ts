import type { HeroEffect, HeroMove } from './types.ts';

export const WINTERFALL_SITE_KEY = "Griffon's Watch";
export const WINTERFALL_BOSS_ID = 'winterfallStag';
export const WINTERFALL_BOSS_NAME = 'The Iron Stag';
/** v99 is Boss Rerolls, v100 the approved officer roster, and v101 the region start recovery. */
export const WINTERFALL_STAG_CONQUEST_VERSION = 102;

export const STAG_ANTLER_CHARGE = 'Antler Charge';
export const STAG_SWEEP = 'Winterfall Sweep';
export const STAG_LOCK = 'Lock the Plates';
export const STAG_WINDUP = 'Avalanche Windup';
export const STAG_SLAM = 'Avalanche Slam';
export const STAG_REFIT = 'Iron Refit';
export const IRON_MIGHT_NAME = 'Iron Might';
export const IRON_MIGHT_PER_ARMOR = 5;
export const ironMightPercent = (currentArmor: number) => currentArmor * IRON_MIGHT_PER_ARMOR;

const blunt = (amount: number): HeroEffect => ({ kind: 'attack', type: 'melee', weapon: 'blunt', amount, hits: 1 });
const shove = (lines: number): HeroEffect => ({ kind: 'knockBack', lines });
const guard = (amount: number): HeroEffect => ({ kind: 'guard', who: 'self', amount });

export const WINTERFALL_STAG_MOVES = [
  { name: STAG_ANTLER_CHARGE, isSignature: true, effects: [{ kind: 'advanceSelf', lines: 1 }, blunt(10), shove(1)] },
  { name: STAG_LOCK, isSignature: true, effects: [{ kind: 'armor', amount: 6, cap: true }, { kind: 'brace', amount: 1 }, guard(8)] },
  { name: STAG_SWEEP, isSignature: true, effects: [blunt(13), shove(2)] },
  { name: STAG_WINDUP, effects: [{ kind: 'frost', amount: 3 }, guard(4)] },
  { name: STAG_SLAM, isSignature: true, effects: [blunt(17), shove(2)] },
  { name: STAG_REFIT, effects: [{ kind: 'armor', amount: 8, cap: true }, guard(6)] },
] as const satisfies readonly HeroMove[];

