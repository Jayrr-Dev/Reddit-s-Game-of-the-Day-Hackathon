// ===================================================================
// USE LEADERBOARD
// Fetches today's two boards (Story points, Daily Run waves) and exposes
// a refresh for after a run.
// ===================================================================

import { useCallback, useEffect, useState } from 'react';
import type { LeaderboardResponse } from '../../shared/types/api';
import { apiClient } from '../lib/apiClient';

// --- HELPERS ---

// --- TYPES ---
type Boards = Pick<LeaderboardResponse, 'entries' | 'dailyRunEntries'>;

// --- CONSTANTS ---
const EMPTY_BOARDS: Boards = { entries: [], dailyRunEntries: [] };

/** Fetches both boards; on failure logs and resolves to null (keep old lists). */
const fetchEntries = (): Promise<Boards | null> =>
  apiClient
    .leaderboard()
    .then(({ entries, dailyRunEntries }) => ({ entries, dailyRunEntries: dailyRunEntries ?? [] }))
    .catch((error: unknown) => {
      console.warn('leaderboard fetch failed', error);
      return null;
    });

// --- HOOK ---
/** Returns the top entries of both boards and a function to reload them. */
export const useLeaderboard = () => {
  const [boards, setBoards] = useState<Boards>(EMPTY_BOARDS);

  /** Applies a fetch result, ignoring failures so the old lists stay visible. */
  const applyEntries = useCallback((next: Boards | null) => {
    if (next) setBoards(next);
  }, []);

  /** Reloads the leaderboard from the server. */
  const refresh = useCallback(
    async () => applyEntries(await fetchEntries()),
    [applyEntries]
  );

  // INITIAL LOAD
  useEffect(() => {
    void fetchEntries().then(applyEntries);
  }, [applyEntries]);

  return { ...boards, refresh } as const;
};
