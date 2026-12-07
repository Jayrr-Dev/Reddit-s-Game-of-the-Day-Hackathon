import { FIREBALL_FALL_MS, isAreaFireSpell } from './combatFx';
import type { CombatState } from '../../shared/game/types';
import { getCard, type CardId } from '../../shared/game/cards';
import { prefersReducedMotion } from './motion';
import { DRAGONFIRE_CARD, DRAGONFIRE_FLIGHT_MS } from './dragonfire';
import { isBurnMeteorShower, meteorDelayOf } from './meteorShower';
import { spiritBombChargeOf } from './channelHeat';
import { MAGMA_SPEAR_CARD, MAGMA_SPEAR_FLIGHT_MS } from './magmaSpear';

/** Enough time for one Lasting impact to read before the next lands. */
export const LASTING_IMPACT_MS = 245;
export const DEMON_ARROW_FALL_MS = 180;
export const BLACK_NOTE_SEAL_MS = 620;
/** Soultraak opens its magic circle before the beam fires, so its release flight runs longer. */
export const SOUL_LANCE_FLIGHT_MS = 640;
/** Funeral Star's one big meteor falls slower than a fireball, so its weight reads. */
export const FUNERAL_METEOR_FALL_MS = 900;
/** Where Funeral Star lands (and leaves its crater), as shares of the field's width and height. */
export const FUNERAL_LANDING = { x: .5, y: .55 };

export const isBlackNoteCard = (cardId: string) => cardId === 'blackNote';

/** Look up the enemy that was rolled for an individual arrow, including a miss. */
export function demonArrowTarget(before: CombatState, impact: CombatState): number | undefined {
  return impact.heroes.find(unit => {
    const old = before.heroes.find(previous => previous.uid === unit.uid);
    return old && (unit.damageTaken !== old.damageTaken || unit.guard < old.guard ||
      unit.missedShots !== old.missedShots || unit.dodgedHits !== old.dodgedHits || unit.parryBlocks !== old.parryBlocks || unit.armorSoaked !== old.armorSoaked);
  })?.uid;
}

/**
 * Shared beat durations keep the card's landing and damage on the same frame.
 * `chargeTurns` is Spirit Bomb's earned charge: the bigger the bomb, the slower it falls.
 */
export const waitMotion = (cardId: CardId, chargeTurns = 0) => {
  const reduced = prefersReducedMotion();
  const spin = reduced ? 120 : 430;
  const flight = reduced ? 100 : cardId === 'spiritBomb' ? spiritBombChargeOf(chargeTurns).fallMs : cardId === 'soulLance' ? SOUL_LANCE_FLIGHT_MS : cardId === DRAGONFIRE_CARD ? DRAGONFIRE_FLIGHT_MS : cardId === MAGMA_SPEAR_CARD ? MAGMA_SPEAR_FLIGHT_MS : cardId === 'funeralStar' ? FUNERAL_METEOR_FALL_MS : isAreaFireSpell(getCard(cardId)) ? FIREBALL_FALL_MS : 320;
  return { spin, flight, total: spin + flight, reduced };
};

/** The card disappears at the first impact; keep the combat beat until the volley lands. */
export const waitReleaseHoldMs = (cardId: CardId, targetCount: number, chargeTurns = 0) => {
  const motion = waitMotion(cardId, chargeTurns);
  if (targetCount > 0 && isBlackNoteCard(cardId)) return motion.total + BLACK_NOTE_SEAL_MS;
  return motion.total + (!motion.reduced && cardId !== 'funeralStar' && targetCount > 1 && isBurnMeteorShower(getCard(cardId))
    ? meteorDelayOf(targetCount - 1) + 90 : 0);
};
