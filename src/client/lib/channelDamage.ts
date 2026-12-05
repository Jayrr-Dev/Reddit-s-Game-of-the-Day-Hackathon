// CHANNEL DAMAGE
// The number a channeling spell's printed Damage (or Guard, for a shield spell) grows to with its bonus so far.
import { getCard, type CardId } from '../../shared/game/cards';
import { channelPercentOf, type PendingWaitPlay } from '../../shared/game/combat';

/** Which printed number a seal shows growing: Damage for attacks, Guard for shield spells like Arcane Shell. */
export type ChannelStat = 'damage' | 'guard' | 'burn';

/** The stat a card's seal tracks, or undefined when it has neither Damage nor Guard. */
export const channelStatOf = (cardId: CardId): ChannelStat | undefined => {
  const effects = getCard(cardId).effects;
  if (effects.some(effect => effect.kind === 'damage')) return 'damage';
  if (effects.some(effect => effect.kind === 'guard')) return 'guard';
  return effects.some(effect => effect.kind === 'burn') ? 'burn' : undefined;
};

/**
 * Printed Damage or Guard with the Channel bonus so far: what an Accelerate now would give.
 * Rounds like the engine: Damage rounds down, Guard to the nearest point.
 */
export const channeledAmountOf = (cardId: CardId, bonusPercent: number): number | undefined => {
  const stat = channelStatOf(cardId);
  const effect = getCard(cardId).effects.find(effect => effect.kind === stat);
  if (!effect || !('amount' in effect)) return undefined;
  const grown = effect.amount * (1 + bonusPercent / 100);
  // Guard and elemental stacks round to the nearest point in the engine; Damage rounds down.
  return stat === 'damage' ? Math.floor(grown) : Math.round(grown);
};

/** What the spell gives if you Wait one more turn instead of Accelerating (capped at its full Channel). */
export const nextWaitAmountOf = (spell: PendingWaitPlay, turn: number): number | undefined =>
  channeledAmountOf(spell.cardId, channelPercentOf(spell, turn + 1));
