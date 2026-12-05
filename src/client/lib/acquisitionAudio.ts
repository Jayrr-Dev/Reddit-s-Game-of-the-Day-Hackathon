import { playSound } from './gameAudio';

/** Legendary finds anywhere (card, equipment, jewelry, relic) get their own fanfare. */
export const isLegendary = (rarity?: string) => rarity?.toLowerCase() === 'legendary';

/** Sam's epic magical item sting, for any Legendary gain. */
export function playLegendaryFind() {
  return playSound('legendaryFind', 1, .9);
}

/** The Pandora prize sound for ordinary finds; Legendary finds play their own fanfare. */
export function playAcquisitionSound(rarity?: string) {
  if (isLegendary(rarity)) return playLegendaryFind();
  return playSound('pandoraReward', 1, .72);
}

/**
 * CARD OBTAINED: a new card slides onto the deck. The card-stack shuffle carries it,
 * with a bright magical chime on top so a gained card is unmistakable.
 */
export function playCardStash() {
  playSound('buffMinor', 1.15, .55);
  return playSound('reward', 1, 1);
}
