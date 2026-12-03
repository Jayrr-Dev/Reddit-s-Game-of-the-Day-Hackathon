import { WORLD_CAPACITY_CONQUEST_VERSION } from './conquestAreas.ts';
import type { RunState } from './run.ts';

export const SHRINE_EXPLORE_FLAVOR = 'Follow the candlelight into the side aisles.';
export const SHRINE_DAMAGE_BONUS = 25;
export const SHRINE_BLESSED_FIGHTS = 2;

/** Village Shrines and chapel-like Curios share the same choice screen. */
export function shrineVisit(run: RunState): string | undefined {
  const { area, phase } = run;
  if ((run.conquestVersion ?? 0) < WORLD_CAPACITY_CONQUEST_VERSION || !area || phase.kind !== 'area-camp' || !phase.event) return;
  if (phase.event.secret || phase.event.cardOffer || phase.event.fixedCard || phase.event.greed) return;
  if (!/\b(shrine|chapel|cathedral|monastery)\b/i.test([phase.event.title, area.site.name, area.site.map].join(' '))) return;
  return [run.stop, area.site.name, area.battle, 'shrine', phase.visited?.at(-1) ?? phase.explored].join(':');
}

export function shrineChoiceVisit(run: RunState) {
  const visit = shrineVisit(run);
  return visit && !run.shrineVisits?.includes(visit) ? visit : undefined;
}

/** Blessing skips exploration and refreshes the duration rather than stacking damage. */
export function resolveShrine(run: RunState, choice: 'explore' | 'bless'): RunState {
  const visit = shrineChoiceVisit(run);
  if (!visit || run.phase.kind !== 'area-camp') return run;
  const next = { ...run, shrineVisits: [...(run.shrineVisits ?? []), visit] };
  if (choice === 'explore') return { ...next, shrineExplored: visit };
  const { event: _event, ...camp } = run.phase;
  return { ...next, shrineBlessedFights: SHRINE_BLESSED_FIGHTS, phase: camp };
}
