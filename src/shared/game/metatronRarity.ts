/**
 * METATRON RARITY BY PLAYER LEVEL
 * Metatron's shop leans toward rarer stock as the player levels up. The odds
 * slide in a straight line from the level 1 table (the shop as it always was)
 * to the top table, reached at FULL_RARITY_LEVEL and held after it.
 * Only Metatron's normal hourly stock uses this; premium refreshes keep their
 * own fixed odds, and Sin shops never call it.
 */

// --- CONFIG ---
/** Percent chances for each rarity roll in Metatron's stock (rolls are 0-99). */
export type MetatronRarityOdds = {
  /** Slot four: chance the item is a Rare ring instead of Common/Uncommon. */
  fourthRare: number;
  /** Slot five ring: chance of Legendary, Epic and Rare; the rest is Common/Uncommon. */
  fifthLegendary: number;
  fifthEpic: number;
  fifthRare: number;
  /** Slot five amulet: chance of Legendary and Epic; the rest is Rare. */
  amuletLegendary: number;
  amuletEpic: number;
};

/** Level 1 odds: exactly the shop before levels mattered. */
const LEVEL_ONE_ODDS: MetatronRarityOdds = {
  fourthRare: 40, fifthLegendary: 18, fifthEpic: 15, fifthRare: 32, amuletLegendary: 10, amuletEpic: 30,
};
/** Odds at FULL_RARITY_LEVEL and above. */
const TOP_ODDS: MetatronRarityOdds = {
  fourthRare: 70, fifthLegendary: 30, fifthEpic: 25, fifthRare: 30, amuletLegendary: 20, amuletEpic: 40,
};
export const FULL_RARITY_LEVEL = 50;

// --- RULE ---
/** Metatron's rarity odds for a player level, rounded down to whole percents. */
export function metatronRarityOdds(level: number): MetatronRarityOdds {
  const progress = Math.min(1, Math.max(0, (Math.floor(level) - 1) / (FULL_RARITY_LEVEL - 1)));
  const lerp = (key: keyof MetatronRarityOdds) =>
    Math.floor(LEVEL_ONE_ODDS[key] + (TOP_ODDS[key] - LEVEL_ONE_ODDS[key]) * progress);
  return {
    fourthRare: lerp('fourthRare'), fifthLegendary: lerp('fifthLegendary'), fifthEpic: lerp('fifthEpic'),
    fifthRare: lerp('fifthRare'), amuletLegendary: lerp('amuletLegendary'), amuletEpic: lerp('amuletEpic'),
  };
}
