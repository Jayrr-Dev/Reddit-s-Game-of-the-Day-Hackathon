import type { AreaBattle, AreaSite } from './conquestAreas.ts';

type CityBattleProgress = Readonly<{ site: AreaSite; battles: readonly AreaBattle[]; battle: number }>;
export type CityBattleStage = 'approach' | 'gate' | 'street' | 'interior';

/** Two interior defenses are rolled in either order; depth follows the route, not the obstacle. */
export function cityBattleStageOf(area: CityBattleProgress | undefined): CityBattleStage | undefined {
  if (!area || (area.site.kind !== 'city' && area.site.kind !== 'capital')) return undefined;
  const gate = area.battles.findIndex(battle => battle.street === 'gate');
  const active = area.battles[area.battle];
  if (gate < 0 || !active || active.finish !== 'elite') return undefined;
  if (area.battle < gate && !active.street) return 'approach';
  if (active.street === 'gate') return 'gate';
  if (area.battle < gate || (active.street !== 'wall' && active.street !== 'blockage')) return undefined;
  const alreadyInside = area.battles.slice(gate + 1, area.battle).some(
    battle => battle.street === 'wall' || battle.street === 'blockage');
  return alreadyInside ? 'interior' : 'street';
}

/** Stable key from the authored site name, never from its display alias or character. */
export function cityInteriorStem(siteName: string): string {
  return 'city-interior-' + siteName.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '')
    .replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
