// ===================================================================
// USES (EXHAUST)
// A limited-use card can be played a few times per fight (EXHAUST_USES,
// or its own number), then it's removed until the next battle. Its card shows
// remaining uses: "Uses 3/3", "Uses 2/3", "Uses 1/3". Copies can't
// be told apart, so they wear out one at a time.
// ===================================================================

import { getCard, type CardId } from './cards.ts';
import { EXHAUST_USES } from './rules.ts';
import type { UsesSpent } from './types.ts';

// --- READS ---
/** How many uses a card has, or null for a card that doesn't Exhaust. */
export const usesOf = (cardId: CardId, bonusUses = 0, equipmentUses = 0): number | null => {
  const cardDef = getCard(cardId);
  if (!cardDef.keywords.includes('exhaust')) return null;
  // bonusUses: extra plays from the skill tree (Overflow on Utility).
  return (cardDef.uses ?? EXHAUST_USES) + (cardDef.fixedUses ? 0 : bonusUses) + equipmentUses;
};

/** Uses already spent on this card's current copy. */
export const usesSpentOn = (usesSpent: UsesSpent, cardId: CardId): number =>
  usesSpent[cardId] ?? 0;

/** These limited-use cards run out across the whole run, not just a fight. */
export const hasRunUses = (id: CardId): boolean => id === 'finalMatch';

export function runUsesSpent(spent: UsesSpent): UsesSpent {
  const matchbox = spent.finalMatch;
  return matchbox ? { finalMatch: matchbox } : {};
}

// --- SPENDING ---
/**
 * Counts one play of `cardId`. Its last use removes it from the fight, and the count
 * clears so the next copy starts fresh. Cards that don't Exhaust are
 * never counted.
 */
export const spendUse = (
  usesSpent: UsesSpent,
  cardId: CardId,
  bonusUses = 0,
  equipmentUses = 0
): { usesSpent: UsesSpent; isExhausted: boolean } => {
  const uses = usesOf(cardId, bonusUses, equipmentUses);
  if (uses === null) return { usesSpent, isExhausted: false };
  const spent = usesSpentOn(usesSpent, cardId) + 1;
  if (spent < uses)
    return { usesSpent: { ...usesSpent, [cardId]: spent }, isExhausted: false };
  const rest = { ...usesSpent };
  delete rest[cardId];
  return { usesSpent: rest, isExhausted: true };
};

/** The deck without copies permanently destroyed in a fight (one per entry). */
export const deckWithout = (
  deck: readonly CardId[],
  exhausted: readonly CardId[]
): CardId[] =>
  exhausted.reduce<CardId[]>(
    (left, spent) => {
      const at = left.indexOf(spent);
      return at < 0 ? left : left.filter((_, index) => index !== at);
    },
    [...deck]
  );
