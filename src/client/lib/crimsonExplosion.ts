// CRIMSON EXPLOSION (PRESENTATION RULES)
// Pure numbers for the Legendary Fire Channel's sky circles and its final strike.

type Point = { x: number; y: number };
type FieldBounds = { left: number; top: number; width: number; height: number };
type TargetBounds = { left: number; width: number; bottom: number };

/** One impact for the area spell, centered over the affected formation, not the player. */
export function crimsonGroundPoint(field: FieldBounds, targets: readonly TargetBounds[]): Point {
  if (!targets.length) return { x: field.left + field.width / 2, y: field.top + field.height * .62 };
  const centers = targets.map(target => target.left + target.width / 2);
  const depths = targets.map(target => target.bottom);
  const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
  return {
    x: clamp((Math.min(...centers) + Math.max(...centers)) / 2, field.left, field.left + field.width),
    y: clamp((Math.min(...depths) + Math.max(...depths)) / 2, field.top, field.top + field.height),
  };
}

export const CRIMSON_EXPLOSION_CARD = 'crimsonExplosion';
/** The most circles that stack in the sky: one per Channel level. */
export const CRIMSON_MAX_CIRCLES = 5;

/**
 * Circles open one by one as the Channel charges: one on cast, then one per
 * level (Channel 5: a new circle each turn, all five on turn 4).
 */
export const crimsonCirclesOf = (sealedTurns: number, channelTurns: number): number =>
  Math.min(CRIMSON_MAX_CIRCLES, 1 + Math.floor(Math.max(0, sealedTurns) * CRIMSON_MAX_CIRCLES / Math.max(1, channelTurns)));
