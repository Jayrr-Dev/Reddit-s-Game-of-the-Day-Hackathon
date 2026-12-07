import type { FieldObject } from '../../../../shared/game/fieldObjects';

export const STORY_SUMMON_MOTION_IDS = [
  'brambleFamiliar', 'chapelSentinel', 'cinderHound', 'kilnWitness', 'lanternWhelp', 'colossus', 'sedgeSaint',
] as const;
export type StorySummonMotionId = typeof STORY_SUMMON_MOTION_IDS[number];

const motionKinds: ReadonlySet<FieldObject['kind']> = new Set(STORY_SUMMON_MOTION_IDS);
export const hasStorySummonMotion = (kind: FieldObject['kind']): kind is StorySummonMotionId => motionKinds.has(kind);

/** A Chapel interception already emits a ward pulse, so prefer that one canonical event. */
export function storySummonMotionOf(
  kind: FieldObject['kind'],
  cues: { windingUp?: boolean | undefined; attack?: string | undefined; ward?: string | undefined; intercept?: number | undefined; kilnGuard?: number | undefined },
): { windup: boolean; event?: string } {
  if (!hasStorySummonMotion(kind)) return { windup: false };
  if (kind === 'chapelSentinel') {
    if (cues.ward !== undefined) return { windup: false, event: 'ward:' + cues.ward };
    return { windup: false };
  }
  if (kind === 'kilnWitness') {
    if (cues.intercept !== undefined) return { windup: false, event: 'intercept:' + cues.intercept };
    if (cues.kilnGuard !== undefined) return { windup: false, event: 'guard:' + cues.kilnGuard };
    return { windup: false };
  }
  // Windup takes precedence over a previous attack's still-visible ground effect.
  if (cues.windingUp) return { windup: true };
  return cues.attack === undefined ? { windup: false } : { windup: false, event: 'attack:' + cues.attack };
}
