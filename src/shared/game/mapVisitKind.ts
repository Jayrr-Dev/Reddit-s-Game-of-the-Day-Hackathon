import type { AreaMapNode } from './areaMap.ts';
import type { AreaBattle } from './conquestAreas.ts';
import { REGIONAL_INN_ROOM } from './mapShops.ts';
import type { MapVisitKind } from './mapVisits.ts';
import { battleNeedsRest, CAMPFIRE_ROOM } from './restSites.ts';

// --- MAP VISIT KIND ---
/**
 * The visit category a map stop shows (legend, pin art, preview copy).
 * Fights are checked first: a lane-guard Skirmish copies the room number of the stop it guards,
 * so a Skirmish in front of a Rest Site must not read as a Rest Site.
 */
export function visitKind(node: AreaMapNode, battles: readonly AreaBattle[]): Exclude<MapVisitKind, 'respite'> {
  if (node.kind === 'skirmish') return 'fight';
  if (node.label === 'Shop') return 'shop';
  if (node.id.startsWith('boss-rest-') || node.room === CAMPFIRE_ROOM || node.room === REGIONAL_INN_ROOM || (node.kind === 'building' && node.room === 0)) return 'rest';
  if (node.kind === 'battle') return node.approach === undefined && battleNeedsRest(battles[node.battle]) ? 'boss' : 'fight';
  return node.kind;
}

/** The pin and legend category: the pre-boss rest stop behaves like a Rest Site but shows as a Respite. */
export function pinVisitKind(node: AreaMapNode, battles: readonly AreaBattle[]): MapVisitKind {
  return node.id.startsWith('boss-rest-') ? 'respite' : visitKind(node, battles);
}
