import { nextInt, type RngState } from './rng.ts';

export const MAP_VISITS_CONQUEST_VERSION = 13;

export const MAP_VISIT_LABELS = {
  boss: 'Boss Fight', fight: 'Fight', curio: 'Curio', shop: 'Shop', building: 'Building', rest: 'Rest Site', respite: 'Respite', unknown: 'Unknown',
} as const;
export type MapVisitKind = keyof typeof MAP_VISIT_LABELS;
/** The rest stop right before a boss is a Respite (Sam, 2026-12-06): same rest behaviour, own name and icon. */
export const BOSS_REST_LABEL = MAP_VISIT_LABELS.respite;

// --- MILE MARKER ---
/** A Mile Marker lets the player pick one event out of this many rarity rolls. */
export const MILE_MARKER_EVENT_CHOICES = 3;
export const MILE_MARKER_DRAFT_CONQUEST_VERSION = 51;

/** Story fights have three non-overlapping difficulty bands. */
export function storyFightTier(waves: number): string {
  return waves > 10 ? 'Grand Battle' : waves > 5 ? 'Regimental' : 'Skirmish';
}

/** Deterministic wave counts within the map encounter's selected band. */
export function storyFightWaves(seed: RngState, band: 'short' | 'medium' | 'long', warmup: boolean): number {
  if (warmup) return 1 + nextInt(seed, 3)[0];
  if (band === 'long') return 11 + nextInt(seed, 5)[0];
  if (band === 'medium') return 6 + nextInt(seed, 5)[0];
  return 3 + nextInt(seed, 3)[0];
}
