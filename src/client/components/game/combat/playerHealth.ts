// ===================================================================
// PLAYER HEALTH THRESHOLDS
// One source of truth for when the villain's health counts as low, so
// the portrait ring and the health bar warn at the same moment.
// ===================================================================

/** HP at or below this share of max HP counts as low health. */
export const LOW_HEALTH_FRACTION = 0.3;

/** True while the villain is alive but at or under the low-health share. */
export const isLowHealth = (hp: number, maxHp: number): boolean =>
  hp > 0 && hp <= Math.max(1, maxHp) * LOW_HEALTH_FRACTION;
