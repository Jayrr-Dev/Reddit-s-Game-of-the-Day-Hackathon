import { isDailyKey } from '../utils/dailyKey.ts';
import type { Combatant } from './types.ts';

export const LIGHTNING_ASPECT_CONQUEST_VERSION = 186;
export const LIGHTNING_ASPECT_ENDLESS_VERSION = 49;

export const hasLightningAspect = (run: { dailyKey: string; conquestVersion?: number | undefined; rankedDaily?: unknown; currentEndlessLightningAspect?: true | undefined }): boolean =>
  (run.currentEndlessLightningAspect === true || (run.conquestVersion ?? 0) >= LIGHTNING_ASPECT_CONQUEST_VERSION) &&
  (!run.rankedDaily || (isDailyKey(run.dailyKey) && run.dailyKey >= '2026-12-09'));

/** Count only unblocked HP damage; Immortal Training shows what would have hit. */
export function lightningAspectGuard(before: Combatant, after: Combatant, directLightning = false): number {
  const shock = Math.max(0, (after.shockDamageTaken ?? 0) - (before.shockDamageTaken ?? 0));
  const recorded = directLightning ? Math.max(0, after.damageTaken - before.damageTaken) : shock;
  const damage = before.trainingImmortal ? recorded : Math.min(recorded, Math.max(0, before.hp - after.hp));
  return Math.floor(damage / 2);
}
