// ===================================================================
// HEX CLIMB
// While Doom's swarm lands, the target's Hex chip counts up banshee by
// banshee instead of jumping to the total when the hit resolves. The
// engine still applies the Hex once at the end; this only overrides what
// the chip shows until then (EnemyStatuses reads it).
// ===================================================================

import { useSyncExternalStore } from 'react';

// --- STORE ---
/** The Hex each climbing unit shows right now, by uid. */
const shown = new Map<number, number>();
const listeners = new Set<() => void>();
const notify = () => listeners.forEach(listener => listener());
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};

/** How long the climb's last value holds after the final banshee, until the real hit has landed (ms). */
const CLIMB_HOLD_MS = 400;

// --- ACTIONS ---
/**
 * Counts a unit's shown Hex from `from` to `to`, one step per banshee:
 * `arrivalsMs` are when each banshee touches it (from now). The steps are
 * even shares of the total, so the last banshee shows the real result.
 */
export function startHexClimb(uid: number, from: number, to: number, arrivalsMs: readonly number[]) {
  if (to <= from || arrivalsMs.length === 0) return;
  shown.set(uid, from);
  notify();
  arrivalsMs.forEach((at, i) => window.setTimeout(() => {
    shown.set(uid, from + Math.round(((to - from) * (i + 1)) / arrivalsMs.length));
    notify();
  }, at));
  window.setTimeout(() => {
    shown.delete(uid);
    notify();
  }, Math.max(...arrivalsMs) + CLIMB_HOLD_MS);
}

// --- HOOK ---
/** The Hex to show for this unit while it climbs, or undefined to show its real Hex. */
export const useHexClimb = (uid: number): number | undefined =>
  useSyncExternalStore(subscribe, () => shown.get(uid));
