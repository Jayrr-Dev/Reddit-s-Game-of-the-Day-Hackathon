// --- MAP BACK NAVIGATION ---
// One source of truth for the HUD back arrow on the run maps. Both the route
// screen (ConquestPrelude) and the area camp (VillainRunGame) read from here,
// so the arrow always climbs area -> region -> world -> main menu and never loops.

// --- TYPES ---
/** Which map level the player is looking at. */
export type MapLevel = 'area' | 'region' | 'world';
/** Where the back arrow leads from a map level. */
export type MapBackTarget = 'region' | 'world' | 'main-menu';

// --- DATA ---
const MAP_BACK_STEPS: Record<MapLevel, { to: MapBackTarget; label: string }> = {
  area: { to: 'region', label: 'Back to region' },
  region: { to: 'world', label: 'Back to world map' },
  world: { to: 'main-menu', label: 'Back to main menu' },
};

// --- FUNCTIONS ---
/** Returns the next level up (and its button label) for the map back arrow. */
export const mapBackStep = (level: MapLevel) => MAP_BACK_STEPS[level];
