const CLICK_VARIATION = .16;
const CLOSE_RATE = .82;

/** Vary loudness under the original ceiling; closing changes pitch, not gain. */
export function uiClickMix(baseGain: number, closes: boolean, roll = Math.random()) {
  return { rate: closes ? CLOSE_RATE : 1, gain: baseGain * (1 - CLICK_VARIATION + roll * CLICK_VARIATION) };
}
