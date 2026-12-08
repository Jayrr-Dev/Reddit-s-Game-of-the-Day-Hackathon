/** Small staging accents on the opt-in grounded Rio clips. 1 means the standing depth. */
export type RioDepthKey = Readonly<{ ms: number; scale: number; pitch: number; yaw: number }>;
type PosedAttack = 'attack' | 'talons' | 'smite';
const key = (ms: number, scale = 1, pitch = 0, yaw = 0): RioDepthKey => ({ ms, scale, pitch, yaw });

/** Grounded source atlas toe registration, measured in 512px cells. */
const SOLES = {
  attack: [502, 478, 478, 478, 464],
  talons: [501, 501, 501, 500, 500, 501, 501, 500, 501],
  smite: [374, 372, 374, 376, 378, 372],
} as const;
const RIO_STANDING_SOLE_Y = 501;
const CEL_SIZE = 512;

export const rioCelSoleOffset = (pose: PosedAttack, index: number, artSize = 1): number =>
  (RIO_STANDING_SOLE_Y - (SOLES[pose][index] ?? RIO_STANDING_SOLE_Y)) / CEL_SIZE * artSize * 100;

export function rioAttackDepth(pose: PosedAttack, moveName: string | undefined, end: number): readonly RioDepthKey[] {
  const neutralAt = Math.max(0, end - 30);
  const crossed = moveName === 'Crossed Talon';
  const accents = pose === 'talons'
    ? [key(76, 1, 0, -6), key(112, 1.032, 4, 6), key(184, 1, 0, 6),
      key(272, 1.034, 4, -6), key(348, 1, 0, -4), key(432, 1.041, 5, 2),
      key(484, 1.012, 1, 1)]
    : pose === 'smite'
      ? [key(107, .95, -4, -7), key(188, .935, -5, -7), key(225, 1.165, 7, 5),
        key(267, 1.12, 5, 6), key(346, 1.036, 2, 4), key(410, .988, -2, 0)]
      : [key(98, crossed ? .932 : .951, -4, crossed ? 0 : -8),
        key(160, crossed ? 1.185 : 1.129, 7, crossed ? 0 : 6),
        key(204, crossed ? 1.14 : 1.092, 4, crossed ? 1 : 8),
        key(293, 1.038, 2, crossed ? 3 : 4), key(352, .988, -1, 1)];
  return [key(0), ...accents.filter(frame => frame.ms < neutralAt), key(neutralAt), key(end)];
}
