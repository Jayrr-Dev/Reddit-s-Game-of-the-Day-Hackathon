// ===================================================================
// USE PROFILE LEVEL SYNC
// The player has one level. A saved Story run started from the profile
// level, but XP earned elsewhere (Daily Run, other runs) only reached
// the profile. Whenever the run is played outside a fight, this reads
// the profile totals and logs a level sync if the profile is ahead.
// ===================================================================

import { useEffect, useRef } from 'react';
import { profileLevelSync, type RunAction, type RunState } from '../../shared/game/run';
import { apiClient } from '../lib/apiClient';

// --- HOOK ---
/** Lifts the active run to the profile level after load and after each fight. */
export const useProfileLevelSync = (run: RunState, act: (action: RunAction) => void, runId: string | undefined, isActive: boolean): void => {
  const latestRun = useRef(run);
  useEffect(() => { latestRun.current = run; }, [run]);
  const isBetweenFights = run.phase.kind !== 'combat' && run.phase.kind !== 'fallen';

  useEffect(() => {
    if (!isActive || !runId || !isBetweenFights) return;
    let current = true;
    void apiClient.profile().then(profile => {
      if (!current || profile.xpStartWins === undefined) return;
      const action = profileLevelSync(latestRun.current, { wins: profile.wins, xpStartWins: profile.xpStartWins, bonusXp: profile.bonusXp ?? 0 });
      if (action) act(action);
    }).catch(() => { /* The next fight retries; the run keeps its level meanwhile. */ });
    return () => { current = false; };
  }, [act, isActive, isBetweenFights, runId]);
};
