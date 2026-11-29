/** Shared visual breakpoints for fire barriers and damage-driven impacts. */
export function effectTierOf(amount: number): 0 | 1 | 2 | 3 {
  if (amount < 5) return 0;
  if (amount < 10) return 1;
  return amount < 20 ? 2 : 3;
}

const FIREBALL_SCALES = [.45, .68, 1.08, 1.42] as const;
export const fireballScaleOf = (damage: number) => FIREBALL_SCALES[effectTierOf(damage)];

const MAGIC_IMPACT_SCALES = [.85, 1.2, 1.58, 2.05] as const;
export const magicImpactScaleOf = (damage: number) => MAGIC_IMPACT_SCALES[effectTierOf(damage)];
