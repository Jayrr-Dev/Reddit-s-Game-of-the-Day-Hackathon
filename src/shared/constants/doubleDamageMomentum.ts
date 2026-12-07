// ===================================================================
// DOUBLE DAMAGE MOMENTUM
// Sam (2026-12-07): "Momentum: Double Damage" (Demonlord's Assault)
// doubles ALL damage, of every card type, while Momentum lasts, on top
// of Momentum's own Melee bonus (x1.5 becomes x3). It ends when Momentum
// ends: spent by a Melee card or lost at end of turn. Older runs replay
// the old flat x2 on the next Melee hit.
// Import-free so conquestAreas can read it without an import cycle.
// ===================================================================
export const DOUBLE_DAMAGE_CONQUEST_VERSION = 138;
export const DOUBLE_DAMAGE_ENDLESS_VERSION = 23;
/** All damage is multiplied by this while Double Damage Momentum lasts. */
export const DOUBLE_DAMAGE_FACTOR = 2;
