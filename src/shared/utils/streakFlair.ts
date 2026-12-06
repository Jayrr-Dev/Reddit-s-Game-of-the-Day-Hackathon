// ===================================================================
// STREAK FLAIR RULES
// Pure rules for the subreddit flair that shows a player's daily streak.
// The game never overwrites a flair the player (or a mod) chose: it only
// sets flair when there is none, or when the current one is its own.
// ===================================================================

import type { StreakSummary } from '../types/api.ts';

// --- CONSTANTS ---
/** Every flair the game writes ends with this, so it can recognise its own. */
const STREAK_FLAIR_SUFFIX = '-day villain streak';
/** Ember brown from the leaderboard frame, readable with light text. */
export const STREAK_FLAIR_BACKGROUND = '#8a5a1f';

// --- FUNCTIONS ---

/** Builds the flair text for a streak, e.g. "🔥 7-day villain streak". */
export const streakFlairText = (streak: StreakSummary): string =>
  `🔥 ${streak.current}${STREAK_FLAIR_SUFFIX}`;

/** True when the player's current flair is empty or one the game set. */
export const mayReplaceFlair = (currentText: string | undefined): boolean =>
  !currentText || currentText.endsWith(STREAK_FLAIR_SUFFIX);
