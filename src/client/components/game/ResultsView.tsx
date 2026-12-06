// ===================================================================
// RESULTS VIEW
// The end of a run: how far the villain got, the verified score, the
// player's rank, and a way to keep practising.
// ===================================================================

import { useState } from 'react';
import { getCard, type CardId } from '../../../shared/game/cards';
import { BossRecoveryPicker, FallToHellScene } from './BossRecoveryPicker';
import { LEADERBOARD_PREVIEW_ROWS } from '../../../shared/constants/game';
import { computeScore, type RunStats } from '../../../shared/game/run';
import type { LeaderboardEntry } from '../../../shared/types/api';
import type { RunSubmission } from '../../hooks/useRunSubmission';
import { LeaderboardList } from '../LeaderboardList';
import { Button } from '../ui/Button';
import { StatTile } from '../ui/StatTile';
import { RingUnlockNotice } from './RingUnlockNotice';
import { CommentScoreButton } from './CommentScoreButton';

// --- TYPES ---
export type ResultsViewProps = {
  stats: RunStats;
  conquered?: boolean;
  stashRetreat?: boolean;
  ringDrops?: readonly number[] | undefined;
  submission: RunSubmission;
  entries: LeaderboardEntry[];
  mayRecover?: boolean;
  showHellReturn?: boolean;
  onRetrySave?: () => void;
  onPlayAgain: () => void;
  /** Returns to the title screen. */
  onBackToMenu: () => void;
};

// --- HELPERS ---
/** One line on what happened to the score. */
const submissionNote = (submission: RunSubmission): string => {
  switch (submission.status) {
    case 'idle': return '';
    case 'saving':
      return 'Carving your deeds into the record…';
    case 'error':
      return `Could not save: ${submission.message}`;
    case 'saved': {
      const { result } = submission;
      if (!result.isRanked) return '';
      return result.rank ? `Ranked #${result.rank} today.` : 'Score saved.';
    }
  }
};

// --- COMPONENT ---
/** Renders the end-of-run screen; everything fits the 512 px inline post. */
export const ResultsView = ({
  stats,
  conquered,
  stashRetreat,
  ringDrops = [],
  submission,
  entries,
  mayRecover,
  showHellReturn,
  onRetrySave,
  onPlayAgain,
  onBackToMenu,
}: ResultsViewProps) => {
  const note = submissionNote(submission);
  const [selection, setSelection] = useState<CardId | null>();
  const offer = selection === undefined && submission.status === 'saved' ? submission.result.bossRecovery : undefined;
  const awaitingOffer = (mayRecover || showHellReturn || stashRetreat) && (submission.status === 'idle' || submission.status === 'saving');

  if (offer) return <BossRecoveryPicker offer={offer} onResolve={setSelection} />;
  if (showHellReturn && selection === undefined && submission.status === 'saved')
    return <FallToHellScene cards={[]} onClaim={async () => setSelection(null)} />;

  return (
    <main className="run-results results-layout">
      <header>
        <h1>{stashRetreat ? 'Turned Back' : conquered ? 'Story complete' : 'Story results'}</h1>
        {conquered && <p>The three Archangels were defeated. Wraith was sealed.</p>}
        <p className="results-score">{computeScore(stats).toLocaleString('en')} <span>pts</span></p>
        {note && <p role="status" className="text-xs text-ink-muted">{note}</p>}
      </header>
      <div className="results-stats">
        <StatTile label="Waves" value={stats.wavesCleared} />
        <StatTile label="Heroes slain" value={stats.heroesSlain} />
        <StatTile label="Regions" value={stats.regionsConquered} />
      </div>
      <RingUnlockNotice slots={ringDrops} />
      {stashRetreat && submission.status === 'saved' && <p role="status">Double Stash room next Story run.</p>}
      {submission.status === 'saved' && submission.result.sealedHexCard && <p role="status">
        The Hex Box returned {getCard(submission.result.sealedHexCard).name} to your Album.
      </p>}
      {selection && <p role="status">{getCard(selection).name} was added to your Album.</p>}
      {!offer && !awaitingOffer && <div className="results-actions">
        {(mayRecover || showHellReturn || stashRetreat) && submission.status === 'error' && <Button variant="menuPrimary" onClick={onRetrySave}>Retry saving run</Button>}
        <Button variant="menuPrimary" onClick={onPlayAgain}>Start new story run</Button>
        <Button variant="menu" onClick={onBackToMenu}>Main menu</Button>
      </div>}
      {submission.status === 'saved' && submission.result.bestScoreToday !== null && <CommentScoreButton board="story" />}
      {entries.length > 0 && (
        <details className="results-board">
          <summary>Today's leaderboard</summary>
          <LeaderboardList entries={entries} limit={LEADERBOARD_PREVIEW_ROWS} showPodium={false} />
        </details>
      )}
    </main>
  );
};