// ===================================================================
// SCORE COMMENT RULES
// Builds the comment a player posts when they choose "Comment my score".
// The server fills every number from its own verified records; the
// client only supplies the optional message.
// ===================================================================

import { dailyModeName, storyModeName } from '../game/features.ts';
import { GAME_TITLE } from '../constants/game.ts';
import type { LeaderboardBoard, LeaderboardEntry } from '../types/api.ts';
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
/** Board names, built per call so the mode-name flag is read at run time. */
const boardNames = (): Readonly<Record<LeaderboardBoard, string>> => ({
  dailyRun: dailyModeName(),
  story: storyModeName(),
});
const SCORE_UNITS: Readonly<Record<LeaderboardBoard, string>> = {
  dailyRun: 'waves cleared',
  story: 'points',
};
/** Short units for the podium line, where space is tight. */
const PODIUM_UNITS: Readonly<Record<LeaderboardBoard, string>> = {
  dailyRun: 'waves',
  story: 'pts',
};
const MEDALS = ['🥇', '🥈', '🥉'] as const;
const PODIUM_BOARDS: readonly LeaderboardBoard[] = ['dailyRun', 'story'];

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
  const title = `**${GAME_TITLE} · ${boardNames()[summary.board]} · ${formatDailyKey(summary.dailyKey)}**`;
  const facts = [
    `${summary.best.toLocaleString('en')} ${SCORE_UNITS[summary.board]}`,
    summary.rank ? `Rank #${summary.rank} today` : null,
    summary.streak > 0 ? `🔥 ${summary.streak}-day streak` : null,
  ].filter((fact) => fact !== null);
  return [title, facts.join(' · '), message].filter(Boolean).join('\n\n');
};

/** One board's podium line, e.g. "Daily Run: 🥇 alpha (31 waves) · ...", or null when empty. */
const podiumLine = (
  board: LeaderboardBoard,
  entries: LeaderboardEntry[]
): string | null => {
  const places = entries.slice(0, MEDALS.length).map(
    // Names are written without "u/" so the comment doesn't ping the players.
    (entry, index) =>
      `${MEDALS[index] ?? ''} ${entry.username} (${entry.score.toLocaleString('en')} ${PODIUM_UNITS[board]})`
  );
  return places.length ? `${boardNames()[board]}: ${places.join(' · ')}` : null;
};

/** Yesterday's winners for the new daily post's pinned comment; '' when nobody played. */
export const buildPodiumText = (
  dailyKey: string,
  boards: Readonly<Record<LeaderboardBoard, LeaderboardEntry[]>>
): string => {
  const lines = PODIUM_BOARDS.map((board) =>
    podiumLine(board, boards[board])
  ).filter((line) => line !== null);
  return lines.length
    ? [
        `**Yesterday's top villains · ${formatDailyKey(dailyKey)}**`,
        ...lines,
      ].join('\n\n')
    : '';
};
