import type { Hit } from '../hooks/useHitPops';
import type { CardDef } from '../../shared/game/types';

export const FIREBALL_FALL_MS = 570;

/** Meteor delivery depends on the card's printed scope, not on how many foes remain. */
export const isAreaFireSpell = (card: Pick<CardDef, 'type' | 'element' | 'effects'>): boolean => {
  if (card.type !== 'magic' || card.element !== 'fire') return false;
  return (card.effects.find(effect => effect.kind === 'damage') ??
    card.effects.find(effect => effect.kind === 'burn'))?.target === 'all';
};

export type CombatFxKind = 'silver-slash' | 'weapon-impact' | 'ground-slam' | 'projectile-speed';

/** Only actual physical hits get these effects. Magic and status ticks keep their own art. */
export function physicalImpactOf(hit: Pick<Hit, 'amount' | 'source' | 'tick' | 'edge'>) {
  if (hit.amount <= 0 || hit.tick !== undefined || hit.source !== 'melee') return null;
  return hit.edge === 'blunt' ? 'ground-slam' : 'weapon-impact';
}

/**
 * A direct Fire hit, not a blocked hit or an ongoing Burn tick.
 * Its delivery (meteor or contact burst) comes from the source card.
 */
export function isDirectFireHit(hit: Pick<Hit, 'amount' | 'source' | 'tick' | 'element'>) {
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
