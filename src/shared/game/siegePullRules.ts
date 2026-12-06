import { APPROVED_SIEGE_BY_REGION } from './approvedRoster.ts';
import type { HeroId } from './heroes.ts';
import type { HeroMove } from './types.ts';

/** Keep previous signed Stories and Daily replays unchanged. */
export const NO_SIEGE_PULL_CONQUEST_VERSION = 103;
export const NO_SIEGE_PULL_ENDLESS_VERSION = 20;
export const BALLISTA_WINCH_BACK = 'Winch Back';

const SIEGE_IDS = new Set<HeroId>(APPROVED_SIEGE_BY_REGION);
export const isSiegeHero = (id: HeroId): boolean => SIEGE_IDS.has(id);

export function siegePullRules(id: HeroId, move: HeroMove, legacy = false): HeroMove {
  if (legacy) {
    return id === 'ballista' && move.name === BALLISTA_WINCH_BACK
      ? { ...move, effects: [...move.effects, { kind: 'pullPlayer', lines: 1 }] }
      : move;
  }
  return isSiegeHero(id) && move.effects.some(effect => effect.kind === 'pullPlayer')
    ? { ...move, effects: move.effects.filter(effect => effect.kind !== 'pullPlayer') } : move;
}
