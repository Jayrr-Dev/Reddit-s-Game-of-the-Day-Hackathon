// ===================================================================
// REGION CONQUERED SUMMARY
// The short run tally shown under the Conquered banner when a region
// falls, before the next region is chosen.
// ===================================================================
import { computeScore, type RunStats } from '../../shared/game/run.ts';

/** Pluralise a counted noun: "1 wave", "12 waves". */
const counted = (count: number, noun: string): string => count.toLocaleString('en-US') + ' ' + noun + (count === 1 ? '' : 's');

/** Waves, foes, damage and score so far, skipping damage on runs saved before it was tracked. */
export function regionConqueredSummary(run: { stats: RunStats }): string[] {
  const { stats } = run;
  return [
    counted(stats.wavesCleared, 'wave'),
    counted(stats.heroesSlain, 'foe') + ' defeated',
    ...(stats.damageDealt !== undefined ? [stats.damageDealt.toLocaleString('en-US') + ' damage dealt'] : []),
    computeScore(stats).toLocaleString('en-US') + ' points',
  ];
}
