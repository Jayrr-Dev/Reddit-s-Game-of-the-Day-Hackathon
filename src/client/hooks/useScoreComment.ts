// ===================================================================
// USE SCORE COMMENT
// The "Comment my score" flow: Reddit's own form explains that the
// comment posts from the player's account and takes an optional
// message, then the server posts the verified result. Nothing happens
// unless the player submits that form.
// ===================================================================

import { useState } from 'react';
import { showForm, showToast } from '@devvit/web/client';
import { MAX_SHARE_MESSAGE_LENGTH } from '../../shared/utils/scoreComment';
import type { LeaderboardBoard } from '../../shared/types/api';
import { apiClient } from '../lib/apiClient';

// --- TYPES ---
export type ScoreCommentStatus = 'idle' | 'posting' | 'posted';

// --- CONSTANTS ---
const FORM_COPY = {
  title: 'Comment my score',
  description: 'Posts your verified result as a comment on this post, from your Reddit account.',
  acceptLabel: 'Post comment',
  cancelLabel: 'Cancel',
} as const;

// --- HELPERS ---
/** Reads the optional message out of the form values. */
const readMessage = (values: { message?: string | undefined }): string => values.message ?? '';

// --- HOOK ---
/** Returns the comment status and the action that opens the form and posts. */
export const useScoreComment = (board: LeaderboardBoard) => {
  const [status, setStatus] = useState<ScoreCommentStatus>('idle');

  /** Opens the form; posts only when the player submits it. */
  const commentScore = async () => {
    if (status !== 'idle') return;
    // The form is written inline so showForm can type its values from the fields.
    const result = await showForm({
      ...FORM_COPY,
      fields: [
        {
          type: 'paragraph',
          name: 'message',
          label: 'Add a message (optional)',
          helpText: `Up to ${MAX_SHARE_MESSAGE_LENGTH} characters. Leave it blank to reply in the pinned score thread.`,
          required: false,
        },
      ],
    });
    if (result.action !== 'SUBMITTED') return;
    setStatus('posting');
    try {
      await apiClient.shareScore({ board, message: readMessage(result.values) });
      setStatus('posted');
      showToast('Comment posted.');
    } catch (error) {
      setStatus('idle');
      showToast(error instanceof Error ? error.message : 'Could not post the comment.');
    }
  };

  return { status, commentScore } as const;
};
