// --- CROSSING DISPLAY GEOMETRY ---
import type { AreaMapNode } from './areaMap.ts';
import { isSharedServiceRoom } from './mapShops.ts';
import { CAMPFIRE_ROOM } from './restSites.ts';
import { VAULT_CACHE_ID } from './vaultCaches.ts';

// The encounter occupies the deck; the shared far-bank approach precedes the fork.
const CROSSING = { center: 50, deckEncounter: 70, secondEncounter: 83, skirmish: 35, destination: 14, commonRoom: 18 } as const;

// --- BRIDGE DECK ---
/** The stone deck's half width in map percent (RiverBridgePlan draws it from x 367 to 433 of 800). */
export const BRIDGE_DECK_HALF_WIDTH = 4;

/** True when a pin stands on the bridge deck rather than out in the water. */
export function onBridgeDeck(node: AreaMapNode): boolean {
  return Math.abs(node.x - CROSSING.center) <= BRIDGE_DECK_HALF_WIDTH;
}

// --- RIVER DECLUTTER ---
/** Optional side stops of an encounter before the far bank would sit in the water, so the crossing drops them. */
function isRiverSideStop(node: AreaMapNode, farBankBattle: number): boolean {
  if (node.battle >= farBankBattle || node.kind === 'battle') return false;
  const sharedStop = node.id === VAULT_CACHE_ID || node.room === CAMPFIRE_ROOM || (node.room !== undefined && isSharedServiceRoom(node.room));
  return !sharedStop;
}

/** Projects existing IDs onto the bridge and solid far bank without changing route rules. */
export function bridgeMapNodes(all: readonly AreaMapNode[]): AreaMapNode[] {
  const farBankBattle = Math.max(...all.filter(node => node.kind === 'battle').map(node => node.battle));
  const nodes = all.filter(node => !isRiverSideStop(node, farBankBattle));
  const battles = nodes.filter(node => node.kind === 'battle');
  const common = nodes.filter(node => node.kind !== 'battle' && node.fork === undefined);
  return nodes.map(node => {
    if (node.kind === 'battle') return { ...node, x: CROSSING.center,
      y: battles.length === 1 ? CROSSING.deckEncounter : node.battle === 0 ? CROSSING.secondEncounter : CROSSING.deckEncounter - 13 };
    if (node.fork !== undefined) return { ...node, y: node.kind === 'skirmish' ? CROSSING.skirmish : CROSSING.destination };
    return { ...node, x: common.length === 1 ? CROSSING.center : 20 + common.indexOf(node) * 60 / (common.length - 1), y: CROSSING.commonRoom };
  });
}
