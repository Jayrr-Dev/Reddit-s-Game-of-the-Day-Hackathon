type Pose = 0 | 1 | 2 | 3 | 4 | 5;
type Beat = readonly [ms: number, pose: Pose | null];
type Track = readonly [Beat, ...Beat[]];
/** Visual-only cues inside the game’s existing 560ms enemy move. */
const TRACKS: Readonly<Record<string, Track>> = {
  'Halberd Sweep': [[0, 0], [150, 1], [255, 2], [520, null]],
  'Twin Thrust': [[0, 3], [130, 4], [230, 3], [335, 4], [455, 3], [560, null]],
  Rally: [[0, 5], [500, null]],
};
export function holtPoseTrack(moveName?: string): Track | undefined {
  return moveName && Object.hasOwn(TRACKS, moveName) ? TRACKS[moveName] : undefined;
}
