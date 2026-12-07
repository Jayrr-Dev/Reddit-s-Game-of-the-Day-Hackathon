// ===================================================================
// RESULTS PAGES (DATA)
// Which numbers each results page shows. Pure, so the page order and
// the "only show what the run tracked" rule live in one place.
// ===================================================================

import type { RunStats } from '../../../../shared/game/run';

// --- TYPES ---
/** What the run gathered outside of RunStats, read from the run on the client. */
export type RunSpoils = { goldEarned: number; deckSize: number };
export type ResultsStat = { label: string; value: number };
export type ResultsStatPage = { title: string; stats: ResultsStat[] };

// --- BUILDER ---
/** The stat pages in order; the score page always follows them. */
export function resultsStatPages(stats: RunStats, spoils?: RunSpoils): ResultsStatPage[] {
  const slaughter: ResultsStat[] = [
    { label: 'Heroes slain', value: stats.heroesSlain },
    { label: 'Waves cleared', value: stats.wavesCleared },
    // Runs saved before damage was tracked leave the row out rather than show 0.
    ...(stats.damageDealt !== undefined ? [{ label: 'Damage dealt', value: stats.damageDealt }] : []),
    { label: 'Turns fought', value: stats.turns },
  ];
  const spoilsRows: ResultsStat[] = [
    { label: 'Regions conquered', value: stats.regionsConquered },
    ...(spoils ? [
      { label: 'Gold earned', value: spoils.goldEarned },
      { label: 'Cards in deck', value: spoils.deckSize },
    ] : []),
  ];
  return [
    { title: 'The Slaughter', stats: slaughter },
    { title: 'The Spoils', stats: spoilsRows },
  ];
}
