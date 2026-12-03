import { getCard, type CardId } from './cards.ts';

/** Event-only class. This is not a native displayed card type or a loot pool. */
export function isCurioSkillCard(id: CardId): boolean {
  const card = getCard(id);
  return !card.questOnly && !card.judgement && !card.trainingOnly && !card.retired && card.pool !== 'unit' &&
    (card.type === 'defend' || card.type === 'buff' || card.type === 'movement') &&
    !card.effects.some(effect => effect.kind === 'damage' || effect.kind === 'reap' || effect.kind === 'random');
}

export const CURIO_SKILL_RULE = 'Skills are non-damaging Defend, Buff, or Movement cards.';
