import { playSound } from './gameAudio';

/** The same recording and gain used when revealing a Pandora's Box prize. */
export function playAcquisitionSound(rarity?: string) {
  return playSound('pandoraReward', 1, rarity === 'Legendary' ? .88 : .72);
}
