import type { Hit } from '../hooks/useHitPops';

export const FIREBALL_FALL_MS = 570;

export type CombatFxKind = 'silver-slash' | 'weapon-impact' | 'ground-slam' | 'projectile-speed';

/** Only actual physical hits get these effects. Magic and status ticks keep their own art. */
export function physicalImpactOf(hit: Pick<Hit, 'amount' | 'source' | 'tick' | 'edge'>) {
  if (hit.amount <= 0 || hit.tick !== undefined || hit.source !== 'melee') return null;
  return hit.edge === 'blunt' ? 'ground-slam' : 'weapon-impact';
}

/**
 * A fire spell that lands drops a fireball onto the target: it crashes
 * into the ground (the blunt ground-slam crack) and leaves flames there.
 * Blocked hits and Burn ticks keep their own effects.
 */
export function isFireCrash(hit: Pick<Hit, 'amount' | 'source' | 'tick' | 'element'>) {
  return hit.amount > 0 && hit.tick === undefined && hit.source === 'magic' && hit.element === 'fire';
}

/**
 * A Burn tick that finishes a unit off. Its flames live on the dying
 * body, which fades with the death, so the kill also leaves fire on the
 * ground where the unit fell (the same ground fire a fireball leaves).
 */
export function isBurnKill(hit: Pick<Hit, 'kind' | 'amount' | 'tick' | 'isKill'>) {
  return hit.kind === 'hit' && hit.tick === 'burn' && hit.amount > 0 && hit.isKill === true;
}
