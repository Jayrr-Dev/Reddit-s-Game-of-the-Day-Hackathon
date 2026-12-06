import { areaTerrain, type AreaMapNode } from './areaMap.ts';
import { STORY_POLISH_CONQUEST_VERSION, VAULT_CACHE_CONQUEST_VERSION, type AreaBattle, type AreaSite } from './conquestAreas.ts';

export const VAULT_CACHE_ROOM = 42;
export const VAULT_CACHE_ID = 'main-card-cache';
export const VAULT_CACHE_GOAL = 3;

export function mainRouteVaultCache(site: AreaSite, battles: readonly AreaBattle[], stop: number, version?: number): AreaMapNode | undefined {
  if ((version ?? 0) < VAULT_CACHE_CONQUEST_VERSION || stop < 1 || stop > VAULT_CACHE_GOAL ||
      !battles.length || site.kind === 'secret' || site.kind === 'capital') return undefined;
  const village = areaTerrain(site) === 'village';
  return { id:VAULT_CACHE_ID, kind:'curio', label:(version ?? 0) >= STORY_POLISH_CONQUEST_VERSION ? 'Curio' : 'Card cache', room:VAULT_CACHE_ROOM,
    battle:battles.length - 1, x:village ? 64 : 67, y:village ? 9 : 31,
    destination:{title:(version ?? 0) >= STORY_POLISH_CONQUEST_VERSION ? 'Card Cache' : 'Card cache',detail:(version ?? 0) >= STORY_POLISH_CONQUEST_VERSION ? 'The gold seal breaks at a touch. Someone meant to come back for this.' : 'A card waits inside a gold-marked cache.',reward:'horde'} };
}
