import { isDailyKey } from '../utils/dailyKey.ts';
import { RIO_FRONTLINE_OPENING_CONQUEST_VERSION } from './rioOpening.ts';
import type { HeroMove } from './types.ts';

export const RIO_AIR_CONQUEST_VERSION = 181;
export const RIO_AIR_ENDLESS_VERSION = 47;
export const RIO_ALOFT_LIGHTNING_ENDLESS_VERSION = 48;
const RIO_AIR_DAILY_START = '2026-12-09';

export const RIO_TWIN_SKIES = 'Twin Skies';
export const RIO_TWIN_LIGHTNING = 'Twin Lightning';
export const RIO_LIGHTNING_TURNS = 2;
export const RIO_LIGHTNING_SHOCK = 4;
export type RioAirSide = 'left' | 'right';
export type RioAirCue = { kind: 'skies-open' | 'lightning-open' } | { kind: 'charge' | 'bolt'; side: RioAirSide };

export const rioTwinSkies: HeroMove = {
  name: RIO_TWIN_SKIES,
  isSignature: true,
  effects: [{ kind: 'attack', type: 'melee', amount: 22, hits: 2 }],
};
export const rioTwinLightning: HeroMove = { name: RIO_TWIN_LIGHTNING, isSignature: true, effects: [{ kind: 'rioTwinLightning' }] };

export const hasRioAirKit = (run: { dailyKey: string; rankedDaily?: unknown; conquestVersion?: number | undefined; currentEndlessRioAir?: true | undefined }): boolean =>
  run.rankedDaily
    ? isDailyKey(run.dailyKey) && run.dailyKey >= RIO_AIR_DAILY_START
    : run.currentEndlessRioAir === true || (run.conquestVersion ?? 0) >= RIO_AIR_CONQUEST_VERSION;

export const hasRioAloftLightning = (run: Parameters<typeof hasRioAirKit>[0] & { currentEndlessRioAloftLightning?: true | undefined }): boolean =>
  hasRioAirKit(run) && (run.currentEndlessRioAloftLightning === true || (run.conquestVersion ?? 0) >= RIO_FRONTLINE_OPENING_CONQUEST_VERSION);
