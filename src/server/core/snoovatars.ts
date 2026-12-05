// ===================================================================
// SNOOVATARS
// Adds each leaderboard player's Snoovatar to their row. Reddit lookups
// are cached in Redis for a day, so opening the board costs one Redis
// read per row instead of one Reddit API call per row.
// ===================================================================

import { reddit, redis } from '@devvit/web/server';
import type { LeaderboardEntry } from '../../shared/types/api';
import { redisKeys } from './redisKeys';

// --- CONSTANTS ---
const SNOOVATAR_CACHE_SECONDS = 24 * 60 * 60;

// --- FUNCTIONS ---

/** Fetches a Snoovatar URL from Reddit and caches it ('' when the player has none). */
const fetchAndCache = async (username: string): Promise<string> => {
  const url =
    (await reddit.getSnoovatarUrl(username).catch(() => undefined)) ?? '';
  await redis.set(redisKeys.snoovatar(username), url, {
    expiration: new Date(Date.now() + SNOOVATAR_CACHE_SECONDS * 1000),
  });
  return url;
};

/** Returns a player's Snoovatar URL, or undefined when they have none. */
export const getSnoovatarUrl = async (
  username: string
): Promise<string | undefined> => {
  const cached = await redis.get(redisKeys.snoovatar(username));
  const url = cached ?? (await fetchAndCache(username));
  return url || undefined;
};

/** Returns the entries with `avatarUrl` filled in where a Snoovatar exists. */
export const withSnoovatars = (
  entries: LeaderboardEntry[]
): Promise<LeaderboardEntry[]> =>
  Promise.all(
    entries.map(async (entry) => {
      const avatarUrl = await getSnoovatarUrl(entry.username);
      return avatarUrl ? { ...entry, avatarUrl } : entry;
    })
  );
