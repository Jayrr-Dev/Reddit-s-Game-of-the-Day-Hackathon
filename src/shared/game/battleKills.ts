import { removeFallen } from './combat.ts';
import type { CombatState } from './types.ts';

/** Count the lethal animation beat before its removal commits. */
export const visibleBattleKills = (combat: CombatState): number =>
  combat.heroes.some(unit => unit.hp <= 0) ? removeFallen(combat).slain : combat.slain;
