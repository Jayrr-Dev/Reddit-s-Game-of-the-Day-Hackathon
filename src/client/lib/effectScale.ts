/** Shared visual breakpoints for fire barriers and damage-driven impacts. */
export function effectTierOf(amount: number): 0 | 1 | 2 | 3 {
  if (amount < 5) return 0;
  if (amount < 10) return 1;
  return amount < 20 ? 2 : 3;
}

const FIREBALL_SCALE_POINTS = [[0, .34], [5, .59], [10, .91], [20, 1.38], [40, 1.82]] as const;

/** Meteors grow with Burn stacks between the tier breakpoints, up to a visual cap. */
export function fireballScaleOf(power: number): number {
  const amount = Math.max(0, power);
  const index = FIREBALL_SCALE_POINTS.findIndex(([point]) => point > amount);
  if (index < 1) return FIREBALL_SCALE_POINTS.at(-1)![1];
  const [low, min] = FIREBALL_SCALE_POINTS[index - 1]!;
  const [high, max] = FIREBALL_SCALE_POINTS[index]!;
  return min + (max - min) * (amount - low) / (high - low);
}

/** When a meteor applies Burn, size it to the new total instead of the direct hit. */
export const fireballPowerOf = (beforeBurn: number, afterBurn: number, damage: number) =>
  afterBurn > beforeBurn ? afterBurn : Math.max(0, damage);

const MAGIC_IMPACT_SCALES = [.85, 1.2, 1.58, 2.05] as const;
export const magicImpactScaleOf = (damage: number) => MAGIC_IMPACT_SCALES[effectTierOf(damage)];
