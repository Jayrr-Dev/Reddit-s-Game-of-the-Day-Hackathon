// ===================================================================
// RANKED DAILY FLOW
// The Daily Run's opening steps in order (Sam, 2026-12-08):
// class -> decksets -> picks 1-5 -> Curse or Blessing -> amulet -> rings
// -> picks 6-10 -> Begin (the Sin artifact screen follows in the run).
// ===================================================================

import { useState } from 'react';
import {
  RANKED_DAILY_BOON_AFTER_PICK, RANKED_DAILY_DECKSET_REFRESHES, RANKED_DAILY_DECKSET_SLOTS, RANKED_DAILY_DRAFT_ROUNDS,
  RANKED_DAILY_RINGS_KEPT, rankedDailyBoonOffers, rankedDailyChoices, rankedDailyChosenDecksets, rankedDailyGearOffer, rankedDailyOffers,
  type RankedDailyBoonKind, type RankedDailyStart,
} from '../../shared/game/rankedDaily';
import type { FeaturedDecksetId } from '../../shared/game/decksetCatalog';
import type { StarterName } from '../../shared/game/starters';

// --- TYPES ---
export type RankedDailyStep = 'class' | 'decksets' | 'draft' | 'boonSide' | 'boon' | 'amulet' | 'rings' | 'complete';

// --- HELPERS ---
/** Adds or removes one index, keeping at most `max` (the oldest drops out when full). */
const toggleIndex = (list: readonly number[], index: number, max: number): number[] =>
  list.includes(index) ? list.filter(item => item !== index) : [...list, index].slice(-max);

// --- HOOK ---
/** All opening state plus the one primary action for the current step. */
export function useRankedDailyFlow(day: string) {
  const [step, setStep] = useState<RankedDailyStep>('class');
  const [refreshes, setRefreshes] = useState<number[]>(() => Array<number>(RANKED_DAILY_DECKSET_SLOTS).fill(0));
  const [chosenSlots, setChosenSlots] = useState<number[]>([]);
  const [decksets, setDecksets] = useState<FeaturedDecksetId[]>([]);
  const [picks, setPicks] = useState<number[]>([]);
  const [boonKind, setBoonKind] = useState<RankedDailyBoonKind>('blessing');
  const [boonPick, setBoonPick] = useState<number | null>(null);
  const [amulet, setAmulet] = useState<number[]>([]);
  const [rings, setRings] = useState<number[]>([]);
  const [selected, setSelected] = useState<number | null>(null);

  const offer = step === 'draft' ? rankedDailyOffers(day, decksets, picks.length) : undefined;
  const drafted = picks.map((pick, round) => rankedDailyChoices(rankedDailyOffers(day, decksets, round))[pick]!);
  const gear = rankedDailyGearOffer(day);
  const boonOffers = rankedDailyBoonOffers(day, boonKind);

  /** Spends one of a slot's refreshes; a kept slot is dropped since its deckset changed. */
  const refreshSlot = (slot: number) => {
    if ((refreshes[slot] ?? 0) >= RANKED_DAILY_DECKSET_REFRESHES) return;
    setRefreshes(refreshes.map((count, index) => index === slot ? count + 1 : count));
    setChosenSlots(chosenSlots.filter(item => item !== slot));
  };

  /** Adds the chosen card; after the 5th pick the boon step opens, after the 10th the deck is done. */
  const pickCard = (index: number | null) => {
    if (index === null) return;
    const next = [...picks, index];
    setPicks(next);
    setSelected(null);
    if (next.length === RANKED_DAILY_DRAFT_ROUNDS) setStep('complete');
    else if (next.length === RANKED_DAILY_BOON_AFTER_PICK) setStep('boonSide');
  };

  /** Picks the boon side and shows its three offers. */
  const chooseSide = (kind: RankedDailyBoonKind) => { setBoonKind(kind); setBoonPick(null); setStep('boon'); };

  /** True when the current step's primary button can be pressed. */
  const canAdvance = step === 'class' || step === 'complete' || (step === 'decksets' && chosenSlots.length > 0)
    || (step === 'draft' && selected !== null) || (step === 'boon' && boonPick !== null)
    || (step === 'amulet' && amulet.length === 1) || (step === 'rings' && rings.length === RANKED_DAILY_RINGS_KEPT);

  /** Moves past the current step (Begin is handled by the view). */
  const advance = () => {
    if (step === 'class') setStep('decksets');
    else if (step === 'decksets') {
      const kept = rankedDailyChosenDecksets(day, { refreshes, chosen: chosenSlots });
      if (kept) { setDecksets(kept); setStep('draft'); }
    } else if (step === 'draft') pickCard(selected);
    else if (step === 'boon') setStep('amulet');
    else if (step === 'amulet') setStep('rings');
    else if (step === 'rings') setStep('draft');
  };

  /** The start request for the server, once every step is done. */
  const startRequest = (starter: StarterName, bringCards: string[]): RankedDailyStart => ({
    starter, decksets: { refreshes, chosen: chosenSlots }, picks, boon: { kind: boonKind, pick: boonPick ?? 0 },
    amulet: amulet[0] ?? 0, rings, bringCards,
  });

  return {
    step, refreshes, chosenSlots, decksets, picks, drafted, offer, selected, setSelected, gear, boonOffers, boonPick, amulet, rings, canAdvance,
    toggleSlot: (slot: number) => setChosenSlots(toggleIndex(chosenSlots, slot, RANKED_DAILY_DECKSET_SLOTS)),
    refreshSlot, pickCard, chooseSide, setBoonPick, advance, startRequest,
    toggleAmulet: (index: number) => setAmulet(toggleIndex(amulet, index, 1)),
    toggleRing: (index: number) => setRings(toggleIndex(rings, index, RANKED_DAILY_RINGS_KEPT)),
  };
}
