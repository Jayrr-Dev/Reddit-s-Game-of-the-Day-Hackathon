import { isGuardExpansionCard } from './guardExpansionAvailability.ts';
// ===================================================================
// BORROWED DECK EDITS
// Borrowed Powers that reshape the deck itself: Destroy removes copies
// the player picks, Transform turns picked copies into random cards,
// Add card puts one of three offered cards into the draw pile.
// Both act on physical copies (deck positions), the same identity the
// battle uses for imbues, so duplicates can be told apart.
// ===================================================================

import { ALL_CARD_IDS, getCard, isCardInPlay, type CardId } from './cards.ts';
import { activeCopies, MIN_DECK_AFTER_DESTROY, type BorrowedPower } from './borrowedPowers.ts';
import { matchesStoryRewardClass } from './rewards.ts';
import { hashSeed, nextInt, pickOne } from './rng.ts';
import type { StarterName } from './starters.ts';
import type { CardRarity, CombatState } from './types.ts';
import { isUniqueInDeck } from './unique.ts';

// --- RULES ---
/** Basic counts as Common; nothing goes past Legendary (same ladder as Greed's trades). */
const RARITY_LADDER = ['common', 'uncommon', 'rare', 'epic', 'legendary'] as const;

type DeckEdit = { deck: CardId[]; combat: CombatState };

// --- TARGETS ---
/** How many picks this power needs; 0 when it needs none. Add card takes one offer index. */
export function powerTargetCount(power: BorrowedPower): number {
  const { benefit } = power;
  return benefit.kind === 'destroy' || benefit.kind === 'transform' ? benefit.count : benefit.kind === 'addCard' ? 1 : 0;
}

/** Destroy/Transform: `count` distinct live copies. Add card: one index into its offered cards. */
export function validPowerTargets(power: BorrowedPower, live: readonly number[], targets: readonly number[]): boolean {
  const count = powerTargetCount(power);
  if (targets.length !== count || new Set(targets).size !== count) return false;
  if (power.benefit.kind === 'addCard') return targets[0]! >= 0 && targets[0]! < power.benefit.cards.length;
  if (!targets.every(copy => live.includes(copy))) return false;
  return power.benefit.kind !== 'destroy' || live.length - count >= MIN_DECK_AFTER_DESTROY;
}

// --- PILE HELPERS ---
/** Remove one copy from whichever pile holds it, keeping the slot-for-slot arrays aligned. A stashed copy is set aside, not destroyed. */
function withoutCopy(combat: CombatState, copy: number, destroy = true): CombatState {
  const copies = combat.copies;
  if (!copies) return combat;
  const inHand = copies.hand.indexOf(copy);
  const inDraw = copies.draw.indexOf(copy);
  const inDiscard = copies.discard.indexOf(copy);
  const drop = <T>(list: readonly T[], at: number) => list.filter((_, i) => i !== at);
  const card = inHand >= 0 ? combat.hand[inHand] : inDraw >= 0 ? combat.drawPile[inDraw] : combat.discardPile[inDiscard];
  return { ...combat,
    ...(inHand >= 0 && { hand: drop(combat.hand, inHand), handImbues: drop(combat.handImbues, inHand),
      ...(combat.handFatigue && { handFatigue: drop(combat.handFatigue, inHand) }) }),
    ...(inDraw >= 0 && { drawPile: drop(combat.drawPile, inDraw) }),
    ...(inDiscard >= 0 && { discardPile: drop(combat.discardPile, inDiscard) }),
    exhausted: card && destroy ? [...combat.exhausted, card] : combat.exhausted,
    copies: { ...copies, hand: drop(copies.hand, inHand), draw: drop(copies.draw, inDraw),
      discard: drop(copies.discard, inDiscard), destroyed: destroy ? [...copies.destroyed, copy] : copies.destroyed } };
}

// --- DAILY STASH ---
/** Set picked copies aside (Daily Rest Site stash). Their imbues stay on the copy for when they return. */
export function setAsideCopies(combat: CombatState, copies: readonly number[]): CombatState {
  return copies.reduce((next, copy) => withoutCopy(next, copy, false), combat);
}

