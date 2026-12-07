// --- CITY OBSTACLES ---
// Sam (2026-12-06): Walls, Gates and Blockages. They stand pinned in the
// Frontline, never act, and only shelter the units behind them. The villain
// can break them. They only appear in city fights, with HP that grows with
// the region.

// --- VERSION ---
/** Runs issued at this Conquest version or later meet obstacles in city fights. */
export const CITY_OBSTACLES_CONQUEST_VERSION = 97;

// --- KINDS ---
export const CITY_OBSTACLE_IDS = ['gate', 'blockage', 'wall'] as const;
/** Obstacles that span the whole Frontline, so they always stand alone (Sam: the Gate works like the Wall). */
export const FULL_WIDTH_OBSTACLE_IDS = ['gate', 'wall'] as const;
/** From this Story version a Gate street fight brings a siege engine, like a Wall fight. */
export const GATE_SIEGE_CONQUEST_VERSION = 150;
export type CityObstacleId = (typeof CITY_OBSTACLE_IDS)[number];

// --- DURABILITY ---
/**
 * Gilded Lowlands HP: the region's tank (Shieldmaiden, 20 HP) times
 * 1.0 for a Gate, 1.3 for a Blockage and 1.7 for a Wall. Other regions
 * grow it as much as their grunts' average HP grew (see obstacles.ts).
 */
export const OBSTACLE_BASE_HP: Readonly<Record<CityObstacleId, number>> = { gate: 20, blockage: 26, wall: 34 };

// --- PLACEMENT ---
/** Percent of ordinary city fights that put obstacles in front of the defenders. */
export const CITY_OBSTACLE_PERCENT = 70;
/** Most obstacles in one fight: from this region index on, a second one can stand. */
export const SECOND_OBSTACLE_REGION = 3;
/** Percent chance of a second obstacle once SECOND_OBSTACLE_REGION is reached. */
export const SECOND_OBSTACLE_PERCENT = 40;
