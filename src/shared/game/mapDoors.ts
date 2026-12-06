import type { AreaTerrain } from './areaMap.ts';

// --- NEXT FIGHT DOOR ---
/**
 * Whether the "next battle" passage opens from the next Encounter stop itself.
 * Outside villages it always does, so the map never draws a separate "Next battle"
 * door beside that Encounter. Villages keep their gate door for the Village Patrol.
 */
export function nextFightOpensFromStop(terrain: AreaTerrain, doorKind: 'enter' | 'next' | 'exit' | undefined, hasNextEncounter: boolean): boolean {
  return terrain !== 'village' && doorKind === 'next' && hasNextEncounter;
}
