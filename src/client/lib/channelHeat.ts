// CHANNEL HEAT
// A Channel spell's look by turns channeled: the seal, its light pillar and its
// ground circle all share this palette, so the strike matches the seal it fired from.
import { channelTurnsForPercent } from '../../shared/game/rules';
export { spiritBombChargeOf } from '../../shared/game/channelVisuals';

// --- PALETTE ---
/** Dark blue at cast, through violet and crimson, to red-black at +100%. */
export const CHANNEL_HEAT_COLORS = ['#2f55d6', '#4a2fa8', '#7a1d6a', '#9a1028', '#3a0408'] as const;
/** Ring count per step: more rings the longer it channels. */
export const CHANNEL_HEAT_COMPLEXITY = ['small', 'large', 'large', 'complex', 'complex'] as const;

/** Sigil size at cast, and how much each channeled turn grows it (0.6x up to 1.2x at +100%). */
const CHANNEL_SIGIL_BASE_SCALE = .6;
const CHANNEL_SIGIL_SCALE_PER_HEAT = .15;

// --- HELPERS ---
/** How big a Channel spell's magic sigils draw for that many channeled turns. */
export const channelSigilScaleOf = (heat: number) => CHANNEL_SIGIL_BASE_SCALE + Math.min(heat, CHANNEL_HEAT_COLORS.length - 1) * CHANNEL_SIGIL_SCALE_PER_HEAT;
/** Turns of bonus earned so far (each turn channeled adds one step). */
export const channelHeatOf = (bonusPercent: number) => channelTurnsForPercent(bonusPercent);
/** The colour for that many channeled turns, capped at red-black. */
export const channelColorOf = (heat: number): string => CHANNEL_HEAT_COLORS[Math.min(heat, CHANNEL_HEAT_COLORS.length - 1)] ?? CHANNEL_HEAT_COLORS[0];
/** The ring count for that many channeled turns, capped at the most complex. */
export const channelComplexityOf = (heat: number) => CHANNEL_HEAT_COMPLEXITY[Math.min(heat, CHANNEL_HEAT_COMPLEXITY.length - 1)] ?? 'small';
