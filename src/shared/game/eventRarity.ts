export const EVENT_RARITY_ODDS = [
  ['Common', 35], ['Uncommon', 23], ['Rare', 18], ['Epic', 14], ['Legendary', 10],
] as const;
export type EventRarity = typeof EVENT_RARITY_ODDS[number][0];
export type RarityOdds = readonly (readonly [EventRarity, number])[];

// --- RISING RARITY ODDS ---
/** Curio draws in a row that missed each boosted rarity. */
export type RarityMisses = { rare: number; epic: number; legendary: number };
export const NO_RARITY_MISSES: RarityMisses = { rare: 0, epic: 0, legendary: 0 };
/** Percent added to a rarity for each Curio draw that missed it. */
export const RARITY_STEP_PERCENT = { Rare: 2, Epic: 1, Legendary: 0.5 } as const;

/**
 * Raise Rare, Epic and Legendary by their misses. Common and Uncommon split what is left
 * in their original ratio, so the table keeps its original total. If the boosted tiers
 * alone pass that total they are scaled down together, leaving Common and Uncommon at 0.
 * The base table defaults to Curio events; Pandora's jewelry passes its own.
 */
export function risingRarityOdds(misses: RarityMisses, base: RarityOdds = EVENT_RARITY_ODDS): RarityOdds {
  const baseWeight = (tier: EventRarity) => base.find(([name]) => name === tier)?.[1] ?? 0;
  const total = base.reduce((sum, [, weight]) => sum + weight, 0);
  const boosted = {
    Rare: baseWeight('Rare') + RARITY_STEP_PERCENT.Rare * misses.rare,
    Epic: baseWeight('Epic') + RARITY_STEP_PERCENT.Epic * misses.epic,
    Legendary: baseWeight('Legendary') + RARITY_STEP_PERCENT.Legendary * misses.legendary,
  };
  const boostedTotal = boosted.Rare + boosted.Epic + boosted.Legendary;
  const shrink = Math.min(1, total / boostedTotal);
  const left = Math.max(0, total - boostedTotal);
  const commonShare = baseWeight('Common') / (baseWeight('Common') + baseWeight('Uncommon'));
  return base.map(([tier, weight]) => [tier,
    tier === 'Common' ? left * commonShare : tier === 'Uncommon' ? left * (1 - commonShare)
      : tier === 'Rare' || tier === 'Epic' || tier === 'Legendary' ? boosted[tier] * shrink : weight] as const);
}

/** The drawn rarity resets to its base; every other boosted rarity gains a miss. */
export const nextRarityMisses = (misses: RarityMisses, drawn: EventRarity | undefined): RarityMisses => ({
  rare: drawn === 'Rare' ? 0 : misses.rare + 1,
  epic: drawn === 'Epic' ? 0 : misses.epic + 1,
  legendary: drawn === 'Legendary' ? 0 : misses.legendary + 1,
});

type Rated = { rarity: EventRarity };
type ScopedEvent = Rated & { type: string };

export type EventRarityRoll<T extends Rated> = { tier: EventRarity; event?: T };

/** Region and Global are the weighted categories in the event catalog. */
export function rollEventRarity<T extends ScopedEvent>(pool: readonly T[], tierRoll: number, eventRoll: number): EventRarityRoll<T> {
  return rollRatedEvent(pool.filter(event => event.type === 'Region' || event.type === 'Global'), tierRoll, eventRoll);
}
export function rollRatedEvent<T extends Rated>(pool: readonly T[], tierRoll: number, eventRoll: number,
  isUnseen?: (event: T) => boolean, odds: RarityOdds = EVENT_RARITY_ODDS): EventRarityRoll<T> {
  let remainder = tierRoll * 100;
  for (const [index, [tier, weight]] of odds.entries()) {
    remainder -= weight;
    if (remainder >= 0 && index < odds.length - 1) continue;
    // FALLBACK ORDER: the rolled tier, then rarer-to-commoner below it, then upward,
    // so an exhausted tier never turns a draw into "nothing" while any event is left.
    const ranks = [...Array.from({ length: index + 1 }, (_, step) => index - step),
      ...Array.from({ length: odds.length - index - 1 }, (_, step) => index + 1 + step)];
    for (const rank of ranks) {
      const options = pool.filter(event => event.rarity === odds[rank]![0]);
      const unseen = isUnseen ? options.filter(isUnseen) : [];
      const candidates = unseen.length ? unseen : options;
      const event = candidates[Math.floor(eventRoll * candidates.length)];
      if (event) return { tier, event };
    }
    return { tier };
  }
  return { tier: 'Common' };
}
