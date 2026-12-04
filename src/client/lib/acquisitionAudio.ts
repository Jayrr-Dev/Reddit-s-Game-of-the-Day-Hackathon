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

/** A new card slides onto the deck: the card-stack shuffle, not the Pandora fanfare. */
export function playCardStash() {
  return playSound('reward', 1, .8);
}
