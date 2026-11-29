// ===================================================================
// USE MOVE FAIL POPS
// Shows a brief label at the health shield of a hero whose forced move failed.
// ===================================================================

import { useCallback, useRef, useState } from 'react';
import type { Point } from './useCardDrag';
import { bodyPointOf, healthPointOf } from './useHitPops';

// --- TYPES ---
export type FailPop = { id: number; point: Point };

// --- CONSTANTS ---
/** How long a label stays (matches --animate-fail-pop). */
const FAIL_POP_MS = 900;

// --- HOOK ---
/** The labels on screen, and `show(uid)` to add one over a hero. */
export const useMoveFailPops = () => {
  const [pops, setPops] = useState<FailPop[]>([]);
  const nextIdRef = useRef(0);

  /** Shows a label at the hero's health shield; it removes itself. */
  const show = useCallback((uid: number) => {
    const point = healthPointOf(uid) ?? bodyPointOf(uid);
    if (!point) return;
    const id = nextIdRef.current++;
    setPops((current) => [...current, { id, point }]);
    window.setTimeout(
      () => setPops((current) => current.filter((pop) => pop.id !== id)),
      FAIL_POP_MS
    );
  }, []);

  return { pops, show } as const;
};
