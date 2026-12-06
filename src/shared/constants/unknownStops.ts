// --- UNKNOWN MAP STOPS ---
/**
 * Percent chance that an eligible map stop hides behind an Unknown ("?") pin until the player enters it.
 * Curios hide most often and places to rest least often, so an Unknown is usually a Curio (as in
 * Slay the Spire) but can turn out to be any stop the map has: a fight, a shop, a Rest Site or a building.
 */
export const UNKNOWN_STOP_PERCENT = {
  curio: 30,
  fight: 20,
  shop: 15,
  rest: 15,
  building: 15,
} as const;
export type UnknownStopKind = keyof typeof UNKNOWN_STOP_PERCENT;
