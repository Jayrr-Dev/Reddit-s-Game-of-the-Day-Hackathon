// LIGHT PILLAR
// Which Magic spells call down a pillar of light, and how.
import type { CardDef } from '../../shared/game/types';

/** Magic spells at or above this Energy cost get the light pillar. */
export const LIGHT_PILLAR_MIN_COST = 3;

/** One pillar per target in turn, or one board-wide laser for an AoE spell. */
export type LightPillarMode = 'single' | 'area';

/** The pillar a card calls down, if any: a 3+ cost Magic card that deals damage. */
export const lightPillarModeOf = (card: Pick<CardDef, 'type' | 'cost' | 'effects'>): LightPillarMode | undefined => {
  if (card.type !== 'magic' || card.cost < LIGHT_PILLAR_MIN_COST) return undefined;
  const damage = card.effects.find(effect => effect.kind === 'damage');
  if (!damage) return undefined;
  return damage.target === 'all' ? 'area' : 'single';
};
