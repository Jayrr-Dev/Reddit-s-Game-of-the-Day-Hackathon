// ===================================================================
// HELD CONSUMABLES
// Sam (2026-12-07): potion and food Utility cards print Hold, so they
// stay in hand at end of turn. Runs issued before these versions replay
// without it, so their saved logs stay valid.
// Import-free so conquestAreas can read it without an import cycle.
// ===================================================================
export const HELD_CONSUMABLES_CONQUEST_VERSION = 140;
export const HELD_CONSUMABLES_ENDLESS_VERSION = 25;