/** Put stashed copies back on top of the discard pile. */
export function returnCopies(combat: CombatState, deck: readonly CardId[], copies: readonly number[]): CombatState {
  if (!combat.copies) return combat;
  return { ...combat, discardPile: [...combat.discardPile, ...copies.map(copy => deck[copy]!)],
    copies: { ...combat.copies, discard: [...combat.copies.discard, ...copies] } };
}

/** Swap the card printed on one copy in place; its old imbues fall away with the old card. */
function replaceCopy(combat: CombatState, copy: number, card: CardId): CombatState {
  const copies = combat.copies;
  if (!copies) return combat;
  const swap = (list: readonly CardId[], at: number) => list.map((id, i) => i === at ? card : id);
  const inHand = copies.hand.indexOf(copy);
  const inDraw = copies.draw.indexOf(copy);
  const inDiscard = copies.discard.indexOf(copy);
  const { [copy]: _dropped, ...gifts } = copies.gifts;
  return { ...combat,
    ...(inHand >= 0 && { hand: swap(combat.hand, inHand), handImbues: combat.handImbues.map((list, i) => i === inHand ? [] : list) }),
    ...(inDraw >= 0 && { drawPile: swap(combat.drawPile, inDraw) }),
    ...(inDiscard >= 0 && { discardPile: swap(combat.discardPile, inDiscard) }),
    copies: { ...copies, gifts } };
}

/** Shuffle a new copy into the draw pile at a seeded spot. */
function withNewCopy(combat: CombatState, copy: number, card: CardId, seed: number): CombatState {
  const copies = combat.copies;
  if (!copies) return combat;
  const [at] = nextInt(hashSeed(seed + ':add-card-at'), combat.drawPile.length + 1);
  const insert = <T>(list: readonly T[], value: T) => [...list.slice(0, at), value, ...list.slice(at)];
  return { ...combat, drawPile: insert(combat.drawPile, card), copies: { ...copies, draw: insert(copies.draw, copy) } };
}

// --- TRANSFORM POOL ---
/** Class-fitting cards of the rolled rarity that the deck can legally hold. */
function transformPool(given: CardId, rarityUp: boolean, deck: readonly CardId[], starter: StarterName | undefined, guardExpansion: boolean): CardId[] {
  const rung = Math.max(0, RARITY_LADDER.indexOf(getCard(given).rarity as typeof RARITY_LADDER[number]));
  const rarity: CardRarity = RARITY_LADDER[Math.min(RARITY_LADDER.length - 1, rung + (rarityUp ? 1 : 0))]!;
  return ALL_CARD_IDS.filter(id => {
    const card = getCard(id);
    return (guardExpansion || !isGuardExpansionCard(id)) && id !== given && card.rarity === rarity && isCardInPlay(id) && !card.trainingOnly && !card.questOnly &&
      (!starter || matchesStoryRewardClass(id, starter)) && !isUniqueInDeck(deck, id);
  });
}

// --- APPLY ---
/** Destroy, transform or add the picked cards. Returns undefined when the pick is not allowed. */
export function applyDeckEdit(edit: DeckEdit, power: BorrowedPower, targets: readonly number[], starter?: StarterName, guardExpansion = false): DeckEdit | undefined {
  const { benefit } = power;
  if (benefit.kind !== 'destroy' && benefit.kind !== 'transform' && benefit.kind !== 'addCard') return edit;
  if (!validPowerTargets(power, activeCopies(edit.combat), targets)) return undefined;
  let { deck, combat } = edit;
  if (benefit.kind === 'addCard') {
    const card = benefit.cards[targets[0]!]!;
    return { deck: [...deck, card], combat: withNewCopy(combat, deck.length, card, power.seed) };
  }
  for (const copy of [...targets].sort((a, b) => a - b)) {
    if (benefit.kind === 'destroy') { combat = withoutCopy(combat, copy); continue; }
    const pool = transformPool(deck[copy]!, benefit.rarityUp, deck, starter, guardExpansion);
    if (!pool.length) continue;
    const [card] = pickOne(hashSeed(power.seed + ':transform:' + copy), pool);
    deck = deck.map((id, i) => i === copy ? card : id);
    combat = replaceCopy(combat, copy, card);
  }
  return { deck, combat };
}
