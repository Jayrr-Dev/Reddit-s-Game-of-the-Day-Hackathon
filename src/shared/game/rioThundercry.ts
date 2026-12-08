import { isDailyKey } from '../utils/dailyKey.ts';
import type { HeroMove } from './types.ts';

export const RIO_THUNDERCRY = 'Thundercry';
export const RIO_THUNDERCRY_CONQUEST_VERSION = 188;
export const RIO_THUNDERCRY_ENDLESS_VERSION = 50;

export const RIO_THUNDERCRY_MOVE: HeroMove = {
  name: RIO_THUNDERCRY, isSignature: true, element: 'lightning',
  effects: [{ kind: 'attack', type: 'magic', amount: 12, hits: 1, perHit: [{ status: 'shock', amount: 5 }] }],
};

export const hasRioThundercry = (run: { dailyKey: string; conquestVersion?: number | undefined; rankedDaily?: unknown; currentEndlessRioThundercry?: true | undefined }): boolean =>
  (run.currentEndlessRioThundercry === true || (run.conquestVersion ?? 0) >= RIO_THUNDERCRY_CONQUEST_VERSION) &&
  (!run.rankedDaily || (isDailyKey(run.dailyKey) && run.dailyKey >= '2026-12-09'));
