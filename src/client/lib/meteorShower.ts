import type { CombatState } from '../../shared/game/types';

// A lead strike, faster arrivals, then a brief break before the next volley.
const SHOWER_GAPS_MS = [255, 164, 132, 116, 228, 150, 126, 104] as const;
export const meteorGapAfter = (index: number) => SHOWER_GAPS_MS[index % SHOWER_GAPS_MS.length]!;
export const meteorDelayOf = (index: number) =>
  Array.from({ length: index }, (_, prior) => meteorGapAfter(prior)).reduce((sum, gap) => sum + gap, 0);

/** Split the first all-Burn beat for rendering only. The last beat is exactly the engine result. */
export function meteorImpactBeats(
  before: CombatState,
  after: CombatState,
  order: readonly number[],
): CombatState[] {
  if (order.length < 2) return [after];
  const old = new Map(before.heroes.map(unit => [unit.uid, unit]));
  const ranks = new Map(order.map((uid, index) => [uid, index]));
  return order.map((_, index) => index === order.length - 1 ? after : {
    ...after,
    heroes: after.heroes.map(unit =>
      (ranks.get(unit.uid) ?? -1) > index ? old.get(unit.uid) ?? unit : unit),
  });
}
