// CHANNEL DAMAGE
// The damage a channeling spell's printed number grows to with its bonus so far.
import { getCard, type CardId } from '../../shared/game/cards';
import { channelPercentOf, type PendingWaitPlay } from '../../shared/game/combat';

/** Printed per-hit Damage with the Channel bonus so far (rounded down like the engine): what a Haste now would deal. */
export const channeledDamageOf = (cardId: CardId, bonusPercent: number): number | undefined => {
  const damage = getCard(cardId).effects.find(effect => effect.kind === 'damage');
  if (!damage) return undefined;
  return Math.floor(damage.amount * (1 + bonusPercent / 100));
};

/** What the spell deals if you Wait one more turn instead of Accelerating (capped at its full Channel). */
export const nextWaitDamageOf = (spell: PendingWaitPlay, turn: number): number | undefined =>
  channeledDamageOf(spell.cardId, channelPercentOf(spell, turn + 1));
