import type { RunState } from '../../shared/game/run.ts';

/** This flags the finale's actual reward, not the city's preceding battles or unrelated Curios. */
export function isBossSpoils(phase: RunState['phase'], area: RunState['area']): boolean {
  if (phase.kind !== 'reward' || phase.trial || area?.branchCombat) return false;
  if (area?.curioAmbush) return area.curioAmbush.duel === 'kemor';
  const finish = area?.battles[area.battle]?.finish;
  return finish ? finish !== 'elite' : phase.source === 'champion';
}
