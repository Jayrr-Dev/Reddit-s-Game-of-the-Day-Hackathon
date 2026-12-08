import { RED_TRAIL_CONQUEST_VERSION } from './conquestAreas.ts';
import { hellCurseRule, type HellCurseId } from './hellArtifactRelics.ts';
import { worldCurseFor } from './worldCurses.ts';
import type { RunState } from './run.ts';

const OFFER_CURSES = ['pride-champion', 'lust-pulse', 'envy-pilfered-sight',
  'gluttony-hollow-feast', 'sloth-stone-sleep'] as const satisfies readonly HellCurseId[];

export type RedTrailProgress = {
  acceptedAt?: number;
  key?: true;
  won?: true;
  visits?: readonly string[];
};
type RedTrailVisit = { visit: string } & (
  { kind: 'offer' | 'turnIn' } | { kind: 'curse'; id: (typeof OFFER_CURSES)[number] }
);

export const redTrailCurseCount = (run: RunState) => 1 + new Set(run.artifacts?.filter(id => hellCurseRule(id))).size;

export function redTrailVisit(run: RunState): RedTrailVisit | undefined {
  const { phase, redTrail } = run;
  if ((run.conquestVersion ?? 0) < RED_TRAIL_CONQUEST_VERSION || !run.area || run.rankedDaily?.city || redTrail?.key ||
      (worldCurseFor(run.pandoraEffect)?.family !== 'Conquest' && worldCurseFor(run.matchGirlCurse)?.family !== 'Conquest') ||
      !((phase.kind === 'rest-site' && phase.style === 'inn') ||
        (phase.kind === 'sin-curio' && !phase.blacksmith))) return;
  const visit = [run.stop, run.area.site.name, run.area.battle, phase.kind,
    (phase.kind === 'rest-site' ? phase.resume?.visited : phase.visited)?.at(-1) ?? run.area.restRoom ?? 'main'].join(':');
  if (redTrail?.visits?.includes(visit)) return;
  const count = redTrailCurseCount(run);
  if (redTrail?.acceptedAt !== undefined && count - redTrail.acceptedAt >= 2) return { visit, kind: 'turnIn' };
  if (redTrail?.acceptedAt === undefined && count >= 3 && run.stats.heroesSlain >= 10) return { visit, kind: 'offer' };
  if (redTrail?.acceptedAt === undefined && count >= 3) return;
  const id = OFFER_CURSES.find(id => !run.artifacts?.includes(id));
  if (id) return { visit, kind: 'curse', id };
}

export function resolveRedTrail(run: RunState, accept: boolean): RunState {
  const meeting = redTrailVisit(run);
  if (!meeting) return run;
  const redTrail: RedTrailProgress = { ...run.redTrail, visits: [...(run.redTrail?.visits ?? []), meeting.visit] };
  if (!accept) return { ...run, redTrail };
  if (meeting.kind === 'curse')
    return { ...run, redTrail, artifacts: [...(run.artifacts ?? []), meeting.id] };
  if (meeting.kind === 'offer') return { ...run, redTrail: {
    ...redTrail, acceptedAt: redTrailCurseCount(run),
  } };
  return { ...run, redTrail: { ...redTrail, key: true }, deck: [...run.deck, 'sinWrathEpic'] };
}
