// ===================================================================
// COUNT UP STAT (MOLECULE)
// One results number that counts up with ticks, then lands with a cue.
// ===================================================================

import { useCountUp } from '../../../hooks/useCountUp';
import { playResultsLand, playResultsTick } from '../../../lib/resultsAudio';

// --- TYPES ---
export type CountUpStatProps = {
  label: string;
  value: number;
  /** Position in its page; later rows wait their turn. */
  order: number;
};

// --- TIMING ---
/** First row waits for the page to fade in, then each row follows the last. */
export const STAT_FIRST_DELAY_MS = 350;
export const STAT_STAGGER_MS = 750;
const STAT_COUNT_MS = 700;

// --- COMPONENT ---
/** Renders a labelled number that animates in its turn. */
export const CountUpStat = ({ label, value, order }: CountUpStatProps) => {
  const delayMs = STAT_FIRST_DELAY_MS + order * STAT_STAGGER_MS;
  const { value: shown, done } = useCountUp(value, {
    delayMs, durationMs: STAT_COUNT_MS, onStep: playResultsTick, onDone: playResultsLand,
  });
  return (
    <div className="results-count-stat" data-done={done || undefined} style={{ animationDelay: delayMs + 'ms' }}>
      <span className="results-count-label">{label}</span>
      <span className="results-count-value">{shown.toLocaleString('en')}</span>
    </div>
  );
};
