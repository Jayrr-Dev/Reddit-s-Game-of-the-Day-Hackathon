// CRIMSON EXPLOSION (PRESENTATION RULES)
// Pure numbers for the Legendary Fire Channel's sky circles and its final strike.

export const CRIMSON_EXPLOSION_CARD = 'crimsonExplosion';
/** The most circles that stack in the sky: one per Channel level. */
export const CRIMSON_MAX_CIRCLES = 5;

/**
 * Circles open one by one as the Channel charges: one on cast, then one per
 * level (Channel 5: a new circle each turn, all five on turn 4).
 */
export const crimsonCirclesOf = (sealedTurns: number, channelTurns: number): number =>
  Math.min(CRIMSON_MAX_CIRCLES, 1 + Math.floor(Math.max(0, sealedTurns) * CRIMSON_MAX_CIRCLES / Math.max(1, channelTurns)));
