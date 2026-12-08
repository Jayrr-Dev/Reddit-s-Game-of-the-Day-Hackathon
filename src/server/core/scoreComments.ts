// ===================================================================
// SCORE COMMENTS (REDDIT)
// "Comment my score" follows Reddit's game score rules: the app pins one
// prompt comment per game post, a score-only comment is posted by the
// player (runAs USER) as a reply to that prompt, and a comment with the
// player's own message may go top level. It only runs when the player
// taps the button, and nothing in the game depends on it.
// ===================================================================

import { reddit, redis } from '@devvit/web/server';
import { DAILY_DATA_TTL_DAYS, GAME_TITLE } from '../../shared/constants/game';
import {
  buildScoreComment,
  type ScoreCommentSummary,
} from '../../shared/utils/scoreComment';
import { redisKeys } from './redisKeys';
import { applyEndlessRunName } from './modeName';

// --- TYPES ---
/** Reddit ids: t3_ is a post, t1_ is a comment. */
type PostId = `t3_${string}`;
type CommentId = `t1_${string}`;

// --- CONSTANTS ---
/** Score comments one player may post per board per day, so a thread can't be flooded. */
export const MAX_SHARES_PER_DAY = 3;
const SECONDS_PER_DAY = 24 * 60 * 60;

// --- HELPERS ---
/** True when a stored id is a comment id. */
const isCommentId = (id: string | null | undefined): id is CommentId =>
  !!id?.startsWith('t1_');

// --- FUNCTIONS ---

/** The pinned prompt's text; `podium` adds yesterday's winners when the daily post makes it. */
export const scorePromptText = (podium = ''): string =>
  [
    podium,
    `**Share your ${GAME_TITLE} run here.** Tap **Comment my score** on the results screen to reply with your verified result.`,
  ]
    .filter(Boolean)
    .join('\n\n');

/** Posts and pins the prompt comment as the app, and remembers its id for the post. */
export const pinScorePrompt = async (
  postId: PostId,
  podium = ''
): Promise<CommentId> => {
  const comment = await reddit.submitComment({
    id: postId,
    text: scorePromptText(podium),
  });
  await comment.distinguish(true);
  await redis.set(redisKeys.scoreThread(postId), comment.id);
  return comment.id;
};

/** Returns the post's pinned prompt comment, creating it the first time a player shares. */
const ensureScorePrompt = async (postId: PostId): Promise<CommentId> => {
  const stored = await redis.get(redisKeys.scoreThread(postId));
  return isCommentId(stored) ? stored : pinScorePrompt(postId);
};

/** Counts one share; returns false once the player has used today's shares for this board. */
export const claimShareSlot = async (
  summary: ScoreCommentSummary,
  userId: string
): Promise<boolean> => {
  const key = redisKeys.scoreShares(summary.dailyKey, summary.board, userId);
  const used = await redis.incrBy(key, 1);
  await redis.expire(key, DAILY_DATA_TTL_DAYS * SECONDS_PER_DAY);
  return used <= MAX_SHARES_PER_DAY;
};

/**
 * Posts the player's comment from their own account. Score-only comments
 * reply to the pinned prompt; comments with a message go top level.
 * Returns the comment's permalink.
 */
export const postScoreComment = async (
  postId: PostId,
  summary: ScoreCommentSummary,
  message: string
): Promise<string> => {
  const parentId = message ? postId : await ensureScorePrompt(postId);
  await applyEndlessRunName();
  const comment = await reddit.submitComment({
    id: parentId,
    text: buildScoreComment(summary, message),
    runAs: 'USER',
  });
  return comment.permalink;
};
