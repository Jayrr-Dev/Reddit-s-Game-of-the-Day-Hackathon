import type { CardDef, CombatState } from '../../shared/game/types';

export const CATACLYSM_CARD = 'cataclysm';

// A lead strike, faster arrivals, then a brief break before the next volley.
const SHOWER_GAPS_MS = [255, 164, 132, 116, 228, 150, 126, 104] as const;
export const meteorGapAfter = (index: number) => SHOWER_GAPS_MS[index % SHOWER_GAPS_MS.length]!;
export const meteorDelayOf = (index: number) =>
  Array.from({ length: index }, (_, prior) => meteorGapAfter(prior)).reduce((sum, gap) => sum + gap, 0);

/** The original Cataclysm pattern: stagger pure area-Burn meteors, not damage spells. */
export const isBurnMeteorShower = (card: Pick<CardDef, 'type' | 'element' | 'effects'>) =>
  card.type === 'magic' && card.element === 'fire' &&
  !card.effects.some(effect => effect.kind === 'damage') &&
  card.effects.some(effect => effect.kind === 'burn' && effect.target === 'all');

/** Split the first all-Burn beat for rendering only. The last beat is exactly the engine result. */
export function meteorImpactBeats(
  before: CombatState,
  after: CombatState,
  order: readonly number[],
): CombatState[] {
  if (order.length < 2) return [after];
  const final = new Map(after.heroes.map(unit => [unit.uid, unit]));
  const original = new Set(before.heroes.map(unit => unit.uid));
  const ranks = new Map(order.map((uid, index) => [uid, index]));
  return order.map((_, index) => index === order.length - 1 ? after : {
    ...after,
    heroes: [
      ...before.heroes.flatMap(unit => {
        if ((ranks.get(unit.uid) ?? -1) > index) return [unit];
        const resolved = final.get(unit.uid);
        return resolved ? [resolved] : [];
      }),
      ...after.heroes.filter(unit => !original.has(unit.uid)),
    ],
  });
}
