import type { EventRarity } from '../../../../shared/game/eventRarity.ts';

export const DEV_EVENT_RARITY_ORDER = ['Legendary', 'Epic', 'Rare', 'Uncommon', 'Common'] as const satisfies readonly EventRarity[];

/** Keep the curated order for ties and never mutate the underlying catalog. */
export function orderDevEventsByRarity<T extends { rarity: EventRarity }>(events: readonly T[]): T[] {
  return events.toSorted((left, right) =>
    DEV_EVENT_RARITY_ORDER.indexOf(left.rarity) - DEV_EVENT_RARITY_ORDER.indexOf(right.rarity));
}
