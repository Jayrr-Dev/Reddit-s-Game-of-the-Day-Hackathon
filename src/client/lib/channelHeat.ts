// CHANNEL HEAT
// A Channel spell's look by turns channeled: the seal, its light pillar and its
// ground circle all share this palette, so the strike matches the seal it fired from.
import { CHANNEL_DAMAGE_PERCENT_PER_TURN } from '../../shared/game/rules';

// --- PALETTE ---
/** Dark blue at cast, through violet and crimson, to red-black at +100%. */
export const CHANNEL_HEAT_COLORS = ['#2f55d6', '#4a2fa8', '#7a1d6a', '#9a1028', '#3a0408'] as const;
/** Ring count per step: more rings the longer it channels. */
export const CHANNEL_HEAT_COMPLEXITY = ['small', 'large', 'large', 'complex', 'complex'] as const;

// --- HELPERS ---
/** Turns of bonus earned so far (each turn channeled adds one step). */
export const channelHeatOf = (bonusPercent: number) => Math.max(0, Math.round(bonusPercent / CHANNEL_DAMAGE_PERCENT_PER_TURN));
/** The colour for that many channeled turns, capped at red-black. */
export const channelColorOf = (heat: number): string => CHANNEL_HEAT_COLORS[Math.min(heat, CHANNEL_HEAT_COLORS.length - 1)] ?? CHANNEL_HEAT_COLORS[0];
/** The ring count for that many channeled turns, capped at the most complex. */
export const channelComplexityOf = (heat: number) => CHANNEL_HEAT_COMPLEXITY[Math.min(heat, CHANNEL_HEAT_COMPLEXITY.length - 1)] ?? 'small';
