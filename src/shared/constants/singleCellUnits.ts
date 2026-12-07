// ===================================================================
// SINGLE-CELL UNITS
// Sam (2026-12-07): every unit fills one cell on the field except
// bosses, which keep their own footprint. Officers, Elites, siege
// engines and wide grunts all shrink to 1. Field obstacles (the city
// Wall) are terrain, not units, and keep their width. Older runs keep
// the wide footprints so their replays place units the same way.
// Import-free so endless.ts and run.ts can read it without an import cycle.
// ===================================================================
export const SINGLE_CELL_UNITS_CONQUEST_VERSION = 142;
/** The Daily Run's battle version that adopts single-cell units. */
export const SINGLE_CELL_UNITS_ENDLESS_VERSION = 29;
