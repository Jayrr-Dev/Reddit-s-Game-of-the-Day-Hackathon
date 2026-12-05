// ===================================================================
// SCORE COMMENT RULES
// Builds the comment a player posts when they choose "Comment my score".
// The server fills every number from its own verified records; the
// client only supplies the optional message.
// ===================================================================

import { GAME_TITLE } from '../constants/game.ts';
import type { LeaderboardBoard } from '../types/api.ts';
import { formatDailyKey } from './dailyKey.ts';

// --- TYPES ---
/** The verified facts a score comment reports. */
export type ScoreCommentSummary = {
  board: LeaderboardBoard;
  dailyKey: string;
  /** Best waves (Daily Run) or points (Story Mode) today. */
  best: number;
  rank: number | null;
  streak: number;
};

// --- CONSTANTS ---
/** Longest optional message a player can add, so comments stay short. */
export const MAX_SHARE_MESSAGE_LENGTH = 280;
const BOARD_NAMES: Readonly<Record<LeaderboardBoard, string>> = {
  dailyRun: 'Daily Run',
  story: 'Story Mode',
};
const SCORE_UNITS: Readonly<Record<LeaderboardBoard, string>> = {
  dailyRun: 'waves cleared',
  story: 'points',
};

// --- FUNCTIONS ---

/** Trims the player's message and caps its length; anything not text becomes ''. */
export const cleanShareMessage = (message: unknown): string =>
  typeof message === 'string'
    ? message.trim().slice(0, MAX_SHARE_MESSAGE_LENGTH)
    : '';

/** Builds the Markdown comment: a bold title line, the score line, then the message. */
export const buildScoreComment = (
  summary: ScoreCommentSummary,
  message: string
): string => {
  const title = `**${GAME_TITLE} · ${BOARD_NAMES[summary.board]} · ${formatDailyKey(summary.dailyKey)}**`;
  const facts = [
    `${summary.best.toLocaleString('en')} ${SCORE_UNITS[summary.board]}`,
    summary.rank ? `Rank #${summary.rank} today` : null,
    summary.streak > 0 ? `🔥 ${summary.streak}-day streak` : null,
  ].filter((fact) => fact !== null);
  return [title, facts.join(' · '), message].filter(Boolean).join('\n\n');
};
