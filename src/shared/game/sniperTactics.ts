import type { HeroDef, HeroMove, HeroUnit } from './types.ts';

/** Revamped Story encounters have a region, and Training explicitly opts in. */
export const usesSniperTactics = (unit: Pick<HeroUnit, 'regionalMoveRegion' | 'trainingSniper'>, hero: HeroDef): boolean =>
  hero.archetype === 'sniper' && (unit.regionalMoveRegion !== undefined || unit.trainingSniper === true);

/** Every Sniper shot reaches Backline and has Longrange (stronger from the Backline), not other dodge effects. */
export const withSniperShots = (moves: readonly HeroMove[]): readonly HeroMove[] => moves.map(move => ({
  ...move, effects: move.effects.map(effect => effect.kind === 'attack' && effect.type === 'range'
    ? { ...effect, maxRange: 3 as const, longshot: true } : effect),
}));
