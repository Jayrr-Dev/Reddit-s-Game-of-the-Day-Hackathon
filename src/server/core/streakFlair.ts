// ===================================================================
// STREAK FLAIR (REDDIT)
// Mirrors a player's daily streak into their subreddit user flair, so
// the streak shows next to their name in every comment on the sub.
// Flair is a bonus: if the app is not a mod with flair rights, this
// logs and moves on instead of failing the run.
// ===================================================================

import { context, reddit } from '@devvit/web/server';
import type { StreakSummary } from '../../shared/types/api';
import {
  STREAK_FLAIR_BACKGROUND,
  mayReplaceFlair,
  streakFlairText,
} from '../../shared/utils/streakFlair';

// --- FUNCTIONS ---

/** Reads the player's flair text on this subreddit, if any. */
const readFlairText = async (
  username: string,
  subredditName: string
): Promise<string | undefined> => {
  const user = await reddit.getUserByUsername(username);
  const flair = await user?.getUserFlairBySubreddit(subredditName);
  return flair?.flairText;
};

/** Sets the streak flair unless the player already wears a flair of their own. */
export const syncStreakFlair = async (
  username: string,
  streak: StreakSummary
): Promise<void> => {
  const { subredditName } = context;
  if (!subredditName || streak.current < 1) return;
  try {
    const text = streakFlairText(streak);
    const currentText = await readFlairText(username, subredditName);
    if (currentText === text || !mayReplaceFlair(currentText)) return;
    await reddit.setUserFlair({
      subredditName,
      username,
      text,
      textColor: 'light',
      backgroundColor: STREAK_FLAIR_BACKGROUND,
    });
  } catch (error) {
    console.warn('streak flair skipped', error);
  }
};
