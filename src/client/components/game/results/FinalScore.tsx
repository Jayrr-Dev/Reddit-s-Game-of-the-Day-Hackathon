// ===================================================================
// FINAL SCORE (MOLECULE)
// The big score number: a longer count, then the finale cue and glow.
// ===================================================================

import { useCountUp } from '../../../hooks/useCountUp';
import { playResultsFinale, playResultsTick } from '../../../lib/resultsAudio';

// --- TIMING ---
const SCORE_DELAY_MS = 300;
const SCORE_COUNT_MS = 1500;

// --- COMPONENT ---
/** Renders the run score counting up to its total. */
export const FinalScore = ({ score }: { score: number }) => {
  const { value, done } = useCountUp(score, {
    delayMs: SCORE_DELAY_MS, durationMs: SCORE_COUNT_MS, onStep: playResultsTick, onDone: playResultsFinale,
  });
  return (
    <p className="results-final-score" data-done={done || undefined}>
      {value.toLocaleString('en')} <span>pts</span>
    </p>
  );
};
