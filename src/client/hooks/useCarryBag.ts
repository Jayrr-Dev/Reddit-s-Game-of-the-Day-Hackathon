// ===================================================================
// CARRY BAG
// Loads the cards a player can bring back into a run and tracks which
// ones are packed, respecting bag capacity and Unique limits.
// ===================================================================

import { useEffect, useState } from 'react';
import { BASE_CARRY_CAPACITY, carrySlotsForBag } from '../../shared/game/capacityUpgrades';
import { isActiveCard } from '../../shared/game/cardAvailability';
import type { CardId } from '../../shared/game/cards';
import type { CarryCard } from '../../shared/game/carryCards';
import { isUniqueInDeck } from '../../shared/game/unique';
import { apiClient } from '../lib/apiClient';

// --- HOOK ---
/** Packable cards, bag capacity and the packed selection for a run starting with `deck`. */
export function useCarryBag(accountId: string | undefined, deck: readonly CardId[]) {
  const [cards, setCards] = useState<CarryCard[]>([]);
  const [capacity, setCapacity] = useState(BASE_CARRY_CAPACITY);
  const [packedIds, setPackedIds] = useState<string[]>([]);
  useEffect(() => {
    if (!accountId) return;
    let live = true;
    apiClient.profile(accountId).then(result => {
      if (!live) return;
      setCards((result.carryCards ?? []).filter(entry => isActiveCard(entry.cardId)));
      setCapacity(carrySlotsForBag(result.items ?? {}));
    }).catch(() => { /* No bag: the run starts without packed cards. */ });
    return () => { live = false; };
  }, [accountId]);

  // Keep only packed cards that still fit beside the deck (Unique cards once).
  const selected: CarryCard[] = [];
  for (const id of packedIds) {
    const card = cards.find(candidate => candidate.id === id);
    if (card && !isUniqueInDeck([...deck, ...selected.map(entry => entry.cardId)], card.cardId)) selected.push(card);
  }
  /** Packs one card when there is room and it is not a second Unique copy. */
  const pack = (id: string) => {
    const card = cards.find(entry => entry.id === id);
    if (selected.length >= capacity || !card || selected.some(entry => entry.id === id) ||
      isUniqueInDeck([...deck, ...selected.map(entry => entry.cardId)], card.cardId)) return;
    setPackedIds([...selected.map(entry => entry.id), id]);
  };
  /** Takes one card back out of the bag. */
  const remove = (id: string) => setPackedIds(current => current.filter(entry => entry !== id));
  return { cards, capacity, selected, pack, remove };
}
