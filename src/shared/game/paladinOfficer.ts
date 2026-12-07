// ===================================================================
// PALADIN OFFICER KIT (CONQUEST v143)
// The valen Officer used to cast light magic as a "Mage". Sam renamed it
// Paladin (2026-12-07) and asked for a paladin moveset. Only existing
// effects are used: ally Guard, a Magic Smite that Dispels, an ally heal
// with Cleanse, and the old Final Verdict charge. Older runs keep the old
// kit so their logs replay the same fights.
// ===================================================================
import type { HeroEffect, HeroMove, HeroUnit } from './types.ts';

// --- CONSTANTS ---
/** The unit id behind the Paladin Officer (kept so saves and art stay valid). */
export const PALADIN_OFFICER_ID = 'valen';

/**
 * Power stays in the Officer band (old kit 107, this kit 108 on the cost
 * curve): Smite 14 + Final Verdict 22 = 36 damage (was 38), and the lost
 * Wrath/Pull/Disrupt pays for the ally Guard 6 and the ally heal 6.
 */
const shieldOfFaith: HeroEffect = { kind: 'guard', amount: 6, who: 'allies' };
export const PALADIN_OFFICER_MOVES: readonly HeroMove[] = [
  { name: 'Shield of Faith', effects: [shieldOfFaith] },
  { name: 'Holy Smite', effects: [{ kind: 'attack', type: 'magic', amount: 14, hits: 1 }, { kind: 'dispel', amount: 1 }] },
  { name: 'Lay on Hands', element: 'healing', effects: [{ kind: 'heal', amount: 6, who: 'allies' }, { kind: 'cleanse', who: 'allies' }] },
  { name: 'Final Verdict', effects: [{ kind: 'advanceSelf', lines: 1 }, { kind: 'attack', type: 'melee', amount: 22, hits: 1, weapon: 'sharp' }] },
];

// --- QUERIES ---
/** True for the Paladin Officer on a run issued with the new kit. */
export const usesPaladinKit = (unit: Pick<HeroUnit, 'heroId' | 'paladinKit'>): boolean =>
  unit.heroId === PALADIN_OFFICER_ID && !!unit.paladinKit;

// --- TRANSFORMS ---
/** The kit a fighting unit uses: the Paladin kit when its run opted in, else the moves it was given. */
export const paladinMovesFor = (unit: Pick<HeroUnit, 'heroId' | 'paladinKit'>, moves: readonly HeroMove[]): readonly HeroMove[] =>
  usesPaladinKit(unit) ? PALADIN_OFFICER_MOVES : moves;

/** The kit shown in Training and power estimates, which always show the current rules. */
export const currentPaladinMoves = (heroId: HeroUnit['heroId'], moves: readonly HeroMove[]): readonly HeroMove[] =>
  heroId === PALADIN_OFFICER_ID ? PALADIN_OFFICER_MOVES : moves;
