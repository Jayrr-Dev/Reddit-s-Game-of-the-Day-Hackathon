import { FIREBALL_FALL_MS, isAreaFireSpell } from './combatFx';
import { getCard, type CardId } from '../../shared/game/cards';
import { prefersReducedMotion } from './motion';
import { isBurnMeteorShower, meteorDelayOf } from './meteorShower';

/** Shared beat durations keep the card's landing and damage on the same frame. */
export const waitMotion = (cardId: CardId) => {
  const reduced = prefersReducedMotion();
  const spin = reduced ? 120 : 430;
  const flight = reduced ? 100 : isAreaFireSpell(getCard(cardId)) ? FIREBALL_FALL_MS : 320;
  return { spin, flight, total: spin + flight, reduced };
};

/** The card disappears at the first impact; keep the combat beat until the volley lands. */
export const waitReleaseHoldMs = (cardId: CardId, targetCount: number) => {
  const motion = waitMotion(cardId);
  return motion.total + (!motion.reduced && targetCount > 1 && isBurnMeteorShower(getCard(cardId))
    ? meteorDelayOf(targetCount - 1) + 90 : 0);
};
