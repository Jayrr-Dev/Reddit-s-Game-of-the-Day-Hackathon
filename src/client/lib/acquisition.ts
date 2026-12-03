import type { RunAction, RunState } from '../../shared/game/run';

const grew = (before: readonly unknown[] | undefined, after: readonly unknown[] | undefined) =>
  (after?.length ?? 0) > (before?.length ?? 0);

/** Compare owned cards rather than the deck alone: returning a stashed card is not a gain. */
function ownedCards(run: RunState) {
  return [...run.deck, ...(run.restStash ?? []).map(card => card.id)];
}

function gainedCopy<T>(before: readonly T[], after: readonly T[]) {
  const copies = new Map<T, number>();
  for (const id of before) copies.set(id, (copies.get(id) ?? 0) + 1);
  return after.some(id => {
    const remaining = copies.get(id) ?? 0;
    if (!remaining) return true;
    copies.set(id, remaining - 1);
    return false;
  });
}

/** Detect acquisitions in an accepted action, not offers, restores, or duplicate clicks. */
export function gainedRunCollectible(before: RunState, after: RunState, action: RunAction): boolean {
  if (before === after || action.type === 'starterDeck' || action.type === 'acceptDailyPandora') return false;
  if (grew(before.capacityQuestClaims, after.capacityQuestClaims) ||
      grew(before.worldShopPurchases, after.worldShopPurchases) ||
      (!before.foundHexBox && !!after.foundHexBox)) return true;
  if (before.character.inventory !== after.character.inventory &&
      gainedCopy(before.character.inventory.map(item => item.id), after.character.inventory.map(item => item.id))) return true;
  return (before.deck !== after.deck || before.restStash !== after.restStash) &&
    gainedCopy(ownedCards(before), ownedCards(after));
}
