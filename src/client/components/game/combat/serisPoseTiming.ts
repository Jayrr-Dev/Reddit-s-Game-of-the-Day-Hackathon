/** Authored atlas order: exact idle, three Dance poses, two Execution poses, Feint. */
type Pose = 1 | 2 | 3 | 4 | 5 | 6;
export type SerisBeat = readonly [ms: number, pose: Pose | null];
type Track = readonly [SerisBeat, ...SerisBeat[]];

const TRACKS: Readonly<Record<string, Track>> = {
  'Dance of Blades': [[0, 1], [88, 2], [151, 3], [219, 2], [282, 3], [350, 2], [413, 3], [477, 2], [560, null]],
  Execution: [[0, 4], [205, 5], [362, 4], [545, null]],
  Feint: [[0, 6], [510, null]],
};

export function serisPoseTrack(moveName?: string): Track | undefined {
  return moveName && Object.hasOwn(TRACKS, moveName) ? TRACKS[moveName] : undefined;
}
