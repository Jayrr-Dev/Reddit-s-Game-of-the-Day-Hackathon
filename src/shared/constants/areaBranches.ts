// --- LOCAL FORK LAYOUT ---
export const AREA_BRANCH_LAYOUT = {
  left: 22, right: 78, center: 50, offsetStep: 4, offsetVariants: 3,
  singleRow: 48, openingRow: 63, finalRow: 16, fixedSingleRow: 19, fixedSpacing: 15,
} as const;

// --- FORK CONTENTS ---
/** Percent of forks that still offer a Card Cache; the rest offer a second free event. */
export const CACHE_FORK_PERCENT = 30;
