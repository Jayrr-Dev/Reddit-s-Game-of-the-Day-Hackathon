import { hasAreaApproaches, type AreaBattle, type AreaSite } from './conquestAreas.ts';
import { areaTerrain } from './areaMap.ts';
import { equipmentValue } from './equipmentCatalog.ts';
import type { RunState } from './run.ts';
import type { Imbue } from './types.ts';
import type { CardId } from './cards.ts';

export const REST_STASH_CAPACITY = 5;
export const REST_MINIMUM_DECK = 20;
export const CAMPFIRE_HEAL_PERCENT = 35;
export const INN_HEAL_PERCENT = 50;
export const REST_AMBUSH_PERCENT = 20;
export const CAMPFIRE_ROOM = 44;
export const PILGRIM_HEARTH = 'vr-a034';
export const REST_AMULET_FIND_PERCENT = 20;

export type RestSiteStyle = 'campfire' | 'inn';
export type StashedCard = { id: CardId; imbues?: Imbue[] };

/** Optional trail campfires use the same availability on the map and in replay. */
export function outdoorCampfireAvailable(site: AreaSite, battles: readonly AreaBattle[], battle: number): boolean {
  return site.kind === 'field' && !hasAreaApproaches(site) && ['road', 'woods', 'peak'].includes(areaTerrain(site)) &&
    battle === battles.length - 1 && battles[battle]?.finish === 'elite';
}

/** The final wave of a named campaign boss always has a preparation stop. */
export function battleNeedsRest(battle: AreaBattle | undefined): boolean {
  return !!battle && (battle.finish === 'location-boss' || battle.finish === 'region-boss'
    || battle.finish === 'dragon-boss' || battle.finish === 'secret-boss');
}

/** Equipped recovery amulets add max-HP percentage points to this service only. */
export function restHealPercent(state: Pick<RunState, 'character'>, style: RestSiteStyle): number {
  const normal = style === 'inn' ? INN_HEAL_PERCENT : CAMPFIRE_HEAL_PERCENT;
  return Math.min(100, normal + equipmentValue(state.character.equipment, 'restHealPercent'));
}
