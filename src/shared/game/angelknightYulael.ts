import type { HeroMove } from './types.ts';

export const YULAEL_BOSS_ID = 'angelknightYulael';
export const YULAEL_NAME = 'Angelknight Yulael';
export const YULAEL_SITE = 'Starvault';
export const YULAEL_CONQUEST_VERSION = 113;

export const YULAEL_ASCENT = 'Blessed Ascent';
export const YULAEL_HEAL = 'Mercy of Stars';
export const YULAEL_WARD = 'Vault Oath';
export const YULAEL_VERDICT = 'Starfall Verdict';

export const YULAEL_MOVES = [
  { name: 'Starsteel Cut', effects: [{ kind: 'attack', type: 'melee', amount: 5, hits: 1, drain: 2, perHit: [{ status: 'bleed', amount: 1, fixed: true }] }] },
  { name: YULAEL_WARD, isSignature: true, effects: [{ kind: 'guard', who: 'self', amount: 10 }, { kind: 'brace', amount: 1 }] },
  { name: YULAEL_ASCENT, isSignature: true, effects: [
    { kind: 'soar' }, { kind: 'regenerate', amount: 6, turns: 2 },
  ] },
  { name: YULAEL_HEAL, effects: [{ kind: 'attack', type: 'magic', amount: 6, hits: 1, drain: 4, perHit: [{ status: 'bleed', amount: 1, fixed: true }] }] },
  { name: YULAEL_VERDICT, isSignature: true, effects: [
    { kind: 'attack', type: 'melee', amount: 9, hits: 1, drain: 3, perHit: [{ status: 'bleed', amount: 2, fixed: true }] },
    { kind: 'knockBack', lines: 1 },
  ] },
  { name: 'Silver Needle', effects: [{ kind: 'attack', type: 'magic', amount: 4, hits: 1, drain: 2, perHit: [{ status: 'bleed', amount: 1, fixed: true }] }] },
] as const satisfies readonly HeroMove[];
