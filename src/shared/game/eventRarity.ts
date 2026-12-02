export const EVENT_RARITY_ODDS = [
  ['Common', 35], ['Uncommon', 23], ['Rare', 18], ['Epic', 14], ['Legendary', 10],
] as const;
export type EventRarity = typeof EVENT_RARITY_ODDS[number][0];

type Rated = { rarity: EventRarity };
type ScopedEvent = Rated & { type: string };

export type EventRarityRoll<T extends Rated> = { tier: EventRarity; event?: T };

/** Region and Global are the weighted categories in the event catalog. */
export function rollEventRarity<T extends ScopedEvent>(pool: readonly T[], tierRoll: number, eventRoll: number): EventRarityRoll<T> {
  return rollRatedEvent(pool.filter(event => event.type === 'Region' || event.type === 'Global'), tierRoll, eventRoll);
}
export function rollRatedEvent<T extends Rated>(pool: readonly T[], tierRoll: number, eventRoll: number,
  isUnseen?: (event: T) => boolean): EventRarityRoll<T> {
  let remainder = tierRoll * 100;
  for (const [index, [tier, weight]] of EVENT_RARITY_ODDS.entries()) {
    remainder -= weight;
    if (remainder >= 0 && index < EVENT_RARITY_ODDS.length - 1) continue;
    for (let rank = index; rank >= 0; rank--) {
      const options = pool.filter(event => event.rarity === EVENT_RARITY_ODDS[rank]![0]);
      const unseen = isUnseen ? options.filter(isUnseen) : [];
      const candidates = unseen.length ? unseen : options;
      const event = candidates[Math.floor(eventRoll * candidates.length)];
      if (event) return { tier, event };
    }
    return { tier };
  }
  return { tier: 'Common' };
}
