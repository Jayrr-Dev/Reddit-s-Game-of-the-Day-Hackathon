import type { RunAction, RunState } from '../../shared/game/run';

const grew = (before: readonly unknown[] | undefined, after: readonly unknown[] | undefined) =>
  (after?.length ?? 0) > (before?.length ?? 0);

/** Compare owned cards rather than the deck alone: returning a stashed card is not a gain. */
function ownedCards(run: RunState) {
  return [...run.deck, ...(run.restStash ?? []).map(card => card.id)];
}

/** The copies in `after` that `before` did not already hold. */
function newCopies<T>(before: readonly T[], after: readonly T[]): T[] {
  const copies = new Map<T, number>();
  for (const id of before) copies.set(id, (copies.get(id) ?? 0) + 1);
  return after.filter(id => {
    const remaining = copies.get(id) ?? 0;
    if (!remaining) return true;
    copies.set(id, remaining - 1);
    return false;
  });
}

function gainedCopy<T>(before: readonly T[], after: readonly T[]) {
  return newCopies(before, after).length > 0;
}

/** The card and equipment ids this action newly handed over. */
export type GainedIds = { cards: readonly string[]; gear: readonly string[] };
const gainedIds = (before: RunState, after: RunState): GainedIds => ({
  cards: newCopies(ownedCards(before), ownedCards(after)),
  gear: newCopies(before.character.inventory.map(item => item.id), after.character.inventory.map(item => item.id)),
});

/** What a gain sounds like: cards are stashed into the deck, everything else is a prize. */
export type AcquisitionKind = 'card' | 'collectible';
export type AcquisitionCue = { kind: AcquisitionKind; legendary?: boolean };

/** Detect acquisitions in an accepted action, not offers, restores, or duplicate clicks. */
export function gainedRunCollectible(before: RunState, after: RunState, action: RunAction): boolean {
  return runAcquisition(before, after, action) !== undefined;
}

/** A fresh cue for this action's gain, or nothing when nothing was gained. */
// The rarity check is passed in so this module stays free of the card and gear catalogs.
export function acquisitionCueOf(before: RunState, after: RunState, action: RunAction,
  isLegendaryGain: (gained: GainedIds) => boolean = () => false): AcquisitionCue | undefined {
  const kind = runAcquisition(before, after, action);
  return kind && { kind, ...(isLegendaryGain(gainedIds(before, after)) && { legendary: true }) };
}

/** Classify the gain; non-card collectibles win when both happen at once. */
function runAcquisition(before: RunState, after: RunState, action: RunAction): AcquisitionKind | undefined {
  if (before === after || action.type === 'starterDeck' || action.type === 'acceptDailyPandora') return undefined;
  if (grew(before.capacityQuestClaims, after.capacityQuestClaims) ||
      grew(before.worldShopPurchases, after.worldShopPurchases) ||
      // Curio prizes: World Items and run relics (artifacts keep their own Hell gift cue).
      grew(before.storyCurioWorldItems, after.storyCurioWorldItems) ||
      grew(before.storyCurioRelics, after.storyCurioRelics) ||
      (!before.foundHexBox && !!after.foundHexBox)) return 'collectible';
  if (before.character.inventory !== after.character.inventory &&
      gainedCopy(before.character.inventory.map(item => item.id), after.character.inventory.map(item => item.id))) return 'collectible';
  const gainedCard = (before.deck !== after.deck || before.restStash !== after.restStash) &&
    gainedCopy(ownedCards(before), ownedCards(after));
  return gainedCard ? 'card' : undefined;
}
