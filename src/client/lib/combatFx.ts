import type { Hit } from '../hooks/useHitPops';
import type { CardDef } from '../../shared/game/types';

/** Only contact marks: keep skill VFX, damage numbers and projectile travel unchanged. */
export const PHYSICAL_DAMAGE_MARK_SCALE = .75;

export const FIREBALL_FALL_MS = 570;
/** A Hex card's ghostly sigil drifts to its target in this long (slower than a bolt, so it reads as a curse). */
export const HEX_SHOT_FLIGHT_MS = 360;
/** Reap's purple lightning crawls to its target in this long: slow and heavy, so it reads as powerful. */
export const HEX_LIGHTNING_FLIGHT_MS = 560;
/** A shoving Hex card's pressure wave rolls to its target in this long. */
export const HEX_WAVE_FLIGHT_MS = 280;
export const METEOR_DAMAGE_REVEAL_MS = 45;

/** Fireball falls from the sky like a meteor and bursts like an exploding barrel. */
export const isBarrelFireball = (card: Pick<CardDef, 'name'>): boolean => card.name === 'Fireball';

/** Meteor delivery depends on the card's printed scope (or being Fireball), not on how many foes remain. */
export const isAreaFireSpell = (card: Pick<CardDef, 'type' | 'element' | 'effects' | 'name'>): boolean => {
  if (card.type !== 'magic' || card.element !== 'fire') return false;
  if (isBarrelFireball(card)) return true;
  return (card.effects.find(effect => effect.kind === 'damage') ??
    card.effects.find(effect => effect.kind === 'burn'))?.target === 'all';
};

/** Use the actual Burn damage for a Burn-only meteor, not its quiet status pop. */
export function fireContactPop(hit: Hit | null, extra: readonly Hit[], outcomes: readonly Hit[], burnOnly: boolean): Hit | undefined {
  if (hit && (hit.amount > 0 || hit.blocked > 0 || (hit.armored ?? 0) > 0)) return hit;
  if (burnOnly) {
    const fire = extra.find(pop => pop.kind === 'hit' && pop.tick === 'burn' && pop.amount > 0)
      ?? extra.find(pop => pop.kind === 'burn');
    if (fire) return fire;
  }
  return outcomes[0];
}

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
