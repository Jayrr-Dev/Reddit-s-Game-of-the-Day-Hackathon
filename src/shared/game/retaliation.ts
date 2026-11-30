import { REFLECT_DAMAGE_FACTOR } from './rules.ts';
import type { Combatant } from './types.ts';

/**
 * Apply retaliation to one direct hit, never to a status tick or to retaliation itself.
 * The caller keeps the running Reflect total across the original attack's hits.
 */
export function retaliationOnHit<T extends Combatant>(before: T, after: T, reflectedTotal?: number) {
  const impact = Math.max(0, after.damageTaken - before.damageTaken) + Math.max(0, before.guard - after.guard);
  if (before.hp <= 0 || impact <= 0) return { defender: after, damage: 0, burn: 0, reflectedTotal };
  const charges = before.statuses.reflect ?? 0;
  const thorns = before.statuses.thorns ?? 0;
  const burn = before.statuses.sear ?? 0;
  if (reflectedTotal === undefined && charges <= 0) return { defender: after, damage: thorns, burn, reflectedTotal };
  const running = reflectedTotal ?? 0;
  const nextTotal = running + impact;
  const returned = Math.round(nextTotal * REFLECT_DAMAGE_FACTOR) - Math.round(running * REFLECT_DAMAGE_FACTOR);
  const defender = reflectedTotal === undefined
    ? { ...after, statuses: { ...after.statuses, reflect: charges - 1 } }
    : after;
  return { defender, damage: thorns + returned, burn, reflectedTotal: nextTotal };
}
