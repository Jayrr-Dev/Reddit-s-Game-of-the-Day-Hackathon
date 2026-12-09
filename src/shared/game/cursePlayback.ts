import type { HeroUnit } from './types.ts';

const CURSE_COUNTERS = ['hex', 'vex', 'enfeeble', 'weaken', 'pin', 'malaise'] as const;
export type CurseCounterFrame = Pick<HeroUnit, 'uid' | 'statuses'> & { enfeebleTurns: number; disruptedOutput: number };

const frameOf = (unit: HeroUnit): CurseCounterFrame => ({
  uid: unit.uid, statuses: unit.statuses,
  enfeebleTurns: unit.enfeebleTurns ?? 0, disruptedOutput: unit.disruptedOutput ?? 0,
});

/** Preserve real roll order, including Hex bursts, but display bonus stacks one at a time. */
export function curseCounterFrames(opening: readonly HeroUnit[], rolls: readonly HeroUnit[]): CurseCounterFrame[] {
  const frames: CurseCounterFrame[] = [];
  const prior = new Map(opening.map(unit => [unit.uid, frameOf(unit)]));
  for (const unit of rolls) {
    const next = frameOf(unit);
    const before = prior.get(unit.uid);
    prior.set(unit.uid, next);
    if (!before) { frames.push(next); continue; }
    const positive = CURSE_COUNTERS.filter(key => next.statuses[key] > before.statuses[key]);
    let current = { ...next, statuses: { ...next.statuses },
      disruptedOutput: Math.min(before.disruptedOutput, next.disruptedOutput) };
    for (const key of positive) current.statuses[key] = before.statuses[key];
    let advanced = false;
    for (const key of positive) {
      while (current.statuses[key] < next.statuses[key]) {
        current = { ...current, statuses: { ...current.statuses, [key]: current.statuses[key] + 1 } };
        frames.push(current);
        advanced = true;
      }
    }
    while (current.disruptedOutput < next.disruptedOutput) {
      current = { ...current, disruptedOutput: current.disruptedOutput + 1 };
      frames.push(current);
      advanced = true;
    }
    if (!advanced) frames.push(next);
  }
  return frames;
}
