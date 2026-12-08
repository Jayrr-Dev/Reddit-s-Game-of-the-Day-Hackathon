// --- BOSS CITY MAPS ---
// Sam (2026-12-07): City Boss and Region Boss cities are about twice as big and
// scroll vertically. The route starts on open grass outside the walls, the fight
// at the city gate always has a Gate, and the streets inside mix Wall fights
// (always with one siege engine) and Barricade fights with the regular side fights.

// --- VERSION ---
/** Runs issued at this Conquest version or later get the expanded boss city map. */
export const BOSS_CITY_CONQUEST_VERSION = 121;

/**
 * Sam (2026-12-08): the Wall Breach holds the Wall in the Frontline, a waiting Officer
 * and a Tank in the Midline, and two siege engines (Ballista etc.) in the Backline.
 */
export const WALL_BREACH_GARRISON_CONQUEST_VERSION = 158;
/** Siege engines standing behind the Wall in a v158 Wall Breach. */
export const WALL_BREACH_SIEGE_ENGINES = 2;

// --- STREET FIGHTS ---
/** The main-path fights between the grassy approach and the boss, in map order. */
export const CITY_STREET_KINDS = ['gate', 'wall', 'blockage'] as const;
export type CityStreetKind = (typeof CITY_STREET_KINDS)[number];

/** Map labels for the street fights (the Blockage obstacle reads as a Barricade to players). */
export const CITY_STREET_LABELS: Readonly<Record<CityStreetKind, string>> = {
  gate: 'City Gate',
  wall: 'Wall Breach',
  blockage: 'Barricade',
};

/** Curio rooms behind each street fight; one of them is guarded by a side fight. */
export const STREET_ROOMS = 2;

// --- CITY GATE BUILDINGS ---
// Sam (2026-12-08): the two stops behind the City Gate are random town buildings, not Curios,
// so players can still reach an Inn, Blacksmith or Shop late in the run, away from the villages.
/** Runs issued at this Conquest version or later get buildings behind the City Gate. */
export const CITY_GATE_BUILDINGS_CONQUEST_VERSION = 156;

// --- BOARD ---
/** The board is this many screens tall and scrolls; every row below is a percent of the whole board. */
export const BOSS_CITY_BOARD_SCREENS = 2.6;

/** Row heights (percent of the tall board, top = 0). One street section is a fight row plus a Curio row. */
export const BOSS_CITY_ROWS = {
  exit: 3,
  bossCurios: 10,
  boss: 18,
  /** How far below the boss its Respite sits. */
  respiteGap: 8,
  /** First (topmost) street fight row; each earlier street sits one section lower. */
  lastStreet: 42,
  /** Distance from a street fight down to the next one. */
  section: 16,
  /** Distance from a street fight up to its Curio row. */
  curioRise: 8,
  /** The city wall runs across the board here; below it is open grass. */
  wall: 79,
  approachCurios: 85,
  approach: 93,
  entry: 97,
} as const;

/** Where the exit door stands at the top of the board. */
export const BOSS_CITY_EXIT = { x: 50, y: BOSS_CITY_ROWS.exit } as const;

/** Lane x positions (percent) for the approach routes, street Curios and boss Curios. */
export const BOSS_CITY_LANES = {
  approach: [27, 73],
  street: [22, 78],
  bossCurios: { 2: [24, 76], 3: [17, 50, 83] } as Readonly<Record<number, readonly number[]>>,
} as const;
