// CHANNEL DAMAGE
// The damage a channeling spell's printed number grows to with its bonus so far.
import { getCard, type CardId } from '../../shared/game/cards';

/** Printed per-hit Damage with the Channel bonus so far (rounded down like the engine); undefined until a turn has passed or if it deals none. */
export const channeledDamageOf = (cardId: CardId, bonusPercent: number): number | undefined => {
  const damage = getCard(cardId).effects.find(effect => effect.kind === 'damage');
  // Shown only once the turn ends and the first Channel turn has counted (Sam, 2026-12-04).
  if (!damage || bonusPercent <= 0) return undefined;
  return Math.floor(damage.amount * (1 + bonusPercent / 100));
};
