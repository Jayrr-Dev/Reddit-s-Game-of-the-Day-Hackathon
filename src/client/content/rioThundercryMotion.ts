/** One authored strip across the ring, release, and engine impact beats. */
export const RIO_THUNDERCRY_HOLDS = [30, 100, 75, 135, 85, 55, 50, 45] as const;
export const RIO_THUNDERCRY_RELEASE_MS = 340;
export const RIO_THUNDERCRY_IMPACT_MS = 390;
export const RIO_THUNDERCRY_DURATION_MS = RIO_THUNDERCRY_HOLDS.reduce<number>((sum, hold) => sum + hold, 0);
export const RIO_THUNDERCRY_MOUTH = { x: 50, y: 26.4 } as const;
export type RioThundercryPhase = 'prime' | 'release' | 'impact';
export const rioThundercryHold = (phase: RioThundercryPhase): number => phase === 'prime'
  ? RIO_THUNDERCRY_RELEASE_MS : phase === 'release'
    ? RIO_THUNDERCRY_IMPACT_MS - RIO_THUNDERCRY_RELEASE_MS : RIO_THUNDERCRY_DURATION_MS - RIO_THUNDERCRY_IMPACT_MS;
