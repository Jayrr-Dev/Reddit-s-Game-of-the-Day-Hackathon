// --- USE SAVED BAG ---
// The player's saved consumables, bag layout and wins, read once from
// the profile so a mid-battle character sheet can show the same
// Inventory and Profile tabs as the menu's Profile page.
import { createContext, useContext, useEffect, useState } from 'react';
import { isBagLayout, type BagLayout } from '../../shared/game/bagLayout';
import type { CarryCard } from '../../shared/game/carryCards';
import { useAccountId } from '../lib/accountId';
import { apiClient } from '../lib/apiClient';
import { useMapExpansionScope } from '../lib/mapExpansion';
import { usePlayerItems } from './usePlayerItems';
import type { ActiveQuestline } from '../../shared/game/activeQuestlines';
import type { LifetimeStats } from '../../shared/game/lifetimeStats';

export const BagDraftScope = createContext<string | undefined>(undefined);

const draftKey = (scope: string) => 'villain-arc:run-bag:' + scope;
const readDraft = (scope: string | undefined): BagLayout | undefined => {
  if (!scope) return;
  try {
    const saved: unknown = JSON.parse(window.sessionStorage.getItem(draftKey(scope)) ?? 'null');
    return isBagLayout(saved) ? saved : undefined;
  } catch { return undefined; }
};

/** Account layout is the starting arrangement; a run only edits its own draft. */
export function useSavedBag(training = false) {
  const accountId = useAccountId();
  const mapScope = useMapExpansionScope();
  const runScope = useContext(BagDraftScope) ?? mapScope;
  const scope = training ? 'training:' + (accountId ?? 'guest') : runScope;
  const { items, setItems, discard } = usePlayerItems(accountId);
  const [layout, setLayout] = useState(() => readDraft(scope));
  const [ready, setReady] = useState(!accountId);
  const updateLayout = (next: BagLayout) => {
    setLayout(next);
    if (scope) {
      try { window.sessionStorage.setItem(draftKey(scope), JSON.stringify(next)); }
      catch { /* The current sheet remains usable if browser storage is unavailable. */ }
    }
  };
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
        setLayout(current => current ?? readDraft(scope) ?? result.build.bag);
        setReady(true);
        setCarryCards(result.carryCards ?? []);
        setActiveQuestlines(result.activeQuestlines ?? []);
        setWallet({ wins: result.wins, gold: result.gold, lifetimeStats: result.lifetimeStats });
      })
      .catch(() => {}); // Offline: the tabs still show the run's character and deck.
    return () => {
      live = false;
    };
  }, [accountId, scope, setItems]);
  return { ready, items, discard, layout, setLayout: updateLayout, carryCards, setCarryCards, activeQuestlines, ...wallet } as const;
}
