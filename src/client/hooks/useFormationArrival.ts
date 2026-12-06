import { useEffect, useMemo, useState } from 'react';
import { isObstacle, rowDepth } from '../../shared/game/battlefield';
import type { HeroUnit } from '../../shared/game/types';
import { isBoss } from '../content/heroLooks';
import { prefersReducedMotion } from '../lib/motion';

export const FORMATION_STEP_MS = 55;
/** Matches .formation-unit-arrival in wavePresentation.css. */
export const FORMATION_SETTLE_MS = 560;

// Sequence one initiative-ready formation by depth and lane. A wave is
// already authoritative in the reducer; this clock never changes combat state.
export function planFormationArrival(heroes: readonly HeroUnit[]) {
  const ordered = heroes.filter(hero => hero.hp > 0 && !hero.taxiarchStar && !isBoss(hero) && !isObstacle(hero))
    .sort((a, b) => rowDepth(b.row) - rowDepth(a.row) || a.col - b.col || a.uid - b.uid);
  return new Map(ordered.map((hero, i) => [hero.uid, Math.min(6, i) * FORMATION_STEP_MS]));
}

export function useFormationArrival(key: string | undefined, heroes: readonly HeroUnit[]) {
  const [formation, setFormation] = useState(() => ({ key, heroes }));
  if (formation.key !== key) setFormation({ key, heroes });
  const current = formation.key === key ? formation.heroes : heroes;
  const [settledKey, setSettledKey] = useState<string>();
  const delays = useMemo(() => key === undefined ? new Map<number, number>() : planFormationArrival(current), [key, current]);
  const duration = delays.size ? Math.max(...delays.values()) + FORMATION_SETTLE_MS : 0;
  const pending = key !== undefined && key !== settledKey && duration > 0 && !prefersReducedMotion();
  useEffect(() => {
    if (!pending) return;
    const timer = window.setTimeout(() => setSettledKey(key), duration);
    return () => window.clearTimeout(timer);
  }, [key, pending, duration]);
  return { delays, pending, hasBoss: current.some(hero => hero.hp > 0 && isBoss(hero)) };
}
