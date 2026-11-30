export type Health = { hp: number; maxHp: number };
export type HealthLossSpan = { start: number; end: number };
export type HealthImpact = { delay: number; hpChange: number; maxChange: number };

/** Divide actual HP loss among the hits in one beat, excluding overkill and Guard. */
export function damageFractions(damage: readonly number[], hpChange: number, maxHp: number): number[] {
  let remaining = Math.max(0, -hpChange);
  return damage.map(amount => {
    const lost = Math.min(remaining, Math.max(0, amount));
    remaining -= lost;
    return lost / Math.max(1, maxHp);
  });
}

/** Match the HP display to timed hit batches, without counting blocked damage or overkill. */
export function healthImpacts(before: Health, after: Health, beats: readonly { delay: number; damage: number }[]): HealthImpact[] {
  const first = beats[0]?.delay ?? 0;
  const hpChange = after.hp - before.hp;
  const maxChange = after.maxHp - before.maxHp;
  if (!hpChange && !maxChange) return [];
  if (hpChange >= 0 || !beats.some(beat => beat.damage > 0)) return [{ delay: first, hpChange, maxChange }];

  let remaining = -hpChange;
  return beats.flatMap(({ delay, damage }, index) => {
    const drained = Math.min(remaining, index === beats.length - 1 ? remaining : damage);
    remaining -= drained;
    const capacity = index === 0 ? maxChange : 0;
    return drained || capacity ? [{ delay, hpChange: -drained, maxChange: capacity }] : [];
  });
}

/** Mark only real HP lost to an effect, after any damage that preceded it. */
export function healthLossSpan(before: Health, after: Health, damage: number, precedingDamage: number): HealthLossSpan {
  const maxHp = Math.max(1, after.maxHp);
  const percent = (hp: number) => Math.max(0, Math.min(100, hp / maxHp * 100));
  const endHp = Math.max(after.hp, before.hp - precedingDamage);
  const startHp = Math.max(after.hp, endHp - damage);
  return { start: percent(startHp), end: percent(endHp) };
}
