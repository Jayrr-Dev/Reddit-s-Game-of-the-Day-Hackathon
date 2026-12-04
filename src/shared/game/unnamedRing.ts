import { equipmentValue } from './equipmentCatalog.ts';
import { addStatus } from './combatant.ts';
import type { CombatState } from './types.ts';

/** Apply the ring on the first enemy stack increase, not on intent, a miss, or Poison ticking down. */
export function applyUnnamedRingPoison(before: CombatState, after: CombatState, aimed?: number): CombatState {
  if (after.player.unnamedRingSpent || before.heroes === after.heroes) return after;
  const bonus = equipmentValue(after.player.equipment, 'firstPoisonStacks');
  if (!bonus) return after;
  const increased = (uid: number, stacks: number) => stacks > (before.heroes.find(unit => unit.uid === uid)?.statuses.poison ?? 0);
  const target = (aimed !== undefined && after.heroes.find(unit => unit.uid === aimed && unit.hp > 0 && increased(unit.uid, unit.statuses.poison))) ||
    after.heroes.find(unit => unit.hp > 0 && increased(unit.uid, unit.statuses.poison));
  return target ? {
    ...after, player: { ...after.player, unnamedRingSpent: true },
    heroes: after.heroes.map(unit => unit.uid === target.uid ? addStatus(unit, 'poison', bonus) : unit),
  } : after;
}
