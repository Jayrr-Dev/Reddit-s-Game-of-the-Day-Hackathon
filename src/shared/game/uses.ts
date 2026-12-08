// ===================================================================
// USES (EXHAUST)
// A limited-use card can be played a few times (EXHAUST_USES, or its own
// number). Runs with run-wide Uses (Conquest v91+, Daily v19+, or adopted with
// the 'runWideUses' action) count those plays across the whole run, and the
// last one destroys the copy for the rest of the run. Older runs reset the
// count each fight (only RUN_CONSUMABLES carry). Its card shows
// remaining uses: "Consume 3/3", "Consume 2/3", "Consume 1/3". Copies can't
// be told apart, so they wear out one at a time.
// The separate 'fightUse' keyword ("Use 3/3", Sam 2026-12-07) counts per
// fight only: its last play Removes the copy, and the count resets next fight.
// ===================================================================

import { getCard, type CardId } from './cards.ts';
import { EXHAUST_USES, MIN_UTILITY_USES } from './rules.ts';
import type { UsesSpent } from './types.ts';

// --- READS ---
/** True for a Use card: plays counted per fight, last one Removes (never Destroys). */
export const isFightUse = (cardId: CardId): boolean => getCard(cardId).keywords.includes('fightUse');

/** True for any card with a play counter: Consume (per run) or Use (per fight). */
export const hasLimitedUses = (cardId: CardId): boolean =>
  getCard(cardId).keywords.includes('exhaust') || isFightUse(cardId);

/** How many uses a card has, or null for a card that doesn't Exhaust. */
export const usesOf = (cardId: CardId, bonusUses = 0, equipmentUses = 0, legacyAngelHeart = false): number | null => {
  const cardDef = getCard(cardId);
  if (!hasLimitedUses(cardId)) return null;
  // Utility defaults to at least three uses; Angel Heart Elixir has its own cap.
  const printed = cardDef.uses ?? EXHAUST_USES;
  const base = cardId === 'pilgrimStep' ? (legacyAngelHeart ? 3 : printed)
    : cardDef.type === 'utility' ? Math.max(printed, MIN_UTILITY_USES) : printed;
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
  !isFightUse(id) && (runWideUses || id === 'finalMatch' || (!legacyStoryPolish && RUN_CONSUMABLES.some(card => card === id)));

/** The spent uses a run keeps between fights: all of them under run-wide Uses. */
export function runUsesSpent(spent: UsesSpent, legacyStoryPolish = false, runWideUses = false): UsesSpent {
  // Use cards reset every fight, so their counts never carry.
  if (runWideUses) return Object.fromEntries(Object.entries(spent).filter(([id]) => !isFightUse(id as CardId))) as UsesSpent;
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
  equipmentUses = 0,
  legacyAngelHeart = false,
): { usesSpent: UsesSpent; isExhausted: boolean } => {
  const uses = usesOf(cardId, bonusUses, equipmentUses, legacyAngelHeart);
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
