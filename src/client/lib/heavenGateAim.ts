import { spread } from './seeded';

/** Land like other incoming attacks: scattered around center, not over the HP bar. */
export function heavenGateAim(seed: number, index: number) {
  const beat = seed + index * 41;
  return { x: 50 + spread(beat, 1) * 19, y: 50 + spread(beat, 2) * 14 };
}
