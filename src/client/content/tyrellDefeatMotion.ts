/** Neutral contact hold, then six independently authored death cels. */
export const TYRELL_DEFEAT_HOLDS = [65, 50, 60, 90, 90, 90, 335] as const;
export const TYRELL_DEFEAT_MS = TYRELL_DEFEAT_HOLDS.reduce<number>((sum, hold) => sum + hold, 0);
export const TYRELL_DEFEAT_CONTACT_MS: number = TYRELL_DEFEAT_HOLDS.slice(0, -1).reduce<number>((sum, hold) => sum + hold, 0);
export const TYRELL_DEFEAT_FADE_MS = 175;
export const TYRELL_DEFEAT_CEL_START_MS = TYRELL_DEFEAT_HOLDS.map((_, index) =>
  TYRELL_DEFEAT_HOLDS.slice(0, index).reduce<number>((sum, hold) => sum + hold, 0));