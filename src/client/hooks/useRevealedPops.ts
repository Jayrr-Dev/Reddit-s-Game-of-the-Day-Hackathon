// REVEALED POPS
// Holds back any pop that carries a reveal delay (a light pillar's hit waits
// for its laser to land), then lets it in once that time has passed.
import { useEffect, useRef, useState } from 'react';

type Delayable = { id: number; revealDelayMs?: number | undefined };

/** The pops ready to show: undelayed ones at once, delayed ones once their timer fires. */
export const useRevealedPops = <T extends Delayable>(pops: readonly T[]): T[] => {
  const [revealed, setRevealed] = useState<ReadonlySet<number>>(() => new Set());
  const scheduled = useRef(new Map<number, number>());

  // HELD POPS -> ONE TIMER EACH (started when the pop arrives)
  useEffect(() => {
    for (const pop of pops) {
      if (!pop.revealDelayMs || scheduled.current.has(pop.id)) continue;
      scheduled.current.set(pop.id, window.setTimeout(() => {
        scheduled.current.delete(pop.id);
        setRevealed(current => new Set(current).add(pop.id));
      }, pop.revealDelayMs));
    }
  }, [pops]);

  // UNMOUNT -> CLEAR TIMERS
  useEffect(() => {
    const timers = scheduled.current;
    return () => timers.forEach(timer => window.clearTimeout(timer));
  }, []);

  return pops.filter(pop => !pop.revealDelayMs || revealed.has(pop.id));
};
