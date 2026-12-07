// ===================================================================
// DAILY EXPLORE EVENTS
// Sam (2026-12-07): Explore at a Daily Run Respite can find a Story
// event from any biome. Daily runs issued before this version replay
// without it, so their saved logs stay valid.
// Import-free so endless.ts and run.ts can read it without an import cycle.
// ===================================================================
export const EXPLORE_EVENTS_ENDLESS_VERSION = 27;
/** The event pool is frozen at the Story events that existed at this Conquest version, so new events never change an old Daily log. */
export const EXPLORE_EVENTS_POOL_CONQUEST_VERSION = 140;

// --- RISING FIND ODDS ---
/** Chance in percent that the first Explore finds an event. */
export const EXPLORE_EVENT_BASE_PERCENT = 40;
/** Percent added for each Explore in a row that found nothing; it resets once an event is found. */
export const EXPLORE_EVENT_STEP_PERCENT = 20;
