// ===================================================================
// REDIS KEYS
// The only place Redis key names are built. Every module that touches
// Redis asks this file for its key, so renaming a key or changing its
// layout is a one-line change and keys can never drift apart.
// ===================================================================

import type { LeaderboardBoard } from '../../shared/types/api';

export const redisKeys = {
  nextStoryStashBoon: (userId: string) => `profile:next-story-stash-boon:v1:${userId}`,
  nextStoryStashBoonReceipts: (userId: string) => `profile:next-story-stash-boon-receipts:v1:${userId}`,
  appleFinds: (userId: string) => `profile:apple-drops:v1:${userId}`,
  premiumShopRefresh: (userId: string) => `profile:premium-shop:v1:${userId}`,
  shopBossClears: (userId: string) => `profile:shop-boss-runs:v1:${userId}`,
  adminShopGold: (userId: string) => `profile:admin-shop-gold:v1:${userId}`,
  adminShopVisit: (userId: string, visit: string) => `profile:test-shop:v1:${userId}:${visit}`,
  pandoraDailyClaim: (userId: string) => `profile:pandora-daily:v1:${userId}`,
  azraelRemembrance: (userId: string) => 'profile:azrael-remembrance:v1:' + userId,
  ringPurchases: (userId: string) => `profile:ring-purchases:v1:${userId}`,
  levelCurveStartWins: (userId: string) => 'progress:v2:xp-start-wins:' + userId,
  endlessBaseline: (userId: string, runId: string) => `endless:v1:baseline:${userId}:${runId}`,
  endlessEarnings: (userId: string) => `endless:v1:earnings:${userId}`,
  victories: (userId: string) => `progress:v1:${userId}:wins`,
  runBaseline: (userId: string, day: string, id: string) => `progress:v1:${userId}:${day}:${id}`,
  /** Sorted set: username -> best score for one day (Story points or Daily Run waves). */
  dailyLeaderboard: (dailyKey: string, board: LeaderboardBoard = 'story') =>
    board === 'story' ? `leaderboard:${dailyKey}` : `leaderboard:daily-run:${dailyKey}`,
  /** Hash: one player's streak record (current, best, lastPlayedKey). */
  playerStreak: (userId: string) => `streak:${userId}`,
  /** String: "started" or "finished" for a player's one ranked run of a day. */
  rankedRun: (dailyKey: string, userId: string) =>
    `ranked-run:${dailyKey}:${userId}`,
  /** String: id of the run that holds a player's ranked Daily attempt (replays are practice). */
  rankedDailyRunId: (dailyKey: string, userId: string) =>
    `ranked-daily-run:${dailyKey}:${userId}`,
  /** String: a player's Snoovatar URL ('' = none), cached for a day. */
  snoovatar: (username: string) => `snoovatar:v1:${username}`,
  /** String: id of the app's pinned "post your run here" comment on one post. */
  scoreThread: (postId: string) => `score-thread:v1:${postId}`,
  /** Counter: score comments a player posted for one board on one day (rate limit). */
  scoreShares: (dailyKey: string, board: LeaderboardBoard, userId: string) => `score-shares:v1:${dailyKey}:${board}:${userId}`,
  /** String: the post id created for one day, so the daily post is made once. */
  dailyPostId: (dailyKey: string) => `daily-post:${dailyKey}`,
  /** String (JSON): one player's profile build (starter decks and character). */
  playerBuild: (userId: string) => `profile:build:v1:${userId}`,
  /** String (JSON): one player's item bag, item id -> count. Server-owned. */
  playerItems: (userId: string) => `profile:items:v1:${userId}`,
  /** String (JSON): what a player has unlocked in runs (kills, cards, maps). Server-owned. */
  playerLifetimeStats: (userId: string) => `profile:lifetime-story:v1:${userId}`,
  playerLifetimeRunReceipts: (userId: string) => `profile:lifetime-story-receipts:v1:${userId}`,
  playerUnlocks: (userId: string) => `profile:unlocks:v1:${userId}`,
  /** Boolean string: public Story Mode access. Admin access is independent. */
  conquestEnabled: () => 'features:v3:conquest-enabled',
  /** Boolean string: show "Endless Run" (true) or "Daily Run" (false) to players. */
  endlessRun: () => 'features:v1:endless-run-enabled',
  /** String (JSON): admin unit stat overrides, hero id -> changed stats. */
  unitOverrides: () => 'balance:v1:unit-overrides',
} as const;
