import { useSyncExternalStore } from 'react';
import type { HeroUnit } from '../../shared/game/types';
import { prefersReducedMotion } from './motion';

import { curseCounterFrames, type CurseCounterFrame } from '../../shared/game/cursePlayback';

const shown = new Map<number, CurseCounterFrame>();
const tokens = new Map<number, symbol>();
const listeners = new Set<() => void>();
const notify = () => listeners.forEach(listener => listener());
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};

/** Display the game's actual seeded rolls during the swarm, without applying them early. */
export function startCurseClimb(opening: readonly HeroUnit[], rolls: readonly HeroUnit[], firstMs: number, lastMs: number) {
  if (!rolls.length || prefersReducedMotion()) return;
  const frames = curseCounterFrames(opening, rolls);
  const token = Symbol();
  const uids = new Set(frames.map(unit => unit.uid));
  for (const uid of uids) tokens.set(uid, token);
  const interval = frames.length > 1 ? Math.max(0, lastMs - firstMs) / (frames.length - 1) : 0;
  frames.forEach((unit, index) => window.setTimeout(() => {
    if (tokens.get(unit.uid) !== token) return;
    shown.set(unit.uid, unit);
    notify();
  }, firstMs + index * interval));
  window.setTimeout(() => {
    for (const uid of uids) if (tokens.get(uid) === token) {
      tokens.delete(uid);
      shown.delete(uid);
    }
    notify();
  }, Math.max(firstMs, lastMs) + 360);
}

export const useCurseClimb = (uid: number): CurseCounterFrame | undefined =>
  useSyncExternalStore(subscribe, () => shown.get(uid));
