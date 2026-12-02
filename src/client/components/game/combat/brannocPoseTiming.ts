/** Registered atlas order: windup, front contact, low contact, braced guard. */
const WINDUP = 0;
const FRONT_CONTACT = 1;
const LOW_CONTACT = 2;
const GUARD = 3;

type Pose = 0 | 1 | 2 | 3;
export type BrannocBeat = readonly [ms: number, pose: Pose | null];
type Track = readonly [BrannocBeat, ...BrannocBeat[]];

/** Retain the engine's existing 560 ms hero move window. These are visual cues only. */
const TRACKS: Readonly<Record<string, Track>> = {
  Gatebreaker: [[0, WINDUP], [200, FRONT_CONTACT], [365, WINDUP], [520, null]],
  'Hammer Blows': [[0, WINDUP], [146, FRONT_CONTACT], [244, WINDUP], [334, LOW_CONTACT], [472, WINDUP], [560, null]],
  'Iron Wall': [[0, GUARD], [500, null]],
};

export function brannocPoseTrack(moveName?: string): Track | undefined {
  return moveName && Object.hasOwn(TRACKS, moveName) ? TRACKS[moveName] : undefined;
}
