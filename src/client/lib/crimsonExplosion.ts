// CRIMSON EXPLOSION (PRESENTATION RULES)
// Pure numbers for the Legendary Fire Channel's sky circles and its final strike.

export const CRIMSON_EXPLOSION_CARD = 'crimsonExplosion';
/** The most circles that stack in the sky. */
export const CRIMSON_MAX_CIRCLES = 3;

/**
 * Circles open one by one as the Channel charges: one on cast, the third
 * once it is most of the way there (Channel 5: turns 0, 2 and 4).
 */
export const crimsonCirclesOf = (sealedTurns: number, channelTurns: number): number =>
  Math.min(CRIMSON_MAX_CIRCLES, 1 + Math.floor(Math.max(0, sealedTurns) * CRIMSON_MAX_CIRCLES / Math.max(1, channelTurns)));
