import { getHero, heroWeaponOf, unitTypeOf, type HeroId } from '../../shared/game/heroes';
import type { HeroAction } from './heroLooks.ts';

export type BossIntroId = 'crashLanding' | 'groundMarch' | 'beastProwl' | 'manifest' | 'riseFromBelow';
type EntranceEffect = 'sky' | 'footstep' | 'impact' | 'magic';
export type BossIntro = { effect: EntranceEffect; hasFallSounds: boolean };

export const BOSS_INTROS: Record<BossIntroId, BossIntro> = {
  crashLanding: { effect: 'sky', hasFallSounds: true },
  groundMarch: { effect: 'footstep', hasFallSounds: false },
  beastProwl: { effect: 'impact', hasFallSounds: false },
  manifest: { effect: 'magic', hasFallSounds: false },
  riseFromBelow: { effect: 'impact', hasFallSounds: false },
};

const OVERRIDES: Partial<Record<HeroId, BossIntroId>> = {
  sloth: 'riseFromBelow',
  greed: 'groundMarch',
  envy: 'beastProwl',
  gluttony: 'beastProwl',
  lust: 'manifest',
  grandangelRaziel: 'manifest',
  grandangelGeonosis: 'manifest',
  lightLordMori: 'manifest',
  grandGriffon: 'crashLanding',
};

/** Stage the actual body first, rather than putting every boss in a falling animation. */
export function bossIntroIdOf(heroId: HeroId): BossIntroId {
  const override = OVERRIDES[heroId];
  if (override) return override;
  const hero = getHero(heroId);
  const type = unitTypeOf(heroId);
  if (type === 'angel' || type === 'dragon' || hero.moves.some(move => move.effects.some(effect => effect.kind === 'soar')))
    return 'crashLanding';
  if (type === 'beast') return 'beastProwl';
  if (heroWeaponOf(heroId) === 'spell' || (heroWeaponOf(heroId) === 'none' &&
      hero.moves.some(move => move.effects.some(effect => effect.kind === 'attack' && effect.type === 'magic')))) return 'manifest';
  return 'groundMarch';
}

export const bossIntroOf = (heroId: HeroId): BossIntro => BOSS_INTROS[bossIntroIdOf(heroId)];

/** Play a single actual character move on the sprite only, not through the combat reducer. */
export function bossEntranceActionOf(heroId: HeroId): HeroAction | null {
  if (heroId === 'heroOfTheNorth') return {
    style: 'support', swing: 'slash', isSignature: false, isTwoHanded: false, moveName: 'Frostwatch Laugh',
  };
  const hero = getHero(heroId);
  const move = heroId === 'archangelMikhael' ? hero.moves.find(candidate => candidate.name === 'Divide the Earth')
    : hero.moves.find(candidate => candidate.effects.some(effect => effect.kind === 'attack'));
  const attack = move?.effects.find(effect => effect.kind === 'attack');
  if (!move || !attack || (attack.type !== 'melee' && attack.type !== 'range' && attack.type !== 'magic')) return null;
  const elemental = move.effects.find(effect => effect.kind === 'burn' || effect.kind === 'shock' || effect.kind === 'frost');
  const element = move.element ?? (elemental?.kind === 'burn' ? 'fire'
    : elemental?.kind === 'shock' ? 'lightning' : elemental?.kind === 'frost' ? 'ice' : undefined);
  return {
    style: attack.type, swing: heroWeaponOf(heroId) === 'blunt' ? 'chop' : 'slash',
    isSignature: false, isTwoHanded: move.isTwoHanded ?? false, moveName: move.name,
    ...(element && { element }),
    ...(heroId === 'twinAxeKnight' && { khanAttackPhase: 'cleave' }),
  };
}
