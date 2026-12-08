import { REFLECT_DAMAGE_FACTOR } from './rules.ts';
import type { Combatant } from './types.ts';

/**
 * Apply retaliation to one direct hit, never to a status tick or to retaliation itself.
 * The caller keeps the running Reflect total across the original attack's hits.
 */
export function retaliationOnHit<T extends Combatant>(before: T, after: T, reflectedTotal?: number) {
  const shockDamage = (after.shockDamageTaken ?? 0) - (before.shockDamageTaken ?? 0);
  const statusBlocked = (after.afflictionGuardSoaked ?? 0) - (before.afflictionGuardSoaked ?? 0);
  const impact = Math.max(0, after.damageTaken - before.damageTaken - shockDamage) + Math.max(0, before.guard - after.guard - statusBlocked);
  const retaliation = before.hp > 0 ? before.statuses.retaliate ?? 0 : 0;
  let attemptDamage = retaliation;
  let attemptBleed = 0;
  let burn = 0;
  for (const modifier of before.retaliateModifiers ?? []) {
    if (!modifier.affliction) continue;
    const converted = Math.min(attemptDamage, modifier.amount);
    attemptDamage -= converted;
    if (modifier.affliction === 'bleed') attemptBleed += converted;
    else burn += converted;
  }
  // A Parried hit counts as a blocked hit, so Thorns still bites the attacker (Sam 2026-12-08).
  const parried = (after.parryBlocks ?? 0) > (before.parryBlocks ?? 0);
  if (before.hp <= 0 || (impact <= 0 && !parried)) return { defender: after, damage: attemptDamage, burn, bleed: attemptBleed, reflectedTotal };
  const charges = before.statuses.reflect ?? 0;
  const thorns = before.statuses.thorns ?? 0;
  const bleed = attemptBleed + (before.bleedingThorns ? thorns : 0);
  if (reflectedTotal === undefined && charges <= 0) return { defender: after, damage: attemptDamage + thorns, burn, bleed, reflectedTotal };
  const running = reflectedTotal ?? 0;
  const nextTotal = running + impact;
  const returned = Math.round(nextTotal * REFLECT_DAMAGE_FACTOR) - Math.round(running * REFLECT_DAMAGE_FACTOR);
  const defender = reflectedTotal === undefined
    ? { ...after, statuses: { ...after.statuses, reflect: charges - 1 } }
    : after;
  return { defender, damage: attemptDamage + thorns + returned, burn, bleed, reflectedTotal: nextTotal };
}
