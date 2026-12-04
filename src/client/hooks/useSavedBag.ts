// --- USE SAVED BAG ---
// The player's saved consumables, bag layout and wins, read once from
// the profile so a mid-battle character sheet can show the same
// Inventory and Profile tabs as the menu's Profile page.
import { useEffect, useState } from 'react';
import type { BagLayout } from '../../shared/game/bagLayout';
import type { CarryCard } from '../../shared/game/carryCards';
import { useAccountId } from '../lib/accountId';
import { apiClient } from '../lib/apiClient';
import { usePlayerItems } from './usePlayerItems';
import type { ActiveQuestline } from '../../shared/game/activeQuestlines';
import type { LifetimeStats } from '../../shared/game/lifetimeStats';

/** Loads the saved bag on mount; the layout can be rearranged for this fight. */
export function useSavedBag() {
  const accountId = useAccountId();
  const { items, setItems, discard } = usePlayerItems(accountId);
  const [layout, setLayout] = useState<BagLayout | undefined>();
  const [carryCards, setCarryCards] = useState<CarryCard[]>([]);
  const [activeQuestlines, setActiveQuestlines] = useState<ActiveQuestline[]>([]);
  const [wallet, setWallet] = useState<{wins:number;gold:number;lifetimeStats?: LifetimeStats | undefined}>({ wins: 0, gold: 0 });
  useEffect(() => {
    if (!accountId) return;
    let live = true;
    apiClient
      .profile()
      .then((result) => {
        if (!live) return;
        setItems(result.items);
        setLayout(result.build.bag);
        setCarryCards(result.carryCards ?? []);
        setActiveQuestlines(result.activeQuestlines ?? []);
        setWallet({ wins: result.wins, gold: result.gold, lifetimeStats: result.lifetimeStats });
      })
      .catch(() => {}); // Offline: the tabs still show the run's character and deck.
    return () => {
      live = false;
    };
  }, [accountId, setItems]);
  return { items, discard, layout, setLayout, carryCards, setCarryCards, activeQuestlines, ...wallet } as const;
}
