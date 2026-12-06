// ===================================================================
// COMMENT SCORE BUTTON
// A small pill under the results actions. It is kept apart from Play
// again / Draft again on purpose: Reddit requires commenting to be its
// own explicit choice, never bundled with another action.
// ===================================================================

import type { LeaderboardBoard } from '../../../shared/types/api';
import { useScoreComment, type ScoreCommentStatus } from '../../hooks/useScoreComment';

// --- CONSTANTS ---
const LABELS: Readonly<Record<ScoreCommentStatus, string>> = {
  idle: 'Comment my score',
  posting: 'Posting…',
  posted: 'Comment posted',
};

// --- SUBCOMPONENTS ---
/** A speech bubble, the same shape Reddit uses for comments. */
const CommentGlyph = () => (
  <svg viewBox="0 0 20 20" aria-hidden className="size-4 shrink-0">
    <path d="M10 2.5c-4.4 0-8 2.9-8 6.6 0 2 1.1 3.8 2.8 5l-.7 3.4 3.7-2.1c.7.2 1.4.3 2.2.3 4.4 0 8-3 8-6.6S14.4 2.5 10 2.5Z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
  </svg>
);

// --- COMPONENT ---
/** Renders the button for one board; it locks once the comment is posted. */
export const CommentScoreButton = ({ board }: { board: LeaderboardBoard }) => {
  const { status, commentScore } = useScoreComment(board);
  return (
    <button type="button" className="comment-score-button" disabled={status !== 'idle'} onClick={() => void commentScore()}>
      <CommentGlyph />
      <span>{LABELS[status]}</span>
    </button>
  );
};
