import type { HeroId } from '../../shared/game/heroes';
import type { HeroDef, HeroWeapon } from '../../shared/game/types';
import type { HeroAction } from './heroLooks.ts';

/** Play a single actual character move on the sprite only, not through the combat reducer. */
export function selectBossEntranceAction(heroId: HeroId, moves: HeroDef["moves"], weapon: HeroWeapon): HeroAction | null {
  const buff = moves.find(move => !move.effects.some(effect => effect.kind === 'attack' || effect.kind === 'soar') &&
    move.effects.some(effect => effect.kind === 'guard' || effect.kind === 'basaltLayer' || effect.kind === 'protect' ||
      effect.kind === 'wrath' || effect.kind === 'might' || effect.kind === 'cloak'));
  if (buff) return {
    style: 'support', swing: 'slash', isSignature: false, isTwoHanded: buff.isTwoHanded ?? false,
    moveName: buff.name, isBuffing: true,
    ...(buff.effects.some(effect => effect.kind === 'heal' || effect.kind === 'cleanse') && { isHealing: true }),
  };
  const move = moves.find(candidate => candidate.effects.some(effect => effect.kind === 'attack' &&
    (effect.type === 'melee' || effect.type === 'range' || effect.type === 'magic')));
  const attack = move?.effects.find(effect => effect.kind === 'attack');
  if (!move || !attack || (attack.type !== 'melee' && attack.type !== 'range' && attack.type !== 'magic')) return null;
  const elemental = move.effects.find(effect => effect.kind === 'burn' || effect.kind === 'shock' || effect.kind === 'frost');
  const element = move.element ?? (elemental?.kind === 'burn' ? 'fire'
    : elemental?.kind === 'shock' ? 'lightning' : elemental?.kind === 'frost' ? 'ice' : undefined);
  return {
    style: attack.type, swing: weapon === 'blunt' ? 'chop' : 'slash',
    isSignature: false, isTwoHanded: move.isTwoHanded ?? false, moveName: move.name,
    ...(element && { element }),
    ...(heroId === 'twinAxeKnight' && { khanAttackPhase: 'cleave' }),
  };
}
