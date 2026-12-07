// ===================================================================
// RANGER REWORK (CONQUEST v126)
// The Ranger's Snare used to debuff the villain (Weaken or Pin, plus a
// +2 Range mark on the opening combo). From v126 it Hones the Ranger
// itself instead, so the threat lives on the enemy and is dealt with by
// killing it, not by cleansing yourself (Sam, 2026-12-07).
// ===================================================================
import { RANGER_OPENING_HONE, RANGER_ROTATION_HONE } from '../constants/rangerRework.ts';
import type { HeroEffect, HeroMove, HeroUnit } from './types.ts';

// --- CONSTANTS ---
export const RANGER_SNARE = 'Snare';
/** Effects Snare laid on the villain before the rework; Hone replaces them. */
const VILLAIN_DEBUFFS: ReadonlySet<HeroEffect['kind']> = new Set(['weaken', 'pin']);

// --- QUERIES ---
/** True for the Ranger on a run issued with the rework. */
export const usesRangerRework = (unit: Pick<HeroUnit, 'heroId' | 'rangerRework'>): boolean =>
  unit.heroId === 'lysa' && !!unit.rangerRework;

// --- TRANSFORMS ---
/** Swaps Snare's villain debuffs for a self Hone of the given size; other moves pass through. */
export function honingSnare(move: HeroMove, hone: number): HeroMove {
  if (move.name !== RANGER_SNARE) return move;
  const kept = move.effects.filter(effect => !VILLAIN_DEBUFFS.has(effect.kind));
  return { ...move, effects: [{ kind: 'hone', amount: hone }, ...kept] };
}

/** The Ranger's rotation after the rework: each Snare Hones it by the rotation amount. */
export const reworkedRangerMoves = (unit: Pick<HeroUnit, 'heroId' | 'rangerRework'>, moves: readonly HeroMove[]): readonly HeroMove[] =>
  usesRangerRework(unit) ? moves.map(move => honingSnare(move, RANGER_ROTATION_HONE)) : moves;

/** The Ranger's opening combo Snare after the rework: a bigger one-off Hone. */
export const reworkedRangerOpener = (unit: Pick<HeroUnit, 'heroId' | 'rangerRework'>, move: HeroMove): HeroMove =>
  usesRangerRework(unit) ? honingSnare(move, RANGER_OPENING_HONE) : move;
