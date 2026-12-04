import type { HeroAction } from '../../../content/heroLooks';

type Cue = Pick<HeroAction, 'style' | 'moveName' | 'mammothCharge'>;

export const mammothMotionOf = (action: Cue | null | undefined) => {
  if (!action) return undefined;
  if (action.mammothCharge) return 'charge';
  if (action.style === 'melee' || action.moveName === 'Judgment') return 'swing';
  if (action.moveName === 'Holy Shield' || action.moveName === 'Consecrate') return 'buff';
  return undefined;
};

/** A free front-line mounted advance still builds Momentum without changing rows. */
export const mammothApproachOf = (before: { row: string; statuses: { pin: number } }, after: { row: string }, mounted: boolean) =>
  before.row !== after.row || (mounted && before.row === 'front' && before.statuses.pin === 0);
