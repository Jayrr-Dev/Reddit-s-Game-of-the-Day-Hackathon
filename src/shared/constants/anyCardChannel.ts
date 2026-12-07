// ===================================================================
// ANY-CARD CHANNEL WAX
// Sam (2026-12-07): the Channel waxes (Patient, Gathering, Eclipse)
// go on any card that deals damage, not just instant Magic spells,
// and grow its damage by the usual Channel scaling. Runs issued
// before this version keep the Magic-only fit, so random Blacksmith
// picks (box, forge) replay the same.
// Import-free so conquestAreas can read it without an import cycle.
// ===================================================================
export const ANY_CARD_CHANNEL_CONQUEST_VERSION = 141;
