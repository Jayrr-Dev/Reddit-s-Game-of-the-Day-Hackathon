import { FIREBALL_FALL_MS, isAreaFireSpell } from './combatFx';
import type { CombatState } from '../../shared/game/types';
import { getCard, type CardId } from '../../shared/game/cards';
import { prefersReducedMotion } from './motion';
import { DRAGONFIRE_CARD, DRAGONFIRE_FLIGHT_MS } from './dragonfire';
import { isBurnMeteorShower, meteorDelayOf } from './meteorShower';

/** Enough time for one Lasting impact to read before the next lands. */
export const LASTING_IMPACT_MS = 245;
export const DEMON_ARROW_FALL_MS = 180;
export const BLACK_NOTE_SEAL_MS = 620;

export const isBlackNoteCard = (cardId: string) => cardId === 'blackNote';

/** Look up the enemy that was rolled for an individual arrow, including a miss. */
export function demonArrowTarget(before: CombatState, impact: CombatState): number | undefined {
  return impact.heroes.find(unit => {
    const old = before.heroes.find(previous => previous.uid === unit.uid);
    return old && (unit.damageTaken !== old.damageTaken || unit.guard < old.guard ||
      unit.missedShots !== old.missedShots || unit.dodgedHits !== old.dodgedHits || unit.armorSoaked !== old.armorSoaked);
  })?.uid;
}

/** Shared beat durations keep the card's landing and damage on the same frame. */
export const waitMotion = (cardId: CardId) => {
  const reduced = prefersReducedMotion();
  const spin = reduced ? 120 : 430;
  const flight = reduced ? 100 : cardId === 'spiritBomb' ? 760 : cardId === DRAGONFIRE_CARD ? DRAGONFIRE_FLIGHT_MS : isAreaFireSpell(getCard(cardId)) ? FIREBALL_FALL_MS : 320;
  return { spin, flight, total: spin + flight, reduced };
};

/** The card disappears at the first impact; keep the combat beat until the volley lands. */
export const waitReleaseHoldMs = (cardId: CardId, targetCount: number) => {
  const motion = waitMotion(cardId);
  if (targetCount > 0 && isBlackNoteCard(cardId)) return motion.total + BLACK_NOTE_SEAL_MS;
  return motion.total + (!motion.reduced && cardId !== 'funeralStar' && targetCount > 1 && isBurnMeteorShower(getCard(cardId))
    ? meteorDelayOf(targetCount - 1) + 90 : 0);
};
