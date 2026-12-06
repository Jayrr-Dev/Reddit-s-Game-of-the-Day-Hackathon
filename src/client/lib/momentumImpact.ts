// ===================================================================
// MOMENTUM IMPACT
// How hard a Momentum-boosted Melee blow lands on screen. The tier comes
// from the same multiplier the Momentum chip shows (x1.5, x1.75, x2),
// so the effect grows exactly as the damage does.
// ===================================================================

import { hasMomentumFor, momentumMultiplierOf } from '../../shared/game/combatant';
import type { Combatant } from '../../shared/game/types';
import type { Point } from '../hooks/useCardDrag';

// --- TYPES ---
/** 1 = x1.5 (mild), 2 = x1.75, 3 = x2 or more (strongest). */
export type MomentumTier = 1 | 2 | 3;
/** One dust burst on screen, in viewport pixels. */
export type MomentumDust = { id: number; point: Point; tier: MomentumTier };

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
