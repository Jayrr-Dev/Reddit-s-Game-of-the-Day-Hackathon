// ===================================================================
// SEE-THROUGH
// Which units fade while the player aims at a hero standing behind them.
// ===================================================================

import { rowDepth } from '../../shared/game/battlefield.ts';
import type { HeroUnit } from '../../shared/game/types.ts';
import type { AimState } from '../hooks/useCombatControls.ts';

/** A unit's drawn box on screen (a DOMRect fits). */
export type ScreenBox = { left: number; right: number; top: number; bottom: number };

const overlaps = (a: ScreenBox, b: ScreenBox): boolean =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

/**
 * SEE-THROUGH: while a held card is aimed at a hero (by its body or its
 * plate), every unit standing nearer the villain whose drawing covers it
 * fades and lets taps through, so a big front unit never hides the target
 * behind it.
 */
export function seeThroughUids(
  heroes: readonly HeroUnit[],
  hoveredUid: number | null,
  aimOf: (uid: number) => AimState,
  boxOf: (uid: number) => ScreenBox | null,
): ReadonlySet<number> {
  const target = heroes.find(unit => unit.uid === hoveredUid);
  if (!target) return new Set();
  const aim = aimOf(target.uid);
  if (aim !== 'legal' && aim !== 'locked') return new Set();
  const targetBox = boxOf(target.uid);
  if (!targetBox) return new Set();
  return new Set(heroes.filter(unit => {
    if (rowDepth(unit.row) >= rowDepth(target.row)) return false;
    const box = boxOf(unit.uid);
    return !!box && overlaps(box, targetBox);
  }).map(unit => unit.uid));
}
