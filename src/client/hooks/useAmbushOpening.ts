// ===================================================================
// USE AMBUSH OPENING
// An ambush fight opens on the heroes' turn: the "Ambush!" banner plays,
// then the heroes strike before you can act (see ambushStrike in the
// engine). This hook ends your untouched opening turn once the banner
// has had its moment and the view is idle.
// ===================================================================

import { useEffect, useRef } from 'react';
import type { CombatState } from '../../shared/game/types';

// --- CONSTANTS ---
/** How long the Ambush banner holds before the heroes strike (ms). */
export const AMBUSH_BANNER_MS = 1400;

// --- HOOK ---
/** Ends the opening turn of an ambush after the banner, once nothing else is playing. */
export const useAmbushOpening = (combat: CombatState, isBusy: boolean, endTurn: () => void) => {
  // The latest endTurn, so a new callback each render never resets the wait.
  const endTurnRef = useRef(endTurn);
  useEffect(() => {
    endTurnRef.current = endTurn;
  }, [endTurn]);
  const isWaiting = !!combat.ambushStrike && !isBusy;

  // AMBUSHED AND IDLE -> THE HEROES STRIKE AFTER THE BANNER (timing: an effect)
  useEffect(() => {
    if (!isWaiting) return;
    const timer = window.setTimeout(() => endTurnRef.current(), AMBUSH_BANNER_MS);
    return () => window.clearTimeout(timer);
  }, [isWaiting]);
};
