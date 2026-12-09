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
import { ProgressiveImg } from '../ui/ProgressiveImage';
import { CountUpStat } from './results/CountUpStat';
import { FinalScore } from './results/FinalScore';
import { resultsStatPages, type ResultsStatPage, type RunSpoils } from './results/resultsPages';
import hellFallArt from '../../assets/terrain/event-plates/fall-back-to-hell.webp';
import './results/results.css';
import { RingUnlockNotice } from './RingUnlockNotice';
import { CommentScoreButton } from './CommentScoreButton';

// --- TYPES ---
export type ResultsViewProps = {
  stats: RunStats;
  daily?: boolean;
  /** Gold and deck totals read from the run; left out where the caller has no run. */
  spoils?: RunSpoils;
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
/** The run's headline, shared by every page. */
const runTitle = (conquered?: boolean, stashRetreat?: boolean) =>
  stashRetreat ? 'Turned Back' : conquered ? 'Story complete' : 'Story results';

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

// --- SUB-COMPONENTS ---
/** Dots that show which results page is open. */
const PageDots = ({ count, current }: { count: number; current: number }) => (
  <ol className="results-page-dots" aria-label={`Page ${current + 1} of ${count}`}>
    {Array.from({ length: count }, (_, index) => <li key={index} data-current={index === current || undefined} />)}
  </ol>
);

/** One page of counting stats. Keyed by page so its counts restart when shown. */
const StatPage = ({ page }: { page: ResultsStatPage }) => (
  <div className="results-count-list">
    {page.stats.map((stat, order) => <CountUpStat key={stat.label} {...stat} order={order} />)}
  </div>
);

// --- COMPONENT ---
/** Renders the end-of-run screen as stat pages, then the score and actions. */
export const ResultsView = ({
  stats,
  daily = false,
  spoils,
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
  const [pageIndex, setPageIndex] = useState(0);
  const offer = !daily && selection === undefined && submission.status === 'saved' ? submission.result.bossRecovery : undefined;
  const awaitingOffer = (mayRecover || showHellReturn || stashRetreat) && (submission.status === 'idle' || submission.status === 'saving');

  if (offer) return <BossRecoveryPicker offer={offer} onResolve={setSelection} />;
  if (showHellReturn && selection === undefined && submission.status === 'saved')
    return <FallToHellScene cards={[]} onClaim={async () => setSelection(null)} />;

  // PAGES: stat pages first, the score page last.
  const statPages = resultsStatPages(stats, spoils);
  const pageCount = statPages.length + 1;
  const statPage = statPages[pageIndex];
  const showActions = !offer && !awaitingOffer;

  return (
    <section className="hell-return results-screen" aria-labelledby="results-title">
      <ProgressiveImg src={hellFallArt} alt="" className="hell-return-art" />
      <div className="hell-return-content results-content" key={pageIndex}>
        <header>
          <p className="results-kicker" id="results-title">{daily ? 'Daily Run results' : runTitle(conquered, stashRetreat)}</p>
          <h1>{statPage?.title ?? 'Final Score'}</h1>
          {!daily && !statPage && conquered && <p>The three Archangels were defeated. Wraith was sealed.</p>}
        </header>
        {statPage ? <StatPage page={statPage} /> : <>
          <FinalScore score={computeScore(stats)} />
          {note && <p role="status" className="results-note">{note}</p>}
          <RingUnlockNotice slots={ringDrops} />
          {stashRetreat && submission.status === 'saved' && <p role="status">Double Stash room next Story run.</p>}
          {submission.status === 'saved' && !!submission.result.sealedHexCards?.length && <p role="status">
            The Hex Box returned {submission.result.sealedHexCards.map(card => getCard(card).name).join(', ')} to your Coffin.
          </p>}
          {selection && <p role="status">{getCard(selection).name} was added to your Coffin.</p>}
        </>}
        <PageDots count={pageCount} current={pageIndex} />
        {statPage ? <div className="hell-return-actions">
          <Button variant="menuPrimary" onClick={() => setPageIndex(pageIndex + 1)}>Next</Button>
        </div> : <>
          {showActions && <div className="results-actions">
            {(mayRecover || showHellReturn || stashRetreat) && submission.status === 'error' && <Button variant="menuPrimary" onClick={onRetrySave}>Retry saving run</Button>}
            <Button variant="menuPrimary" onClick={onPlayAgain}>{daily ? 'Start new Daily Run' : 'Start new story run'}</Button>
            <Button variant="menu" onClick={onBackToMenu}>Main menu</Button>
          </div>}
          {submission.status === 'saved' && submission.result.bestScoreToday !== null && <CommentScoreButton board={daily ? 'dailyRun' : 'story'} />}
          {entries.length > 0 && (
            <details className="results-board">
              <summary>Today's leaderboard</summary>
              <LeaderboardList entries={entries} limit={LEADERBOARD_PREVIEW_ROWS} showPodium={false} />
            </details>
          )}
        </>}
      </div>
    </section>
  );
};
