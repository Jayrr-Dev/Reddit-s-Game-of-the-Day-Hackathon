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

/** Hold new HP green, then let normal HP fill the same space at a steady rate. */
export const HEAL_PREVIEW_MS = 850;
export const HEAL_FILL_MS = 360;

export type HealFill = {
  hp: number;
  maxHp: number;
  fromHp: number;
  startedAt: number;
  serial: number;
};

export function nextHealFill(previous: HealFill, hp: number, maxHp: number, now: number): HealFill {
  if (hp === previous.hp && maxHp === previous.maxHp) return previous;
  if (hp <= previous.hp || maxHp !== previous.maxHp) {
    return { hp, maxHp, fromHp: hp, startedAt: now, serial: previous.serial + 1 };
  }
  // Several heals can arrive before one preview ends. Keep the visible red
  // boundary (including partial fill) instead of jumping back or hiding a gain.
  const progress = Math.max(0, Math.min(1, (now - previous.startedAt - HEAL_PREVIEW_MS) / HEAL_FILL_MS));
  const fromHp = previous.fromHp + (previous.hp - previous.fromHp) * progress;
  return { hp, maxHp, fromHp, startedAt: now, serial: previous.serial + 1 };
}
