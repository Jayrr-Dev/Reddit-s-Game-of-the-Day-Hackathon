// ===================================================================
// RUN REWARD SEEDS
// Every Story run on a post shares that post's day key, so seeding
// Spoils of War and Curios from the day key alone gave every new run the
// same offers (Sam, 2026-12-07). From this Conquest version those rolls
// also mix in the run's own server id. Older runs keep their old seeds,
// so their saved logs still replay the same.
// ===================================================================
export const RUN_REWARD_SEEDS_CONQUEST_VERSION = 127;
