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
  /** Player-facing name of the seeded daily mode: "Endless Run" when on, "Daily Run" when off (Sam, 2026-12-08). Internal keys stay "daily". */
  endlessRunName: true,
};

// --- MODE NAMES ---
/** The daily mode's player-facing name; every UI string reads it here so the flag flips them all. */
export const dailyModeName = (): string => (FEATURES.endlessRunName ? 'Endless Run' : 'Daily Run');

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

export type EndlessNameFlag = { endlessRunName: boolean };

/** Validates the mode-name checkbox payload at the API boundary. */
export const isEndlessNameFlag = (value: unknown): value is EndlessNameFlag =>
  typeof value === 'object' && value !== null &&
  'endlessRunName' in value && typeof value.endlessRunName === 'boolean';

// --- WHAT EACH FLAG GATES ---
/** True while Longrange (keyword and passive) is in play. */
export const isLongRangeOn = (): boolean => FEATURES.threeRowField;
