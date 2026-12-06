import { areaTerrain, type AreaMapNode } from './areaMap.ts';
import { ROLLED_MAIN_CURIO_CONQUEST_VERSION, STORY_POLISH_CONQUEST_VERSION, VAULT_CACHE_CONQUEST_VERSION, type AreaBattle, type AreaSite } from './conquestAreas.ts';
import type { AreaBranchSeed } from './areaBranches.ts';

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

// --- FIXED CACHE RULE ---
/** True when a run of this Conquest version still opens the fixed Card Cache at the main-path Curio (before v77). */
export function isFixedMainCacheRun(runVersion: number | undefined): boolean {
  return (runVersion ?? 0) < ROLLED_MAIN_CURIO_CONQUEST_VERSION;
}

/**
 * True when the map should show the fixed Card Cache scene for this room.
 * Entered areas freeze their fork rules (seed.version) at v53, so this reads the run's own version (rulesVersion).
 */
export function opensFixedMainCache(seed: AreaBranchSeed | undefined, room: number | undefined): boolean {
  return room === VAULT_CACHE_ROOM && isFixedMainCacheRun(seed?.rulesVersion ?? seed?.version);
}

// --- VAULT KEY NOTICE ---
type VaultKeyProgress = { conquestVersion?: number; secretProgress?: { vaultCacheStops?: readonly number[] } };

/**
 * True when this step completed the Vault Key in a rolled main-path Curio run (v77+).
 * Those Curios can turn into a fight, shop or draft, so the key is counted silently in the reducer;
 * the client uses this to announce it. Fixed Card Cache runs show the key in the cache scene instead.
 */
export function vaultKeyJustFound(before: VaultKeyProgress, after: VaultKeyProgress): boolean {
  const had = before.secretProgress?.vaultCacheStops?.length ?? 0;
  const has = after.secretProgress?.vaultCacheStops?.length ?? 0;
  return had < VAULT_CACHE_GOAL && has >= VAULT_CACHE_GOAL && !isFixedMainCacheRun(after.conquestVersion);
}
