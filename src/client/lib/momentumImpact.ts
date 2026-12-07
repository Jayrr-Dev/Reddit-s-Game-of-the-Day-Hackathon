// ===================================================================
// MOMENTUM IMPACT
// How hard a Momentum-boosted Melee blow lands on screen. The tier comes
// from the same multiplier the Momentum chip shows (x1.5, x1.75, x2),
// so the effect grows exactly as the damage does.
// ===================================================================

import { hasMomentumFor, momentumMultiplierOf } from '../../shared/game/combatant.ts';
import type { Combatant } from '../../shared/game/types.ts';
import type { Point } from '../hooks/useCardDrag.ts';

// --- TYPES ---
/** 1 = x1.5 (mild), 2 = x1.75, 3 = x2 or more (strongest). */
export type MomentumTier = 1 | 2 | 3;
/** One dust burst on screen, in viewport pixels. */
export type MomentumDust = { id: number; point: Point; tier: MomentumTier };
/** A Momentum gain worth announcing: the new Melee bonus and its tier. */
export type MomentumGain = { percent: number; tier: MomentumTier };

// --- CONSTANTS ---
/** How long a dust burst stays mounted (matches index.css "MOMENTUM DUST"). */
export const MOMENTUM_DUST_MS = 900;
/** How much wider a Momentum swing draws, per tier. */
export const MOMENTUM_SWEEP_GROWTH = 0.2;

// --- HELPERS ---
/** The tier a multiplier earns: below x1.75 is 1, below x2 is 2, else 3. */
export const momentumTierOfMultiplier = (multiplier: number): MomentumTier =>
  multiplier >= 2 ? 3 : multiplier >= 1.75 ? 2 : 1;

/** The Momentum tier a Melee card plays with, or undefined without Momentum. */
export const momentumTierOf = (player: Combatant): MomentumTier | undefined =>
  hasMomentumFor(player, 'melee') ? momentumTierOfMultiplier(momentumMultiplierOf(player)) : undefined;

/**
 * MOMENTUM GAIN: what the Momentum popup should announce when the Melee
 * multiplier moves from `before` to `after` (1 = no Momentum). Only a rise
 * counts, from any source (Charge, a card, Rampage), so holding, spending
 * or losing Momentum stays quiet. The percent is the new total bonus.
 */
export const momentumGainOf = (before: number, after: number): MomentumGain | undefined =>
  after > before ? { percent: Math.round((after - 1) * 100), tier: momentumTierOfMultiplier(after) } : undefined;
