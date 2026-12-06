import { WORLD_CAPACITY_CONQUEST_VERSION } from './conquestAreas.ts';
import { BASE_STASH_CAPACITY, stashSlotsForTier } from './capacityUpgrades.ts';
import { capacityTierInRun } from './capacityQuests.ts';
import type { AreaBattle, AreaSite } from './conquestAreas.ts';
import { areaTerrain } from './areaMap.ts';
import { equipmentValue } from './equipmentCatalog.ts';
import type { RunState } from './run.ts';
import type { Imbue } from './types.ts';
import type { CardId } from './cards.ts';

export const REST_STASH_CAPACITY = 5;
export const REST_MINIMUM_DECK = 20;
export const restStashCapacity = (run: RunState) => (run.conquestVersion ?? 0) < WORLD_CAPACITY_CONQUEST_VERSION
  ? REST_STASH_CAPACITY : stashSlotsForTier(capacityTierInRun(run, 'stash')) * (run.startingStashBoon ? 2 : 1);
export const restStashDeckFloor = (run: RunState) => (run.conquestVersion ?? 0) < WORLD_CAPACITY_CONQUEST_VERSION ? REST_MINIMUM_DECK : 1;
export { BASE_STASH_CAPACITY };
export const CAMPFIRE_HEAL_PERCENT = 33;
export const CAMPFIRE_FLAVOR = 'Embers glow beneath the ash.';
export const CAMPFIRE_EXPLORE_FLAVOR = 'Listen past the edge of the firelight.';
export const INN_HEAL_PERCENT = 50;
export const INN_ARRIVAL_FLAVOR = 'A fire burns inside the wayside inn. You disguise yourself to avoid recognition.';
export const INN_RESTED_FLAVOR = 'You wake to a low fire. The ache has eased, and for once you feel ready for the road.';
export const INN_OPTION_DETAILS = {
  explore: 'Follow the low voices past the hearth.',
  drink: 'Listen for rumors at the bar.',
  stash: 'Set cards aside until the next rest.',
} as const;
export const REST_AMBUSH_PERCENT = 20;
/** Share of non-ambush explores that find an item even when an event is available (v83+). */
export const REST_ITEM_FIND_PERCENT = 30;
export const CAMPFIRE_ROOM = 44;
export const PILGRIM_HEARTH = 'vr-a034';
export const REST_AMULET_FIND_PERCENT = 20;

export type RestSiteStyle = 'campfire' | 'inn';
export type StashedCard = { id: CardId; imbues?: Imbue[]; giftedRunOnly?: true; albumUtilitySlot?: number };

/** A shared rest follows encounter one, or the patrol if a village offers an earlier inn. */
export function sharedRestBattle(site: AreaSite, battles: readonly AreaBattle[]): number | undefined {
  if (!battles.length || site.kind === 'secret' || battles.some(battleNeedsRest)
      || battles.some(battle => battle.finish === 'endless-boss')) return undefined;
  if (areaTerrain(site) !== 'village') return 0;
  // A single-encounter village has no lane lock, so its own inn always suffices.
  return battles.length === 1 ? undefined : battles.length - 1;
}

/** The final wave of a named campaign boss always has a preparation stop. */
export function battleNeedsRest(battle: AreaBattle | undefined): boolean {
  return !!battle && (battle.finish === 'location-boss' || battle.finish === 'region-boss'
    || battle.finish === 'dragon-boss' || battle.finish === 'secret-boss');
}

/** A single-wave boss opens its Rest Site the moment you face it; longer boss fights rest after the escorts. */
export function bossRestOpensFirst(battle: AreaBattle | undefined): boolean {
  return battleNeedsRest(battle) && battle!.waves.length === 1;
}

/** Equipped recovery amulets add max-HP percentage points to this service only. */
export function restHealPercent(state: Pick<RunState, 'character'>, style: RestSiteStyle): number {
  const normal = style === 'inn' ? INN_HEAL_PERCENT : CAMPFIRE_HEAL_PERCENT;
  return Math.min(100, normal + equipmentValue(state.character.equipment, 'restHealPercent'));
}
