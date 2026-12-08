/** Both paths finish before the generic 1800ms boss handoff. */
export const RIO_DEFEAT_TOTAL_MS = 1380;
export const RIO_DEFEAT_AIR_CONTACT_MS = 410;
export const RIO_DEFEAT_GROUND_CONTACT_MS = 345;
type PoseKey = { ms: number; cel: number };
export const RIO_DEFEAT_AIR: readonly PoseKey[] = [
  {ms:0,cel:-1}, {ms:55,cel:0}, {ms:148,cel:1}, {ms:255,cel:2},
  {ms:RIO_DEFEAT_AIR_CONTACT_MS,cel:3}, {ms:510,cel:4}, {ms:640,cel:5}, {ms:800,cel:6},
];
export const RIO_DEFEAT_GROUND: readonly PoseKey[] = [
  {ms:0,cel:-1}, {ms:50,cel:7}, {ms:142,cel:8}, {ms:245,cel:4},
  {ms:RIO_DEFEAT_GROUND_CONTACT_MS,cel:5}, {ms:535,cel:6},
];

export const rioDefeatCellPosition = (cel: number) => `${cel % 3 * 50}% ${Math.floor(cel / 3) * 50}%`;
