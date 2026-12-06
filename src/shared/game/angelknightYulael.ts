import type { HeroMove } from './types.ts';

export const YULAEL_BOSS_ID = 'angelknightYulael';
export const YULAEL_NAME = 'Angelknight Yulael';
export const YULAEL_SITE = 'Starvault';
export const YULAEL_CONQUEST_VERSION = 113;
export const YULAEL_ACTIONS = 2;

export const YULAEL_CUT = 'Starsteel Cut';
export const YULAEL_CROSSCUT = 'Feather Crosscut';
export const YULAEL_WARD = 'Vault Oath';
export const YULAEL_FEINT = 'Oathblade Feint';
export const YULAEL_VERDICT = 'Starfall Verdict';
export const YULAEL_ASCENT = 'Blessed Ascent';
export const YULAEL_DIVE = 'Silver Needle';
export const YULAEL_SWEEP = 'Wingfall Sweep';

/** Vesper Blades (2), Starvault Oath (3), Sky Pursuit (3), in sequence.
 * The last two combos straddle turn boundaries, but he never acts more than twice per turn. */
export const YULAEL_MOVES = [
  { name: YULAEL_CUT, effects: [{ kind: 'attack', type: 'melee', amount: 5, hits: 1, perHit: [{ status: 'bleed', amount: 1, fixed: true }] }] },
  { name: YULAEL_CROSSCUT, effects: [{ kind: 'attack', type: 'melee', amount: 4, hits: 1, perHit: [{ status: 'bleed', amount: 2, fixed: true }] }] },
  { name: YULAEL_WARD, isSignature: true, effects: [{ kind: 'guard', who: 'self', amount: 10 }, { kind: 'brace', amount: 1 }] },
  { name: YULAEL_FEINT, effects: [{ kind: 'attack', type: 'melee', amount: 4, hits: 1, perHit: [{ status: 'bleed', amount: 1, fixed: true }] }] },
  { name: YULAEL_VERDICT, isSignature: true, effects: [
    { kind: 'attack', type: 'melee', amount: 9, hits: 1, perHit: [{ status: 'bleed', amount: 2, fixed: true }] },
    { kind: 'knockBack', lines: 1 },
  ] },
  { name: YULAEL_ASCENT, isSignature: true, effects: [{ kind: 'soar' }] },
  { name: YULAEL_DIVE, effects: [{ kind: 'attack', type: 'magic', amount: 5, hits: 1, perHit: [{ status: 'bleed', amount: 1, fixed: true }] }] },
  { name: YULAEL_SWEEP, effects: [{ kind: 'attack', type: 'melee', amount: 6, hits: 1, perHit: [{ status: 'bleed', amount: 1, fixed: true }] }] },
] as const satisfies readonly HeroMove[];