import { KEMOR_INTRO_POSE } from '../../shared/game/kemor.ts';
import { getHero, heroWeaponOf, unitTypeOf, type HeroId } from '../../shared/game/heroes';
import { selectBossEntranceAction } from './bossEntranceAction';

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

export const bossEntranceActionOf = (id: HeroId) => id === 'kemor'
  ? { style: 'support' as const, swing: 'slash' as const, isSignature: false, isTwoHanded: false, moveName: KEMOR_INTRO_POSE }
  : selectBossEntranceAction(id, getHero(id).moves, heroWeaponOf(id));
