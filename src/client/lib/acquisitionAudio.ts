import { playSound } from './gameAudio';

/** Legendary finds anywhere (card, equipment, jewelry, relic) get their own fanfare. */
export const isLegendary = (rarity?: string) => rarity?.toLowerCase() === 'legendary';

/** Sam's epic magical item sting, for any Legendary gain. */
export function playLegendaryFind() {
  return playSound('legendaryFind', 1, .9);
}

/**
 * ITEM OBTAINED: gear, jewelry, relics and bag items sound like a purchase being
 * strapped on: a coin drop under the equip clasp. Legendary finds play their own fanfare.
 */
export function playItemObtained(rarity?: string) {
  if (isLegendary(rarity)) return playLegendaryFind();
  playSound('shopCoinDrop', 1, .45);
  return playSound('equip', 1, .95);
}

/** Any non-card gain plays the item sound; kept as the shared name callers already use. */
export const playAcquisitionSound = playItemObtained;

/**
 * CARD OBTAINED: a new card slides onto the deck. The card-stack shuffle carries it,
 * with a bright magical chime on top so a gained card is unmistakable.
 */
export function playCardStash() {
  playSound('buffMinor', 1.15, .55);
  return playSound('reward', 1, 1);
}

// --- RARITY REVEAL ---
/**
 * A Legendary or Epic coming into view (Daily draft offers, shelves): Legendary plays
 * the legendary fanfare, Epic a softer, pitched-down artifact reveal. Others stay silent.
 */
export function playRarityReveal(rarities: readonly (string | undefined)[]) {
  const lower = rarities.map(rarity => rarity?.toLowerCase());
  if (lower.includes('legendary')) return playLegendaryFind();
  if (lower.includes('epic')) return playSound('artifactReveal', 1.1, .6);
  return undefined;
}
