// ===================================================================
// FEATURE FLAGS
// Switches for whole features still being playtested. Flip one here
// and the engine, the UI and the server all follow (they share this
// file). Keep each flag's reach listed so turning it off is safe.
// Code reads a flag when it runs (never at import), so a test can turn
// one on for its own file.
// ===================================================================

export const FEATURES = {
  /**
   * THREE-ROW FIELD: Backline (the Horizon) behind the Frontline and Midline, with
   * Out of Range misses, Longrange (keyword, Eagle Eye, the Ballista's
   * passive), hordes marching in from Backline and Charge closing 1
   * line. Off: the field is 2 rows deep, as before (Out of Range never comes up, Longrange is not
   * printed or offered). On for the playtest (Sam, 2026-11-24).
   */
  threeRowField: true,
  /** Show the keyword badge cloud on deckset previews in Illusion Training. */
  decksetKeywordBadges: false,
  /** Admin only: estimated power of the current build beside the Lv plate in combat (Sam, 2026-12-07). */
  adminBuildPower: true,
  /** ENDLESS RUN: show and allow the Endless Run mode (Sam, 2026-12-08). Off hides its menu button and leaderboard tab. Admins can override it live in Developer Tools. */
  endlessRun: true,
  /**
   * RANKED DAILY RUN: the "Daily Run" button above Story Mode (Sam, 2026-12-08). One ranked
   * Story run per day from a shared thematic draft. On: only this run places on the leaderboard
   * and Story Mode becomes practice. Off: hides the button and Story ranks as before.
   */
  rankedDaily: true,
  /** DAILY DECKSET INFO: the (i) button on Daily Run deckset tiles that lists the deckset's cards (Sam hid it, 2026-12-08). */
  dailyDecksetInfo: false,
};

// --- MODE NAMES ---
/** The seeded daily mode's player-facing name (renamed from Daily Run, Sam 2026-12-08). Internal keys stay "daily". */
export const dailyModeName = (): string => 'Endless Run';

/** The ranked daily mode's player-facing name (Sam, 2026-12-08). */
export const rankedDailyModeName = (): string => 'Daily Run';

/** STORY MODE NAME: player-facing label for Story mode (Sam, 2026-12-08: "Campaign"). Internal ids stay "story". */
export const storyModeName = (): string => 'Campaign';
/** True while the ranked Daily Run is the leaderboard mode. */
export const rankedDailyOn = (): boolean => FEATURES.rankedDaily;

// --- RUNTIME FLAGS ---
// Defaults for flags shared across players. Admins can override these in Developer Tools.
export const DEFAULT_CONQUEST_ENABLED = false;
export const PLAYER_VIEW_HEADER = 'x-villain-player-view';

/** The opt-down header can suppress permissions, but never confer them. */
export const isPlayerViewRequest = (header: string | undefined): boolean => header === '1';

/** Story Mode stays available to admins while the public entry is locked. */
export const canAccessStoryMode = (publicEnabled: boolean, isAdmin?: boolean): boolean =>
  publicEnabled || isAdmin === true;

export type ConquestFlag = { conquestEnabled: boolean };

/** Validates the public Story Mode checkbox payload at the API boundary. */
export const isConquestFlag = (value: unknown): value is ConquestFlag =>
  typeof value === 'object' && value !== null &&
  'conquestEnabled' in value && typeof value.conquestEnabled === 'boolean';

export type EndlessRunFlag = { endlessRun: boolean };

/** Validates the Endless Run checkbox payload at the API boundary. */
export const isEndlessRunFlag = (value: unknown): value is EndlessRunFlag =>
  typeof value === 'object' && value !== null &&
  'endlessRun' in value && typeof value.endlessRun === 'boolean';

// --- WHAT EACH FLAG GATES ---
/** True while Longrange (keyword and passive) is in play. */
export const isLongRangeOn = (): boolean => FEATURES.threeRowField;
