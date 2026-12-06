// ===================================================================
// USES (EXHAUST)
// A limited-use card can be played a few times (EXHAUST_USES, or its own
// number). Runs with run-wide Uses (Conquest v91+, Daily v19+, or adopted with
// the 'runWideUses' action) count those plays across the whole run, and the
// last one destroys the copy for the rest of the run. Older runs reset the
// count each fight (only RUN_CONSUMABLES carry). Its card shows
// remaining uses: "Uses 3/3", "Uses 2/3", "Uses 1/3". Copies can't
// be told apart, so they wear out one at a time.
// ===================================================================

import { getCard, type CardId } from './cards.ts';
import { EXHAUST_USES, MIN_UTILITY_USES } from './rules.ts';
import type { UsesSpent } from './types.ts';

// --- READS ---
/** How many uses a card has, or null for a card that doesn't Exhaust. */
export const usesOf = (cardId: CardId, bonusUses = 0, equipmentUses = 0): number | null => {
  const cardDef = getCard(cardId);
  if (!cardDef.keywords.includes('exhaust')) return null;
  // Every Utility card gets at least 3 uses (Sam, 2026-12-06), whatever its entry prints.
  const printed = cardDef.uses ?? EXHAUST_USES;
  const base = cardDef.type === 'utility' ? Math.max(printed, MIN_UTILITY_USES) : printed;
  // bonusUses: extra plays from the skill tree (Overflow on Utility).
  return base + (cardDef.fixedUses ? 0 : bonusUses) + equipmentUses;
};

/** Uses already spent on this card's current copy. */
export const usesSpentOn = (usesSpent: UsesSpent, cardId: CardId): number =>
  usesSpent[cardId] ?? 0;

/** Before run-wide Uses, only these limited-use cards ran out across the whole run. */
const RUN_CONSUMABLES = ['finalMatch', 'healingPotion', 'goldenApple', 'enchantedGoldenApple'] as const satisfies readonly CardId[];
/** True when this card's uses count across the run (and its last use destroys it for the run). */
export const hasRunUses = (id: CardId, legacyStoryPolish = false, runWideUses = false): boolean =>
  runWideUses || id === 'finalMatch' || (!legacyStoryPolish && RUN_CONSUMABLES.some(card => card === id));

/** The spent uses a run keeps between fights: all of them under run-wide Uses. */
export function runUsesSpent(spent: UsesSpent, legacyStoryPolish = false, runWideUses = false): UsesSpent {
  if (runWideUses) return { ...spent };
  const carried: UsesSpent = {};
  for (const id of RUN_CONSUMABLES) if (spent[id] && hasRunUses(id, legacyStoryPolish)) carried[id] = spent[id];
  return carried;
}

// --- SPENDING ---
/**
 * Counts one play of `cardId`. Its last use destroys the copy, and the count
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
