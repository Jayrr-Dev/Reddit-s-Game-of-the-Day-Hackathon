import type { PlayerHitPop } from '../hooks/useHitPops';
import { seeded } from '../lib/seeded.ts';

export type PovLightningKind = 'contact' | 'shock' | 'hit' | 'burst';
export const POV_LIGHTNING_PRIORITY: Record<PovLightningKind, number> = { contact: 1, shock: 1, hit: 2, burst: 3 };

export function povLightningKind(pop: Pick<PlayerHitPop, 'kind' | 'amount' | 'element' | 'tick' | 'source' | 'isParry' | 'hpLossFraction'>): PovLightningKind | undefined {
  if (pop.amount <= 0) return undefined;
  if (pop.kind === 'shock') return 'shock';
  if (!(pop.hpLossFraction && pop.hpLossFraction > 0)) return undefined;
  if (pop.kind === 'shockBurst') return 'burst';
  if (pop.kind === 'hit' && pop.source === 'magic' && pop.element === 'lightning' && !pop.tick && !pop.isParry) return 'hit';
  return undefined;
}

/** Width and brightness are bounded and follow actual HP lost, not announced damage. */
export function povLightningIntensity(hpLossFraction: number) {
  const depth = Math.sqrt(Math.max(0, Math.min(Number.isFinite(hpLossFraction) ? hpLossFraction : 0, .32)) / .32);
  return { depth, peak: .36 + .54 * depth, width: .75 + 1.65 * depth, haze: .09 + .20 * depth };
}

export const POV_LIGHTNING_MS = 540;
export const POV_LIGHTNING_REDUCED_MS = 310;
const W = 1000, H = 650;
const trackStarts = [.02, .24, .65] as const;
const trackEnds = [.22, .59, .96] as const;

type EdgePoint = readonly [along: number, inset: number];
const sidePoint = (side: number, [along, inset]: EdgePoint): readonly [number, number] => {
  switch (side) {
    case 0: return [along * W, inset * H];
    case 1: return [(1 - inset) * W, along * H];
    case 2: return [(1 - along) * W, (1 - inset) * H];
    default: return [inset * W, (1 - along) * H];
  }
};
const pathData = (points: readonly EdgePoint[], side: number) => points.map((point, index) => {
  const [x, y] = sidePoint(side, point);
  return (index ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
}).join(' ');

/** Paths crawl parallel to each edge with forks curling inward, never entering the center. */
export function povLightningTracks(seed: number, depth: number) {
  const strong = depth >= .53;
  return Array.from({ length: 4 }, (_, side) => trackStarts.flatMap((start, segment) => {
    if (!strong && (segment + side + seed) % 3 === 0) return [];
    const salt = side * 127 + segment * 21;
    const end = trackEnds[segment]!;
    const points: EdgePoint[] = Array.from({ length: 8 }, (_, index) => {
      const t = index / 7;
      const noise = seeded(seed + salt, index + 1);
      return [start + (end - start) * t, (index === 0 ? .004 : .013) + noise * (index % 2 ? .044 : .024)];
    });
    const branch = (originIndex: number): EdgePoint[] => {
      const [x, y] = points[originIndex]!;
      const n = seeded(seed + salt, originIndex + 70);
      return [
        [x, y], [x + .018, y + .01], [x + .037, y + .029],
        [x + .052, y + .018], [x + .076, Math.min(.137, y + .026 + depth * .046 + n * (.011 + .018 * depth))],
      ];
    };
    return [{
      path: pathData(points, side),
      forks: strong ? [pathData(branch(2), side), pathData(branch(4), side)] : [pathData(branch(3), side)],
      delay: Math.round(seeded(seed + salt, 66) * 61),
    }];
  })).flat();
}
