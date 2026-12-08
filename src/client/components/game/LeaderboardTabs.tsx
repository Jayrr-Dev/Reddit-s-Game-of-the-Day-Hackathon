// ===================================================================
// LEADERBOARD TABS
// Today's two boards in one sheet: Daily Run (waves cleared) and Story
// Mode (points). Daily Run opens first because every player can play it;
// the Story tab only shows when Story Mode is open to this viewer.
// ===================================================================

import { dailyModeName, rankedDailyModeName, rankedDailyOn, storyModeName } from '../../../shared/game/features';
import { useState } from 'react';
import { LEADERBOARD_SIZE } from '../../../shared/constants/game';
import type { LeaderboardBoard, LeaderboardEntry } from '../../../shared/types/api';
import { LeaderboardList } from '../LeaderboardList';
import { TabBar } from '../ui/TabBar';

// --- TYPES ---
export type LeaderboardTabsProps = {
  storyEntries: LeaderboardEntry[];
  dailyRunEntries: LeaderboardEntry[];
  currentUsername: string | null;
  showStory: boolean;
  /** False when the Endless Run mode is turned off: only the Story board shows. */
  showDailyRun?: boolean;
};

// --- CONSTANTS ---
const BOARD_IDS: readonly LeaderboardBoard[] = ['dailyRun', 'story'];
/** Tab labels, built on render so the mode-name flag is read at run time. */
const boardLabels = (): Readonly<Record<LeaderboardBoard, string>> => ({ dailyRun: dailyModeName(), story: rankedDailyOn() ? rankedDailyModeName() : storyModeName() });
const SCORE_LABELS: Readonly<Record<LeaderboardBoard, string>> = { dailyRun: 'Waves', story: 'Points' };

// --- COMPONENT ---
/** Renders the tab row (when both boards apply) and the chosen board. */
export const LeaderboardTabs = ({ storyEntries, dailyRunEntries, currentUsername, showStory, showDailyRun = true }: LeaderboardTabsProps) => {
  const [board, setBoard] = useState<LeaderboardBoard>('dailyRun');
  const bothBoards = showStory && showDailyRun;
  const shown = bothBoards ? board : showDailyRun ? 'dailyRun' : 'story';
  return (
    <>
      {bothBoards && <TabBar ids={BOARD_IDS} labels={boardLabels()} tab={shown} onTab={setBoard} className="leaderboard-tabs" />}
      <LeaderboardList
        entries={shown === 'story' ? storyEntries : dailyRunEntries}
        limit={LEADERBOARD_SIZE}
        currentUsername={currentUsername}
        scoreLabel={SCORE_LABELS[shown]}
      />
    </>
  );
};
