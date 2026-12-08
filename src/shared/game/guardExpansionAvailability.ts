import { isDailyKey } from '../utils/dailyKey.ts';

/** Guard Deckset expansion: historical seed pools must not see these IDs. */
export const GUARD_EXPANSION_CARD_IDS = [
  'braceForImpact', 'rimTap', 'lockShields', 'wardensCounter', 'temperedBulwark', 'ironRim',
  'advanceBehindSteel', 'counterpoise', 'gatebreakerVow', 'temperedCarapace', 'citadelReversal',
] as const;

export const GUARD_EXPANSION_CONQUEST_VERSION = 178;
export const GUARD_EXPANSION_ENDLESS_VERSION = 45;
export const GUARD_EXPANSION_RANKED_DAILY_START = '2026-12-09';

const ids: ReadonlySet<string> = new Set(GUARD_EXPANSION_CARD_IDS);
export const isGuardExpansionCard = (id: string) => ids.has(id);
export const hasGuardExpansionForDaily = (day: string | undefined): boolean =>
  isDailyKey(day) && day >= GUARD_EXPANSION_RANKED_DAILY_START;

/** Ranked Daily uses the challenge day, not the date a player opens or restores it. */
export type GuardExpansionRun = {
  dailyKey?: string | undefined;
  conquestVersion?: number | undefined;
  rankedDaily?: unknown;
  currentEndlessGuardExpansion?: true | undefined;
};
export const hasRunGuardExpansion = (run: GuardExpansionRun): boolean =>
  run.rankedDaily ? hasGuardExpansionForDaily(run.dailyKey)
    : run.currentEndlessGuardExpansion === true || (run.conquestVersion ?? 0) >= GUARD_EXPANSION_CONQUEST_VERSION;
