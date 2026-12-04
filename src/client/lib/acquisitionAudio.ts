import { playSound } from './gameAudio';

/** The same recording and gain used when revealing a Pandora's Box prize. */
export function playAcquisitionSound(rarity?: string) {
  return playSound('pandoraReward', 1, rarity === 'Legendary' ? .88 : .72);
}

/** A new card slides onto the deck: the card-stack shuffle, not the Pandora fanfare. */
export function playCardStash() {
  return playSound('reward', 1, .8);
}
