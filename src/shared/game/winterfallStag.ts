import type { HeroEffect, HeroMove } from './types.ts';

export const WINTERFALL_SITE_KEY = "Griffon's Watch";
export const WINTERFALL_BOSS_ID = 'winterfallStag';
export const WINTERFALL_BOSS_NAME = 'The Iron Stag';
/** v99 is Boss Rerolls, v100 the approved officer roster, and v101 the region start recovery. */
export const WINTERFALL_STAG_CONQUEST_VERSION = 102;

export const STAG_ANTLER_CHARGE = 'Antler Charge';
export const STAG_SWEEP = 'Winterfall Sweep';
export const STAG_LOCK = 'Lock the Plates';
export const STAG_CLAMP = 'Antler Clamp';
export const stagPlateGuard = (armor: number) => 8 + 2 * armor;
export const STAG_WINDUP = 'Avalanche Windup';
export const STAG_SLAM = 'Avalanche Slam';
export const STAG_IRON_AVALANCHE = 'Iron Avalanche';
export const STAG_IRON_AVALANCHE_HP = .5;
export const stagIronAvalancheBase = (armor: number) => 17 + 2 * armor;
export const stagIronAvalancheMove = (slam: HeroMove, armor: number): HeroMove => ({
  ...slam, name: STAG_IRON_AVALANCHE, effects: [
    ...slam.effects.map(effect => effect.kind === 'attack' ? { ...effect, amount: stagIronAvalancheBase(armor) } : effect),
    { kind: 'stagSpendArmor' },
  ],
});
export const STAG_REFIT = 'Iron Refit';
export const STAG_REFIT_ARMOR = 8;
export const IRON_MIGHT_NAME = 'Iron Might';
export const IRON_MIGHT_PER_ARMOR = 5;
export const ironMightPercent = (currentArmor: number) => currentArmor * IRON_MIGHT_PER_ARMOR;

const blunt = (amount: number): HeroEffect => ({ kind: 'attack', type: 'melee', weapon: 'blunt', amount, hits: 1 });
const shove = (lines: number): HeroEffect => ({ kind: 'knockBack', lines });
const guard = (amount: number): HeroEffect => ({ kind: 'guard', who: 'self', amount });

export const stagClampMove = (armor: number, legacy = false): HeroMove => ({ name: STAG_CLAMP, isSignature: true,
  effects: [{ kind: 'attack', type: 'melee', weapon: 'blunt', amount: 8, hits: 1,
    ...(!legacy && armor > 0 && { perHit: [{ status: 'frost', amount: armor, fixed: true }] }),
  }, { kind: 'pin', amount: legacy ? 1 : 2 }],
});

/** Preserve the attacks issued before the v110 armor and clamp rules. */
export const legacyStagWindup = (move: HeroMove): HeroMove => ({
  ...move, effects: [{ kind: 'frost', amount: 3 }, guard(4)],
});

export const stagLockMove = (move: HeroMove, armor: number): HeroMove => ({
  ...move, effects: move.effects.map(effect => effect.kind === 'guard' ? guard(stagPlateGuard(armor)) : effect),
});

export const WINTERFALL_STAG_MOVES = [
  { name: STAG_ANTLER_CHARGE, isSignature: true, effects: [{ kind: 'advanceSelf', lines: 1 }, blunt(10), shove(1)] },
  { name: STAG_LOCK, isSignature: true, effects: [{ kind: 'armor', amount: 6, cap: true }, { kind: 'brace', amount: 1 }, guard(8)] },
  { name: STAG_SWEEP, isSignature: true, effects: [blunt(13), shove(2)] },
  { name: STAG_WINDUP, effects: [guard(4), { kind: 'brace', amount: 1 }] },
  { name: STAG_SLAM, isSignature: true, effects: [blunt(17), shove(2)] },
  { name: STAG_REFIT, effects: [{ kind: 'armor', amount: STAG_REFIT_ARMOR }, guard(6)] },
] as const satisfies readonly HeroMove[];
