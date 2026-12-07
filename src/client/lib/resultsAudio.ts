// ===================================================================
// RESULTS AUDIO
// The three ElevenLabs cues of the run results screen (bead tick, coin
// landing, gong finale), with their mix levels in one table.
// ===================================================================

import { playSound, type Sound } from './gameAudio';

// --- CUE TABLE ---
/** Which approved clip each moment plays, and how loud. */
const RESULTS_CUES = {
  tick: { sound: 'resultsTick', gain: .2 },
  land: { sound: 'resultsLand', gain: .6 },
  finale: { sound: 'resultsFinale', gain: .7 },
} as const satisfies Record<string, { sound: Sound; gain: number }>;

// --- PLAYERS ---
/** One counting tick; pitch climbs with progress so the count feels like it builds. */
export const playResultsTick = (progress: number) =>
  playSound(RESULTS_CUES.tick.sound, .9 + progress * .45, RESULTS_CUES.tick.gain);

/** A stat reaching its final number. */
export const playResultsLand = () => playSound(RESULTS_CUES.land.sound, 1, RESULTS_CUES.land.gain);

/** The final score landing. */
export const playResultsFinale = () => playSound(RESULTS_CUES.finale.sound, 1, RESULTS_CUES.finale.gain);
