// ===================================================================
// RANGER REWORK
// From this Conquest version the Ranger (lysa) no longer marks the
// villain with Snare. Snare Hones the Ranger itself instead (its own
// Range damage buff), and the Ranger gains the Swift passive: one extra
// move each enemy turn (Sam, 2026-12-07). Older runs keep the old kit.
// ===================================================================
export const RANGER_REWORK_CONQUEST_VERSION = 126;
export const RANGER_SINGLE_ACTION_CONQUEST_VERSION = 132;
/** Conquest v155 (Sam, 2026-12-08): the Ranger Officer gets its Swift passive (+1 move) back. */
export const RANGER_SWIFT_RETURN_CONQUEST_VERSION = 155;

/** True when a run's Ranger keeps Swift: runs before v132 and runs from v155 on. */
export const rangerHasSwift = (conquestVersion: number): boolean =>
  conquestVersion < RANGER_SINGLE_ACTION_CONQUEST_VERSION || conquestVersion >= RANGER_SWIFT_RETURN_CONQUEST_VERSION;

/** Hone from the Ranger's opening Snare: matches the old mark's +2 per Range hit. */
export const RANGER_OPENING_HONE = 2;
/** Hone from each rotation Snare. Lower, because it repeats and Hone lasts the fight. */
export const RANGER_ROTATION_HONE = 1;
