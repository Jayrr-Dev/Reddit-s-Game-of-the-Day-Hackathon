import { hasArtusLeoWards, hasArtusEarlyLeo, hasArtusMidline, hasArtusSupport } from './artusSupport.ts';
import { hasAttackShock, hasMovementShockShed } from './movementShock.ts';
import { hasParryDecay } from './parryDecay.ts';
import { defersLastingRecycle } from './lastingRecycle.ts';
import { hasRioSkiesSeals, hasRioMidlinePhase, hasRioWatchtowerKit } from './rioAir.ts';
import { hasUnifiedAloft } from './unifiedAloft.ts';
import { rankedDailyBoonStats } from './rankedDailyBoons.ts';
import { rankedDailyRewardExclusions, isAtRunStart, isDailyCity, isFinalRegion, isOneRegionDaily, isRankedDailyDeck, isRankedDailyDeckShape, rankedDailyXp, shrinkToRegionOne, type RankedDaily } from './rankedDailyRules.ts';
import { SINGLE_CELL_UNITS_CONQUEST_VERSION } from '../constants/singleCellUnits.ts';
import { PALADIN_OFFICER_CONQUEST_VERSION } from '../constants/paladinOfficer.ts';
import { OFFICER_CURVE_CONQUEST_VERSION } from '../constants/officerCurve.ts';
import { SLOW_OFFICER_GROWTH_CONQUEST_VERSION, SLOW_TIER_GROWTH_CONQUEST_VERSION, STEADY_GROWTH_178_CONQUEST_VERSION } from '../constants/tierGrowth.ts';
import { YULAEL_BLEED_CONQUEST_VERSION, YULAEL_CONCENTRATE_CONQUEST_VERSION, YULAEL_STRIKE_TUNING_CONQUEST_VERSION, YULAEL_LAST_STAND_CONQUEST_VERSION, YULAEL_BOSS_ID } from './angelknightYulael.ts';
import { BOSS_CARD_REROLLS_CONQUEST_VERSION, campaignBossHome, REGION_ARRIVAL_HEAL_CONQUEST_VERSION } from './conquestAreas.ts';
import { SKIRMISH_SPOILS_CONQUEST_VERSION } from '../constants/skirmishSpoils.ts';
import { RANGER_REWORK_CONQUEST_VERSION, rangerHasSwift } from '../constants/rangerRework.ts';
import { rewardSeedKey } from './runRewardSeeds.ts';
import { cityBlessingSlots, cityGodlyBlessingOf, godlyFightReward, type CityBlessing } from './cityGodlyBlessing.ts';
import { blessLineup, type GodlyBlessingTier } from './godlyBlessing.ts';
import { NO_SIEGE_PULL_CONQUEST_VERSION } from './siegePullRules.ts';
import { APPROVED_ROSTER_CONQUEST_VERSION } from './approvedRosterVersion.ts';
import { FEWER_SIN_WARES_CONQUEST_VERSION, VITAL_BOONS_CONQUEST_VERSION, ARMOR_THREE_QUARTERS_CONQUEST_VERSION, STAG_ARMOR_BREAK_CONQUEST_VERSION, ARMOR_BREAK_CONQUEST_VERSION, FIRST_WAVE_HOME_CONQUEST_VERSION, STATUS_AMULETS_CONQUEST_VERSION, REST_FINDS_CONQUEST_VERSION, RUN_WIDE_USES_CONQUEST_VERSION, STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION, WAVE_TURN_CONQUEST_VERSION } from './conquestAreas.ts';
import { consumeStoryCurioOpeningGuardRevive, storyCurioOpeningGuardReviveSource, finishStoryCurioFight, grantStoryCurioModifier, grantStoryCurioOpeningGuard, grantStoryCurioOpeningRush, snapshotStoryCurioFight, storyCurioModifierInRegion, storyCurioOpeningGuardAmount, type StoryCurioModifierDuration, type StoryCurioModifierStat, type StoryCurioTimedModifiers } from './storyCurioTimedModifiers.ts';
import { MAX_STASH_CAPACITY } from './capacityUpgrades.ts';
import { MIRROR_REBIRTH_POOL } from './storyCurioPriceOfGoingBack.ts';
import { cardHasKeyword } from './imbue.ts';
import { remapCurioDrawOrder } from './storyCurioDrawOrder.ts';
import { canGrantCurioEquipmentSalvage, resolveCurioEquipmentSalvage, storyCurioEquipmentStakeChoices, fixedCurioEquipment, rollColossusAmulet, randomStoryCurioLegendaryEquipment, selectedCurioRareRing, selectedCurioPellaRing, storyCurioLegendaryEquipmentOffers, storyCurioPellaRingOffers, storyCurioRareRingOffers, type CurioEquipmentOfferIndex } from './storyCurioEquipment.ts';
import { envyCurseFamilies, gluttonyFeastJewelry, greedBuyoutGold } from './storyCurioSinTrades.ts';
import { curioRiskWeightTotal, hasValidCurioRiskWeights, pickCurioRiskOutcome } from './storyCurioRisk.ts';
import { assignRangedHome } from './battlefield.ts';
import { resolveEnvyQuest, type EnvyQuestProgress } from './envyQuest.ts';
import { resolveRedTrail, type RedTrailProgress } from './redTrail.ts';
import { WRATH_DIALOGUE } from './wrathDialogue.ts';
import { type CapacityTiers, type CapacityUpgradeId } from './capacityUpgrades.ts';
import { FILTERED_CURIO_REWARDS_CONQUEST_VERSION } from './conquestAreas.ts';
import { curioSkillGenerationPool, isCurioSkillCard } from './storyCurioSkillCards.ts';
import { eligibleStoryCurioCardRewards, isStoryCurioAttackCard, pickStoryCurioCardRewards, storyCurioFilteredCardFilter, type StoryCurioCardFilter } from './storyCurioCardRewards.ts';
import { curioAlbumSelectedCopies, isCurioAlbumTransferAction, type CurioAlbumTransferAction } from './storyCurioAlbumTransfer.ts';
import { prepareCurioAlbumDeckRemoval, prepareCurioDeckDestruction, type CurioDeckCopy } from './storyCurioDeckOperations.ts';
import { CUPS_PRIZE, CUPS_STAKE, CUP_NAMES, THREE_CUPS_ID } from './storyCurioLuck.ts';
import { storyCurioFor, storyCurioChoices, storyCurioHpCost, type StoryCurioChoice } from './storyCurios.ts';
import { dailyEventChoices, rollDailyExploreEvent, type DailyEventChoice, type DailyExploreOdds } from './dailyExploreEvents.ts';
import { isCityBuildingRoom } from './bossCity.ts';
import { resolveShrine, resolveShrineOffering, shrineOfferingBlessing, shrineOfferingTier, SHRINE_BLESSED_FIGHTS, SHRINE_DAMAGE_BONUS, type ShrineOfferingBlessingId, type ShrineOfferingTierId } from './shrineBlessing.ts';
import { capacityQuestVisit, resolveCapacityQuest } from './capacityQuests.ts';
import { CURIO_COOLDOWN_CONQUEST_VERSION, MATCH_GIRL_CONQUEST_VERSION, HOLLOW_WATCH_CONQUEST_VERSION, BLACKSMITH_EVENT_CONQUEST_VERSION, GUARANTEED_INN_DRINK_CONQUEST_VERSION, INN_DRINK_CONQUEST_VERSION, RUN_GEAR_QUEST_CONQUEST_VERSION, CAPACITY_GOALS_CONQUEST_VERSION, WORLD_CAPACITY_CONQUEST_VERSION, HELL_RETURN_CONQUEST_VERSION, TOME_SHOPS_CONQUEST_VERSION, REGIONAL_SPOILS_CONQUEST_VERSION, ROAMING_SLOTH_CONQUEST_VERSION, DAWNFIRE_PRIDE_CONQUEST_VERSION, RED_TRAIL_CONQUEST_VERSION, EVENT_RARITY_CONQUEST_VERSION, LEGENDARY_GIFT_DRAW_CONQUEST_VERSION, RARE_PITY_CONQUEST_VERSION, CURIO_AMBUSH_CONQUEST_VERSION } from './conquestAreas.ts';
import { legendaryGiftDrawPenalty, legendaryGiftTollOf, legendaryTollStats, isRegionLegendaryToll, type LegendaryTollOf, LEGENDARY_TOLL_DAMAGE, LEGENDARY_TOLL_MAX_HP_PERCENT, LEGENDARY_TOLL_MODIFIER, LEGENDARY_TOLL_WEAK_FIGHTS, LEGENDARY_TOLL_WEAK_PERCENT, type LegendaryGiftToll } from './hellArtifacts.ts';
import { ENERGY_ACCURACY_CONQUEST_VERSION, GILDED_BANDS_CONQUEST_VERSION, REGIONAL_MOVES_CONQUEST_VERSION } from './conquestAreas.ts';
import { tunedRegionFor } from './regionalEncounterBalance.ts';
import { hasReducedRioDive, hasRioHorizonDive } from './rioDive.ts';
import { hasRioChargeApproach } from './rioOpening.ts';
import { hasRioThundercry } from './rioThundercry.ts';
import { hasLightningAspect } from './lightningAspect.ts';
import { hasLingeringRioLightning, hasRioAirKit, hasRioAloftLightning } from './rioAir.ts';
import { hasTyrellSwordsman } from './tyrell.ts';
import { hasReveredSovereign } from './reveredSovereign.ts';
import { hasRioDistantOpening, hasRioMidlineAirOpening, hasRioMidlineFlight } from './rioOpening.ts';
import { GUARD_EXPANSION_CARD_IDS, hasRunGuardExpansion, isGuardExpansionCard, type GuardExpansionRun } from './guardExpansionAvailability.ts';
import { ALL_CARD_IDS, CAMPAIGN_CARD_REGIONS, NEW_STORY_UTILITY_CARD_IDS, isCardId, isCardInPlay } from './cards.ts';
import { CAMPAIGN_REGION_NAMES } from './regionBalance.ts';
import { implementedEquipment } from './equipmentCatalog.ts';
import { isWellOffering, rollWishingWell, type WellOffering, type WellFortune } from './wishingWell.ts';
import { HEX_BOX, RESPEC_ITEM, type ItemId } from './items.ts';
import { runTomesLeft } from './runTomes.ts';
import { addRunSpoilsJewelry, type RunSpoilsJewelry } from './overburden.ts';
import { curioBagCanFitNewStack, canGrantCurioWorldItem, type CurioWorldItemFind, type CurioWorldItemGrant } from './storyCurioWorldItems.ts';
import { bonusShop, GUARANTEED_SHOP_ROOM, isSharedServiceRoom, mapSinMerchant, regionalService, roadsideSinMerchant, REGIONAL_INN_ROOM, REGIONAL_SMITH_ROOM } from './mapShops.ts';
import { isStarterName, knownStarter, starterDeck, starterNames, starterPool, validStarter, type StarterName } from './starters.ts';
import { planSkillPath, buySkill, isSkillPick, type SkillPick } from './skills.ts';
import { rollBossEquipment, type BossEquipmentId } from './bossEquipment.ts';
import { AZRAELS_REMEMBRANCE } from './equipmentCatalog.ts';
import { isMindStoneChoice, resolveMindStone, transformIronRing, type MindStoneChoice } from './mindStone.ts';
import { equipmentItem, equipmentValue } from './equipmentCatalog.ts';
import { gearMaxHpTradePercent, effectiveRunScornRank, scaleRunMaxHp, unscaleRunMaxHp, playerHpCap, progressionFromWins, syncProfileLevel, type ProfileLevelTotals, healingAmount, type RingProgress, allocateTrait, awardCharacterVictory, respecSkills, respecTraits, TRAITS, buildStats, createCharacter, discardItem, equipItem, isRingIndex, saveTraits, isTrait, isTraitRank, isTraitNode, isTraitPath, traitPathCap, type TraitPath, setTraitNode, setTraitPathRank, setTraitRank, traitHealth, syncCharacterCombat, type CharacterState, type TraitId, type EquipmentSlot } from './character.ts';
// ===================================================================
// RUN (THE CONQUEST)
// A whole day's run as one pure reducer: runReducer(state, action).
// The React client feeds player actions into it, and the server replays
// the same list of actions to verify the score, so the reducer must be
// deterministic and must ignore illegal actions instead of throwing.
//
// PHASES
//   route  -> pick one of the paths to the next stop
//   combat -> fight the horde (playCard / endTurn)
//   reward -> take one card or skip      (after a won fight)
//   grave  -> mourn (heal) or vow (+max HP)
//   altar  -> take one powerful card or skip
//   fallen -> the heroes stopped you; the run is over
// ===================================================================

import { cardsOfRarity, getCard, STARTER_DECK, type CardId } from './cards.ts';
import { runHellGiftOffers } from './hellGiftRoll.ts';
import { getRunArtifact, HELL_ARTIFACTS, hellGiftCards, hellGiftRewardBonuses, hellGiftSeed, hellGiftStats, hellRelicRule, isHellArtifact, type HellArtifactId, type RunArtifactId } from './hellArtifacts.ts';
import { INQUISITOR_KIT_CONQUEST_VERSION } from './regionUnits.ts';
import { CAPSTONE_COST_CONQUEST_VERSION, FORTIFY_CONQUEST_VERSION, VEILBREAKER_CONQUEST_VERSION, ANY_CARD_CHANNEL_CONQUEST_VERSION, HELD_CONSUMABLES_CONQUEST_VERSION, KEEPSAKE_ALL_CONQUEST_VERSION, DOUBLE_DAMAGE_CONQUEST_VERSION, PARRY_ROLL_CONQUEST_VERSION, CARD_TUNING_CONQUEST_VERSION, SCYTHE_EBB_CONQUEST_VERSION, ANGEL_HEART_TUNING_CONQUEST_VERSION, WHISPERBLADE_TUNING_CONQUEST_VERSION, FOLLOW_UP_TUNING_CONQUEST_VERSION, BASH_LEVELS_CONQUEST_VERSION, THIN_CUT_TUNING_CONQUEST_VERSION, RUSH_NIGHTSHADE_CONQUEST_VERSION, PAID_MOVES_CONQUEST_VERSION, CLASS_SPOILS_CONQUEST_VERSION, HYBRID_FORMATION_CONQUEST_VERSION, MOMENTUM_STACK_CONQUEST_VERSION, GREED_REWARDS_CONQUEST_VERSION, HELL_GIFTS_CONQUEST_VERSION, HELL_RELICS_CONQUEST_VERSION } from './conquestAreas.ts';
import { getHero, type HeroId } from './heroes.ts';
import { combatOutcome, createHeroUnit, drawCards, endTurn, finishPlayerTurn, openPlayerRound, playCard, skipWait, startCombat, SELF_TARGET_UID } from './combat.ts';
import { activeCopies, imbueBorrowedCopies, MIN_DECK_AFTER_DESTROY, rollBorrowedPowers, rollDailyPandora, type BorrowedPower, type BorrowedStats } from './borrowedPowers.ts';
import { applyDeckEdit, returnCopies, setAsideCopies } from './borrowedDeckEdits.ts';
import { addFixedGuard, combatantBonuses } from './combatant.ts';
import { formUp } from './battlefield.ts';
import { activateGolemIntercept, disarmTrap, fieldWithObjects } from './fieldObjects.ts';
import { TEN_CARD_STARTERS_CONQUEST_VERSION, SIEGE_CLOSE_KNOCKBACK_CONQUEST_VERSION, LEGENDARY_TOLL_CONQUEST_VERSION, RUN_LONG_TOLLS_CONQUEST_VERSION, REGION_MATCH_TOLL_CONQUEST_VERSION, ARCANE_CHARGE_CONQUEST_VERSION, EDGE_ARMS_CONQUEST_VERSION, SPECIFIC_ARMS_CONQUEST_VERSION, GREED_TOLL_CONQUEST_VERSION, BALANCED_TRAITS_CONQUEST_VERSION, ENDURANCE_HAND_CONQUEST_VERSION, ICE_SUMMON_HP_CONQUEST_VERSION, MAGIC_ICE_SUMMONS_CONQUEST_VERSION, FROST_SUMMONS_CONQUEST_VERSION, FROST_VULNERABILITY_CONQUEST_VERSION, ATTACK_BLEED_CONQUEST_VERSION, ENDURANCE_DRAW_CONQUEST_VERSION, SIX_CARD_DRAW_CONQUEST_VERSION, BOLT_RELOAD_CONQUEST_VERSION, RANGE_DAMAGE_CONQUEST_VERSION, STORY_POLISH_CONQUEST_VERSION, MAP_VISITS_CONQUEST_VERSION, ELEMENTAL_HIT_CONQUEST_VERSION, LOCAL_ROUTE_CONQUEST_VERSION, LOCAL_TACTICS_CONQUEST_VERSION, LOCAL_VILLAGE_CONQUEST_VERSION, OUTDOOR_ROUTE_CONQUEST_VERSION, VAULT_CACHE_CONQUEST_VERSION, areaRoomEvent, buildAreaBattles, hasAreaApproaches, isAreaApproach, type AreaApproach, storyWaveMight, conquestStops, REST_FRACTION, type AreaBattle, type AreaSite, type ConquestVersion, type RoomEvent } from './conquestAreas.ts';
import { areaTerrain, areaVisitCount, areaVisitedRooms, isMileMarkerRoom } from './areaMap.ts';
import { CENTER_OUTDOOR_CURIO, roadsideCurios } from './roadsideCurios.ts';
import { mainCacheBehindService, oneWayOutdoorRoutes, outdoorSideRouteClosed, serviceSpurPassesCache } from './outdoorRoutes.ts';
import { isFixedMainCacheRun, mainRouteVaultCache, VAULT_CACHE_GOAL } from './vaultCaches.ts';
import { areaBranches, branchClosed, villageLane } from './areaBranches.ts';
import { laneGuard } from './laneGuards.ts';
import { BATTLE_WAVES, battleRewardMultiplier, EXPLORE_RESUPPLY_FRACTION } from './battleTiers.ts';
import { HALF_SKILL_POINTS_CONQUEST_VERSION, regionBattleXp } from './regionBalance.ts';
import { buildEndlessWaves } from './endlessWaves.ts';
import { canChooseRegion, isRegionChoice, type RegionChoice } from './regionRoutes.ts';
import { regionIndexOf, regionName, mightAt, routeOptions, stopSeed, type Stop } from './kingdom.ts';
import { isMovementId, move } from './movement.ts';
import { isSinId, secretAftermath, secretUnlocked, SHRINE_WAVE_FROST, SUN_TRIAL_TURNS, type SecretProgress, type SinId } from './secretEncounters.ts';
import { goldRewardFor, type GoldVictory } from './gold.ts';
import { BLACKSMITH_BOX_PRICE, CHAOS_SMITH_PRICE, BLACKSMITH_IMBUES, type BlacksmithPath, ENVY_SHOP_SLOTS, isSlothAtBlacksmith, rollBlacksmithStock, currentStoryStockPrices, rollRoamingSlothStock, rollsRoamingSloth, rollSinCurio, rollSinCurioStock, type SinCurioOffer, type SinCurioScene, type SinWorldItemId } from './sinCurios.ts';
import { canImbueOnto, imbueEffectsOf, type ImbueFitRules } from './imbue.ts';
import { SHINIGAMI_ID } from './shinigami.ts';
import { MATCH_GIRL_ID, type MatchGirlChoice, type MatchGirlTrail } from './matchGirl.ts';
import { WORLD_CURSES, combineWorldCurseRules, type WorldCurseId, worldCurseRules } from './worldCurses.ts';
import { PANDORA_MAX_HP_GAIN, PANDORA_MAX_HP_LOSS, pandoraTrade, type PandoraRunEffect } from './pandora.ts';
import { ringInventory, type ShopRingId } from './ringShop.ts';
import { albumUtilitySlotsFor, appendCarriedCards, IMBUE_CARDS } from './carryCards.ts';
import { nextInt, pickDistinct, pickOne, type RngState } from './rng.ts';
import { cardOfferBonus, RARE_OFFSET, rollBossCardOffers, rollOffers, rollStoryPreviewSpoils, isStorySpoilsImbue, matchesStoryRewardClass, type BossCardRarity } from './rewards.ts';
import { isUniqueCard, isUniqueInDeck } from './unique.ts';
import {
  CHAMPION_VICTORY_HEAL,
  GRAVE_HEAL_FRACTION,
  GRAVE_VOW_MAX_HP,
  OFFER_SIZE, PLAYER_MAX_HP,
  SCORE_PER_HERO_SLAIN,
  SCORE_PER_REGION,
  SCORE_PER_WAVE,
  XP_PER_VICTORY,
} from './rules.ts';
import type { CombatState, CopyImbues, HeroUnit, MovementId, UsesSpent } from './types.ts';
import { DISABLED_CARD_IDS } from './cardAvailability.ts';
import { deckWithout, runUsesSpent } from './uses.ts';
import { battleNeedsRest, bossRestOpensFirst, CAMPFIRE_ROOM, sharedRestBattle, restHealPercent, REST_AMBUSH_PERCENT, REST_ITEM_FIND_PERCENT, restStashDeckFloor, restStashCapacity, PILGRIM_HEARTH, REST_AMULET_FIND_PERCENT, type RestSiteStyle, type StashedCard } from './restSites.ts';
import { buildBranchSkirmish } from './conquestAreas.ts';
import { SIEGE_BALLISTA_FINALE_CONQUEST_VERSION, type BattleTrial } from '../constants/battleTrials.ts';
import { shortenBattleTrial } from './battleTrials.ts';
import { withUnitNicknames } from './unitNicknames.ts';
import { HEAVEN_SERVICE_RELICS, STORY_CURIO_RELICS, type StoryCurioRelicId } from './storyCurioRelics.ts';
import type { StoryCurioArtifactId } from './storyCurioArtifacts.ts';
import { resolveStoryCurioEffect, storyCurioEffectStat, type ResolvedTimedModifier } from './storyCurioEffects.ts';
import { draftCurioEvents, drawCurioEvent, recordCurioEvent } from './eventLibrary.ts';
import { MILE_MARKER_DRAFT_CONQUEST_VERSION } from './mapVisits.ts';
import { FIERY_CORRUPTION_CONQUEST_VERSION, KEMOR_QUEST_CONQUEST_VERSION } from './conquestAreas.ts';
import { STOPS_PER_REGION } from './rules.ts';
import { CORRUPTED_KEY_CURIO_ID, CORRUPTION_DISCOVERY_GOAL, CORRUPTION_LAST_REGION_INDEX, countCorruptionDiscoveries } from './storyCurioFieryCorruption.ts';
import { KEMOR_FOLLOWUP_ID, KEMOR_FOLLOWUP_LENS, KEMOR_FOLLOWUP_REGION, KEMOR_QUEST_GATE, KEMOR_QUEST_ID, KEMOR_QUEST_LEDGER, KEMOR_QUEST_MIGHT, KEMOR_QUEST_REGION, KEMOR_QUEST_ROOM, KEMOR_QUEST_START_REGION } from './storyCurioKemor.ts';
import { FOURTH_SHADOW_ID, FOURTH_SHADOW_LIFT_ID, FORGE_LIFT_ROOM, FORGE_LIFT_NAME } from './storyCurioFourthShadow.ts';
import { advanceStoryCurioChain, closeStoryCurioChainsOutsideRegion, pendingStoryCurioChain, storyCurioChainEntry, type StoryCurioChainRef, type StoryCurioChains } from './storyCurioChains.ts';
import { buildCurioAmbush } from './curioAmbush.ts';
import { NO_RARITY_MISSES, nextRarityMisses, type RarityMisses } from './eventRarity.ts';
import { SIN_SERVICES, LUST_HEAL_FRACTIONS, GLUTTONY_BITES, gluttonyBites, sinServiceFor, prideBladeRarity, greedTradeRarity, prideBladePool, baseMaxHpWithout, buyableCurses, gearSalePrice, isSinServiceId, liftableCurses, sinServicesFor, type SinServiceId } from './sinServices.ts';
import { curioMissesIn, nextCurioOdds, ROADSIDE_SINS_CONQUEST_VERSION, roadsideStepPercent, rollCurioOutcome, type CurioOdds } from './curioOdds.ts';

// --- TYPES ---
export type RunStats = {
  wavesCleared: number;
  heroesSlain: number;
  regionsConquered: number;
  turns: number;
  /** HP damage dealt to heroes, summed per fight. Absent on runs saved before it was tracked. */
  damageDealt?: number;
};

/** Slot index of a Mile Marker event draft. */
export type DraftPick = 0 | 1 | 2;
/** A Mile Marker waiting for the player to pick one of its drafted event ids. */
type CurioDraftScene = { room: number; options: readonly string[] };
/** Where a Challenge, Gauntlet or Siege win goes after its card pick: back to the lane's stop. */
type TrialReturn = { camp: CampPhase; visit?: Extract<RunAction, { type: 'areaCamp' }> };
type CampPhase = { kind: 'area-camp'; explored: number; event?: RoomEvent & { result?: string; cardOffer?: CardId }; visited?: readonly number[]; matchGirlScene?: { result?: string; card?: 'finalMatch' }; shinigamiScene?: 'offer' | 'stolen' | 'traded'; storyCurio?: StoryCurioScene; curioDraft?: CurioDraftScene };
export type StoryCurioScene = { id: string; cupsStarted?: true; holyRelicReveal?: { choice: 0 | 1 | 2; hp: number; curse: WorldCurseId }; equipmentReveal?: { choice: 0 | 1 | 2; offers: readonly string[] }; chain?: StoryCurioChainRef; result?: { choice: 0 | 1 | 2; hp: number; gold: number; orderedCopies?: number; scornRanks?: number; maxHpGrowth?: number; maxHpLost?: number; riskNarration?: string; wagerFace?: number; riskCardOffer?: CardId; offeringCards?: readonly CardId[]; equipment?: string; relic?: StoryCurioRelicId; goldWager?: { stake: number; gross: number }; openingRush?: { amount: number; turns: number }; openingGuard?: { amount: number; fights: number; revive?: true }; blessed?: true; lethalRevive?: true; worldItem?: CurioWorldItemGrant; timedModifier?: ResolvedTimedModifier; artifact?: StoryCurioArtifactId; card?: CardId; curse?: WorldCurseId } };
/** An item an event hands over, shown on its screen: equipment by catalog id, or a World Item by item id. */
export type FoundItem = { kind: 'equipment'; id: string } | { kind: 'worldItem'; id: ItemId };
type RestPhase = { kind: 'rest-site'; style: RestSiteStyle; questApproach?: 'explore' | 'drink'; resume?: CampPhase; returned?: number; outcome?: { title: string; detail: string; cardOffer?: CardId; equipmentOffer?: string; found?: FoundItem } };

export type RunPhase =
  | { kind: 'route'; options: Stop[] }
  | { kind: 'combat'; stop: Stop; combat: CombatState }
  | { kind: 'reward'; offers: CardId[]; goldEarned?: number; source?: 'horde' | 'elite' | 'champion'; rerolled?: boolean; rerollLimit?: number; rerollsUsed?: number; previousOffers?: CardId[]; leveledUp?: boolean; levelsGained?: number; bonusImbue?: CardId; foundCards?: CardId[]; secretAftermath?: string; bossLoot?: BossEquipmentId; bossCardRarity?: BossCardRarity; bossRerollExhausted?: true; sealsKingdom?: true; trial?: BattleTrial; trialReturn?: TrialReturn; /** Tier of the blessed unit this fight had. */ godlyBlessing?: GodlyBlessingTier; /** Blessing III's Legendary equipment. */ godlyLoot?: string }
  | { kind: 'grave' }
  | { kind: 'sin-curio'; sin: SinCurioScene; offers: (SinCurioOffer | null)[]; explored: number; visited?: readonly number[];
      /** A roaming roadside shop met at a Curio, not a Shop stop on the map. */
      roadside?: true;
      /** Paid services already used on this visit, one entry per use. */
      servicesUsed?: readonly SinServiceId[];
      /** Sloth's random Imbue: the copy it landed on and the Imbue that came out. */
      serviceImbue?: { index: number; forged: CardId };
      /** The card Pride's last blade service handed over. */
      serviceCard?: CardId;
      worldPurchase?: SinWorldItemId;
      blacksmith?: { sloth: boolean; revealed?: CardId; applied?: CardId; appliedIndex?: number; path?: BlacksmithPath; forgePrice?: typeof CHAOS_SMITH_PRICE; fulfilled?: true; forged?: CardId } }
  | { kind: 'greed-bargain'; explored?: number; event?: RoomEvent; visited?: readonly number[] }
  | { kind: 'altar'; offers: CardId[] }
  | CampPhase
  | RestPhase
  | { kind: 'sealing'; source: 'champion'; bossLoot?: BossEquipmentId; mindStoneChoice?: MindStoneChoice }
  | { kind: 'conquered' }
  | { kind: 'fallen'; battlefield?: { stop: Stop; combat: CombatState } };

type AreaProgress = {
  /** Saved across a mid-battle boss campfire, not across distinct battles. */
  storyCurioRushTurnsOpened?: number;
  branchRules?: 7 | 8 | 9 | 10 | 11 | 12 | 13 | typeof STORY_POLISH_CONQUEST_VERSION;
  branchWon?: { battle: number; room: number; visitManually?: true };
  separateBossWave?: true;
  restAmbush?: { area: AreaProgress; phase: RestPhase };
  /** A Curio that became a fight: where to return once it is won. */
  curioAmbush?: { area: AreaProgress; phase: CampPhase; prize?: NonNullable<ReturnType<typeof rollColossusAmulet>>; duel?: 'kemor' };
  restRoom?: number;
  travelledRooms?: Readonly<Record<number, readonly number[]>>;
  branchCombat?: { battle: number; wave: number; room: number; chooseReward?: true; eventLibrary?: true; shopMap?: true; worldStock?: true; curatedEvents?: true; manualCurio?: true; currentShopStock?: true; discountLimitedUses?: true; camp: Extract<RunPhase, { kind: 'area-camp' }> };
  site: AreaSite; stop: Stop; battles: AreaBattle[]; battle: number; wave: number; wavePending?: boolean; approach?: AreaApproach;
  waveRefillPending?: boolean;
  waveBase?: number; respite?: { offers?: CardId[]; powers?: BorrowedPower[]; pandora?: BorrowedPower; event?: DailyExploreScene; restSite?: DailyRestScene; returned?: number }; pandoraOpened?: true; pushes?: number; finds?: CardId[];
};

export type AreaTrail = {
  battle: number;
  approach?: AreaApproach;
  rooms: Readonly<Record<number, readonly number[]>>;
  clearedGuard?: number;
  exited?: true;
  branchRules?: AreaProgress['branchRules'];
  restRoom?: number;
};

export type RunState = {
  /** Ranked Daily run: XP doubled and only the drafted deck may start (rankedDaily.ts). */
  rankedDaily?: RankedDaily;
  localMaps?: true;
  spoilsFive?: true;
  /** Running Rare-or-better Spoils offset (see RARE_OFFSET); v48+ runs only. */
  rareOffset?: number;
  currentEndlessEnergyAccuracy?: true;
  currentMountedTactics?: true;
  localRouteStops?: readonly number[];
  mapLocation?: { stop: number; option: number };
  mapHistory?: Readonly<Record<number, number>>;
  areaTrails?: Readonly<Record<string, AreaTrail>>;
  borrowedHp?: number;
  /** The artifact earned from the one Daily box, reconstructed by the run log. */
  dailyPandoraPower?: BorrowedPower;
  /** New Daily runs only: use the expanded seeded power pool. */
  wildImbues?: true;
  /** Daily Run v31+: Sanctified Flesh and Dune Bulwark join the Borrowed Power pool. */
  vitalPowers?: true;
  artifacts?: readonly RunArtifactId[];
  hellGiftKey?: string;
  conquestVersion?: ConquestVersion;
  currentEndlessStoryPolish?: true;
  currentEndlessRangeDamage?: true;
  currentEndlessBoltReload?: true;
  currentEndlessNoSiegePull?: true;
  /** Daily Run v22+: Charge and Back Step cost 1 (see paidMoves.ts). */
  currentEndlessPaidMoves?: true;
  /** Daily v29+: every non-boss unit fills a single cell. */
  currentEndlessSingleCellUnits?: true;
  currentEndlessParryRoll?: true;
  currentEndlessCardTuning?: true;
  currentEndlessScytheEbb?: true;
  currentEndlessAngelHeart?: true;
  currentEndlessWhisperblade?: true;
  currentEndlessFollowUp?: true;
  currentEndlessBash?: true;
  currentEndlessThinCut?: true;
  currentEndlessRushNightshade?: true;
  currentEndlessVeilbreaker?: true;
  currentEndlessFortify?: true;
  currentEndlessGuardExpansion?: true;
  currentEndlessRioDive?: true;
  currentEndlessRioAir?: true;
  currentEndlessRioLingeringLightning?: true;
  currentEndlessUnifiedAloft?: true;
  currentEndlessRioWatchtowerKit?: true;
  currentEndlessReducedRioDive?: true;
  currentEndlessRioMidlinePhase?: true;
  currentEndlessMovementShockShed?: true;
  currentEndlessAttackShock?: true;
  currentEndlessParryDecay?: true;
  currentEndlessLastingRecycle?: true;
  currentEndlessArtusSupport?: true;
  currentEndlessArtusMidline?: true;
  currentEndlessArtusEarlyLeo?: true;
  currentEndlessArtusLeoWards?: true;
  currentEndlessTyrellSwordsman?: true;
  currentEndlessRioSkiesSeals?: true;
  currentEndlessLightningAspect?: true;
  currentEndlessRioThundercry?: true;
  currentEndlessRioAloftLightning?: true;
  /** Daily runs from DOUBLE_DAMAGE_ENDLESS_VERSION use the Double Damage Momentum rule. */
  currentEndlessDoubleDamage?: true;
  /** Daily runs from KEEPSAKE_ALL_ENDLESS_VERSION give Keepsake's +1 Consume to every eligible card. */
  currentEndlessKeepsakeAll?: true;
  /** Daily runs from HELD_CONSUMABLES_ENDLESS_VERSION: potion and food cards Hold. */
  currentEndlessHeldConsumables?: true;
  /** Daily runs from EXPLORE_EVENTS_ENDLESS_VERSION: Explore can find a Story event (dailyExploreEvents.ts). */
  currentEndlessExploreEvents?: true;
  /** Daily runs from DAILY_REST_SITE_ENDLESS_VERSION: Rest opens the campfire Rest Site (heal + stash). */
  currentEndlessRestSite?: true;
  /** Deck copies stashed at a Daily Rest Site; they return to the discard pile at the next Respite. */
  dailyStash?: readonly number[];
  /** Daily Explore misses, rarity misses and events found, for the rising event odds. */
  dailyExploreOdds?: DailyExploreOdds;
  currentEndlessSixCardDraw?: true;
  /** Endless v18: every new wave opens on a fresh player turn (see freshWaveTurns). */
  currentEndlessWaveTurns?: true;
  /** An older run opted into v84's first-wave rule mid-run (logged action, so replays match). */
  firstWaveHome?: true;
  /** Adopted run-wide Uses mid-run (runs issued at v91+ have it by version). */
  runWideUses?: true;
  shortBattleTrials?: true;
  /** Local logs may adopt the Lasting fix prospectively; signed replays never do. */
  lastingRecycleAdopted?: true;
  localUnsignedEndless?: true;
  currentEndlessAttackBleed?: true;
  currentEndlessFrostVulnerability?: true;
  currentEndlessFrostSummons?: true;
  currentEndlessMagicIceSummons?: true;
  currentEndlessIceSummonHp?: true;
  secretProgress?: SecretProgress;
  redTrail?: RedTrailProgress;
  envyQuest?: EnvyQuestProgress;
  startingTomes?: number;
  startingCapacity?: CapacityTiers;
  startingStashBoon?: true;
  earnedNextStashBoon?: true;
  capacityQuestClaims?: readonly CapacityUpgradeId[];
  capacityQuestStarted?: Partial<Record<CapacityUpgradeId, number>>;
  capacityQuestVisits?: readonly string[];
  capacityGearFound?: readonly string[];
  startingGearIds?: readonly string[];
  capacityCardWork?: number;
  capacityCardsDestroyed?: number;
  capacitySeenUnits?: readonly HeroId[];
  shrineVisits?: readonly string[];
  shrineExplored?: string;
  shrineBlessedFights?: number;
  storyCurioModifiers?: StoryCurioTimedModifiers;
  storyCurioScornRanks?: 5;
  storyCurioRelics?: readonly StoryCurioRelicId[];
  /** Named whole-run event boosts (v89+); their numbers live in the ledgers they grant. */
  storyCurioArtifacts?: readonly StoryCurioArtifactId[];
  falseNorthWins?: number;
  bentMercySpent?: true;
  storyCurioRevive?: true;
  /** This civic receipt is run-only; a successful redemption cannot mint another. */
  pellaReceipt?: 'held' | 'spent';
  /** Iven's unopened bottle is a one-use story token, not general shop loot. */
  ivenBottle?: 'held' | 'spent';
  curioDrawOrder?: readonly CurioDeckCopy[];
  kemorDefeated?: true;
  corruptedKey?: true;
  storyCurioChains?: StoryCurioChains;
  facedRegionBoss?: true;
  /** Earned through replayed combat, independent of Region clears and score. */
  wonRecoveryBoss?: true;
  area?: AreaProgress | undefined;
  regionPath?: Partial<Record<number, RegionChoice>>;
  attempt: number;
  rewardStarter?: StarterName;
  ringDrops?: number[];
  baseMaxHp?: number;
  /** Flat amount paid from the final Max HP cap, after gear and growth, until this run ends. */
  storyCurioMaxHpLost?: number;
  /** A signed Story Curio raises the final run HP cap, never the profile or current HP. */
  storyCurioMaxHp?: { readonly sourceId: string; readonly percent: number };
  pandoraEffect?: PandoraRunEffect;
  worldCurseRerollRegions?: number[];
  worldCurseFirstRerollApplied?: true;
  deckImbues?: CopyImbues;
  restStash?: StashedCard[];
  giftedRunCopies?: number[];
  carriedCards?: CardId[];
  albumUtilitySlots?: Record<number, number> | undefined;
  consumedAlbumUtilitySlots?: number[];
  promisedToGreed?: CardId;
  foundHexBox?: true;
  curioEventsSeen?: readonly string[];
  /** Curios in a row without a fight or a Sloth shop, for rising Curio odds. */
  curioOdds?: CurioOdds;
  /** Curio event draws in a row without each boosted rarity. Carries across regions. */
  eventRarityMisses?: RarityMisses;
  matchGirl?: MatchGirlTrail;
  matchGirlCurse?: WorldCurseId;
  blackNoteCurse?: WorldCurseId;
  storyCurioCurses?: readonly WorldCurseId[];
  shinigamiTradedApple?: true;
  transformedIronRing?: true;
  /** Cards sealed by Hex Boxes this run, in seal order (one per box). */
  sealedHexCards?: CardId[];
  storyRingUnlocked?: number | undefined;
  character: CharacterState;
  dailyKey: string;
  /** The 1-based stop the villain is choosing or playing. */
  stop: number;
  hp: number;
  maxHp: number;
  deck: CardId[];
  /** Uses spent on each Exhaust card in the deck (see uses.ts). */
  usesSpent: UsesSpent;
  stats: RunStats;
  goldVictories: GoldVictory[];
  runSpoilsJewelry?: RunSpoilsJewelry[];
  sinCurioSpent?: number;
  hellGiftGold?: number;
  townWellVisits?: Readonly<Record<string, WellFortune>>;
  townWellGold?: number;
  storyCurioGold?: number;
  worldShopPurchases?: readonly SinWorldItemId[];
  /** In-run respecs, in order; each spent one Tome of Regret (see runTomes.ts). */
  respecs?: readonly RespecTarget[];
  storyCurioWorldItems?: readonly CurioWorldItemFind[];
  bonusShopRegion?: number;
  phase: RunPhase;
};

export type GraveChoice = 'mourn' | 'vow';

/**
 * Plays a card. `targetUids` lists each pick of a Target N card in
 * order (the same hero may appear more than once); `targetUid` is the
 * first pick, and the only one for every other card.
 */
export type PlayCardAction = {
  type: 'playCard';
  handIndex: number;
  targetUid: number;
  targetUids?: number[];
  /** For an Imbue card: the hand slot of the card it imbues. */
  imbueIndex?: number;
};

/** Pays the current remaining Energy on an already played Wait card. */
export type SkipWaitAction = { type: 'skipWait'; waitId: string; targetUid?: number };

/** Removes one allied trap without springing it. */
export type DisarmTrapAction = { type: 'disarmTrap'; uid: number };
export type GolemInterceptAction = { type: 'golemIntercept'; uid: number };

/** Makes a movement on the battlefield (see MOVEMENTS in movement.ts). */
export type MoveAction = { type: 'move'; move: MovementId };

/** LEGACY: the two movement actions logged before MoveAction existed. */
type LegacyMoveAction = { type: 'charge' } | { type: 'backStep' };

/** The movement an action makes (legacy actions name it as their type). */
const moveIdOf = (action: MoveAction | LegacyMoveAction): MovementId =>
  action.type === 'move' ? action.move : action.type;

/** Every input a player can give. Logged and replayed by the server. */
export type SealHexBoxAction = { type: 'sealHexBox'; index: number };
/** What an in-run respec refunds. */
export type RespecTarget = 'traits' | 'skills';
export type RunAction =
  | CurioAlbumTransferAction
  | SealHexBoxAction
  | { type: 'starterDeck'; name: StarterName; cards: CardId[]; favorStarter?: true }
  | { type: 'setTraitRank'; trait: TraitId; rank: number }
  | { type: 'setTraitNode'; trait: TraitId; node: number; owned: boolean }
  | { type: 'setTraitPathRank'; trait: TraitId; path: TraitPath; rank: number }
  | { type: 'skillPath'; pick: SkillPick }
  | { type: 'buySkill'; pick: SkillPick; currentProfilePrice?: true }
  | { type: 'allocateTrait'; trait: TraitId }
  | { type: 'equipItem'; slot: EquipmentSlot; itemId: string | null; ringIndex?: number }
  /** Destroys an owned ring or amulet (trashed from the Inventory). */
  | { type: 'discardItem'; itemId: string }
  /** Locks the spent trait nodes in (Save traits); only a respec undoes it. */
  | { type: 'saveTraits' }
  /** Spends one run Tome of Regret to refund every trait or skill point. */
  | { type: 'respec'; target: RespecTarget }
  /** Older runs adopt the v84 first-wave rule from this point on. */
  | { type: 'firstWaveHome' }
  | { type: 'runWideUses' }
  | { type: 'shortBattleTrials' }
  | { type: 'lastingRecycle' }
  /** Lifts the run to the profile level (XP earned in other modes counts too). The server checks the totals. */
  | { type: 'syncLevel'; wins: number; xpStartWins: number; bonusXp: number }
  | { type: 'chooseRegion'; option: RegionChoice }
  | { type: 'chooseStop'; option: number; hellArtifact?: HellArtifactId; hellReroll?: true; approach?: AreaApproach; localBranches?: true }
  | { type: 'nextBattleWave' }
  | { type: 'battleRespite'; choice: 'rest' | 'explore' | 'fight' | 'borrow' | 'pandora' }
  | { type: 'acceptDailyPandora' }
  /** `targets`: deck copies to Destroy/Transform, or the offered card index for Add card. */
  | { type: 'takeBorrowedPower'; index: number; targets?: number[] }
  | { type: 'closeBorrowedPowers' }
  /** A Daily Explore event: pick a choice, leave, or continue after reading the outcome. */
  | { type: 'dailyEventChoice'; choice: number | 'leave' | 'continue' }
  | { type: 'finishSealing' }
  | { type: 'mindStoneChoice'; choice: MindStoneChoice }
  | { type: 'areaCamp'; choice: 'explore' | 'rest' | 'continue'; room?: number; chooseReward?: true; eventLibrary?: true; shopMap?: true; worldStock?: true; curatedEvents?: true; manualCurio?: true; manualShop?: true; currentShopStock?: true; discountLimitedUses?: true; eventDraft?: true; draftPick?: DraftPick }
  | { type: 'restSite'; choice: 'rest' | 'explore' | 'drink' | 'continue' | 'takeCard' | 'leaveCard' | 'takeItem' | 'leaveItem'; curatedEvents?: true }
  | { type: 'restSite'; choice: 'stash'; indices: number[]; finishVisit?: true }
  | { type: 'roomReward'; take: boolean }
  | { type: 'matchGirlChoice'; choice: MatchGirlChoice }
  | { type: 'storyCurioChoice'; choice: 0 | 1 | 2 | 'leave' | 'continue' | 'takeRiskCard' | 'startCups'; deckCopies?: readonly CurioDeckCopy[]; offeredCard?: CardId; curioEquipmentOfferIndex?: CurioEquipmentOfferIndex; curioRewardClass?: StarterName; curioImbueIndex?: number; curioEquipmentCopy?: string; confirmRetreat?: true; confirmSkillReshape?: number }
  | { type: 'shinigamiChoice'; choice: 'handApple' | 'steal' | 'leave' | 'continue' }
  | PlayCardAction
  | SkipWaitAction
  | DisarmTrapAction
  | GolemInterceptAction
  | { type: 'endTurn' }
  /** A movement on the battlefield, e.g. Charge (see movement.ts). */
  | MoveAction
  | LegacyMoveAction
  | { type: 'pickCard'; offerIndex: number | null }
  | { type: 'rerollReward' }
  | { type: 'graveChoice'; choice: GraveChoice }
  | { type: 'sinCurioBuy'; index: number }
  /** Index is the deck copy a card service targets; itemId is the gear Pride buys. */
  | { type: 'sinService'; service: SinServiceId; index?: number; itemId?: string; indices?: number[] }
  | { type: 'applyImbueBox'; index: number }
  | { type: 'blacksmithPath'; path: BlacksmithPath; currentPrice?: true }
  | { type: 'blacksmithBack' }
  | { type: 'blacksmithForge'; index: number }
  | { type: 'redTrailVisit'; accept: boolean }
  | { type: 'envyQuestVisit'; accept: boolean }
  | { type: 'capacityQuest'; accept: boolean }
  | { type: 'townWish'; amount: WellOffering }
  | { type: 'shrineChoice'; choice: 'explore' | 'bless' }
  /** Pays run Gold at a shrine for a stronger blessing (see SHRINE_OFFERING_TIERS). */
  | { type: 'shrineOffering'; blessing: ShrineOfferingBlessingId; tier: ShrineOfferingTierId }
  | { type: 'sinCurioExit' }
  | { type: 'greedChoice'; cardIndex: number | null }
  /** Gives up the march; the score so far stands. */
  | { type: 'abandon' };

// --- CONSTANTS ---
const EMPTY_STATS: RunStats = {
  wavesCleared: 0,
  heroesSlain: 0,
  regionsConquered: 0,
  turns: 0,
};

export function rewardRerollsLeft(phase: Extract<RunState['phase'], { kind: 'reward' }>): number {
  if (phase.bossCardRarity && (phase.rerollLimit === undefined || phase.bossRerollExhausted)) return 0;
  if (phase.rerollLimit === undefined) return phase.rerolled ? 0 : 1;
  return Math.max(0, phase.rerollLimit - (phase.rerollsUsed ?? 0));
}

// --- CREATION ---

/** Owned shop rings are part of the trusted run baseline, not a player action. */
const guardExpansionExclusions = (state: GuardExpansionRun): readonly CardId[] => hasRunGuardExpansion(state) ? [] : GUARD_EXPANSION_CARD_IDS;
const disabledCardExclusions = (state: GuardExpansionRun & Pick<RunState, 'currentEndlessStoryPolish' | 'rankedDaily'>): CardId[] =>
  [...((state.conquestVersion ?? 0) >= STORY_POLISH_CONQUEST_VERSION || state.currentEndlessStoryPolish) ? DISABLED_CARD_IDS : [], ...guardExpansionExclusions(state), ...rankedDailyRewardExclusions(state.rankedDaily)];

/**
 * The class whose cards spoils must include. A ranked Daily with kept decksets
 * has none: its rewards follow the decksets, not the class (Sam, 2026-12-08).
 */
const rewardClassMatch = (state: Pick<RunState, 'rewardStarter' | 'rankedDaily'>): StarterName | undefined =>
  state.rankedDaily?.decksets?.length ? undefined : state.rewardStarter;

/** Preserve the reward and merchant seed pools of runs issued before the Utility release. */
const legacyUtilityExclusions = (state: GuardExpansionRun & Pick<RunState, 'rankedDaily'>): readonly CardId[] => [
  ...(state.conquestVersion ?? 0) < HOLLOW_WATCH_CONQUEST_VERSION ? NEW_STORY_UTILITY_CARD_IDS
  : (state.conquestVersion ?? 0) >= STORY_POLISH_CONQUEST_VERSION ? DISABLED_CARD_IDS : [],
  ...guardExpansionExclusions(state),
  // A ranked Daily rewards only its decksets' cards (rankedDailyRules.ts).
  ...rankedDailyRewardExclusions(state.rankedDaily)];

const initialCharacter = (ringProgress: RingProgress | undefined, wins: number, shopRings: readonly ShopRingId[], legacyProgression: boolean, xpStartWins?: number, bonusXp = 0) => {
  const base = createCharacter(ringProgress);
  const character = shopRings.includes(AZRAELS_REMEMBRANCE) ? transformIronRing(base) : base;
  return { ...character, ...progressionFromWins(wins, legacyProgression, xpStartWins, bonusXp), ...(xpStartWins !== undefined && { scaledExperience: true as const }), ...(legacyProgression && { legacyProgression: true as const }), inventory: [...character.inventory, ...ringInventory(shopRings.filter(id => id !== AZRAELS_REMEMBRANCE))] };
};

/** The start of the day's run: full HP, starter deck, first crossroads. */
export const createRun = (dailyKey: string, ringProgress?: RingProgress, attempt = 0, wins = 0,
  shopRings: readonly ShopRingId[] = [], pandoraEffect?: PandoraRunEffect, cardRules?: 1, carried?: CardId | readonly CardId[], legacyProgression = false, conquestVersion?: ConquestVersion, xpStartWins?: number, legacyVigor = false, bonusXp = 0, defeatedSins: readonly SinId[] = [], localMaps = false, spoilsFive = false, hellGiftKey?: string, startingTomes?: number, startingCapacity?: CapacityTiers, startingStashBoon?: true): RunState => {
  const character = initialCharacter(ringProgress, wins, shopRings, legacyProgression, xpStartWins, bonusXp);
  if ((conquestVersion ?? 0) < CLASS_SPOILS_CONQUEST_VERSION) character.equipment.legacyTravelersDraw = true;
  const startingDeck = (conquestVersion ?? 0) >= STORY_POLISH_CONQUEST_VERSION ? starterDeck('Warrior', true, (conquestVersion ?? 0) >= TEN_CARD_STARTERS_CONQUEST_VERSION, conquestVersion ?? 0) : STARTER_DECK;
  const disabledCards = disabledCardExclusions(conquestVersion === undefined ? {} : { conquestVersion });
  const carriedCards = (typeof carried === 'string' ? [carried] : carried ?? []).filter(id => !disabledCards.includes(id));
  const maxHp = Math.round(PLAYER_MAX_HP * (100 + (worldCurseRules(pandoraEffect)?.maxHpPercent ?? 0)) / 100) + (pandoraEffect === 'lasting-vigor' ? PANDORA_MAX_HP_GAIN : pandoraEffect === 'brittle-blood' ? -PANDORA_MAX_HP_LOSS : 0);
  return {
  attempt,
  ...(localMaps && { localMaps: true }),
  ...((spoilsFive || (conquestVersion ?? 0) >= LOCAL_VILLAGE_CONQUEST_VERSION) && { spoilsFive: true }),
  ...(conquestVersion && { conquestVersion }),
  ...((conquestVersion ?? 0) >= RARE_PITY_CONQUEST_VERSION && { rareOffset: RARE_OFFSET.start }),
  ...(startingTomes !== undefined && { startingTomes }),
  ...(startingCapacity && { startingCapacity }),
  ...(startingStashBoon && (conquestVersion ?? 0) >= STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION && { startingStashBoon }),
  ...((conquestVersion ?? 0) >= RUN_GEAR_QUEST_CONQUEST_VERSION && { startingGearIds: character.inventory.map(item => item.id) }),
  ...((conquestVersion ?? 0) >= HELL_GIFTS_CONQUEST_VERSION && hellGiftKey && { hellGiftKey }),
  ...((conquestVersion ?? 0) >= 4 && { secretProgress: { defeatedSins } }),
  ...(pandoraEffect && { pandoraEffect, baseMaxHp: maxHp }),
  dailyKey,
  stop: 1,
  character: { ...character, ...((conquestVersion ?? 0) >= BALANCED_TRAITS_CONQUEST_VERSION && { balancedTraitBoard: true as const }), ...((conquestVersion ?? 0) >= ARCANE_CHARGE_CONQUEST_VERSION && { arcaneCharge: true as const }), ...((conquestVersion ?? 0) >= EDGE_ARMS_CONQUEST_VERSION && { edgeArms: true as const }), ...((conquestVersion ?? 0) >= SPECIFIC_ARMS_CONQUEST_VERSION && { specificArms: true as const }), ...((conquestVersion ?? 0) < ENDURANCE_DRAW_CONQUEST_VERSION && { legacyRetainNodes: true as const }), ...((conquestVersion ?? 0) >= ENDURANCE_DRAW_CONQUEST_VERSION && (conquestVersion ?? 0) < ENDURANCE_HAND_CONQUEST_VERSION && { legacyEnduranceDraw: true as const }), ...((conquestVersion ?? 0) >= STORY_POLISH_CONQUEST_VERSION && { twoPointVigor: true as const }), ...((conquestVersion ?? 0) >= HALF_SKILL_POINTS_CONQUEST_VERSION && { halfSkillPoints: true as const }), ...(legacyVigor && { legacyVigor: true }),
    ...((conquestVersion ?? 0) >= CAPSTONE_COST_CONQUEST_VERSION && { fivePointCapstones: true as const }),
    ...((conquestVersion === 2 || conquestVersion === 3) && { legacyTraitLayout: true }) },
  hp: (pandoraEffect === 'half-life' || pandoraEffect === 'half-life-double-gold') ? Math.ceil(maxHp / 2) : maxHp,
  maxHp,
  deck: appendCarriedCards(startingDeck, carriedCards),
  ...(cardRules && { deckImbues: {} }),
  ...(carriedCards.length && { carriedCards, albumUtilitySlots: albumUtilitySlotsFor(startingDeck, carriedCards, (conquestVersion ?? 0) >= HELL_RETURN_CONQUEST_VERSION) }),
  usesSpent: {},
  stats: EMPTY_STATS,
  goldVictories: [],
  phase: { kind: 'route', options: conquestVersion ? conquestStops(dailyKey, 1, undefined, conquestVersion) : routeOptions(dailyKey, 1, cardRules === 1) },
  };
};

// --- TRANSITIONS ---

/** Each region branch has its own deterministic encounters. Legacy routes keep the daily seed. */
function regionRouteKey(state: RunState, stop: number) {
  const index = regionIndexOf(stop);
  const choice = state.regionPath?.[index];
  return choice === undefined ? state.dailyKey : state.dailyKey + ':region:' + index + ':' + choice;
}

/** Only new runs use the expanded campaign. The earlier route is replayed unchanged. */
export function optionsFor(state: RunState, stop: number): Stop[] {
  const key = regionRouteKey(state, stop);
  const index = regionIndexOf(stop);
  const progress = state.secretProgress;
  if (!state.conquestVersion) return routeOptions(key, stop, !!state.deckImbues && !state.promisedToGreed);
  const redTrailGate = index === 8 && state.conquestVersion >= RED_TRAIL_CONQUEST_VERSION;
  const completed = progress?.completed?.includes(index);
  const unlocked = redTrailGate ? state.redTrail?.key === true && !completed
    : secretUnlocked(index, progress, state.conquestVersion >= VAULT_CACHE_CONQUEST_VERSION);
  return conquestStops(key, stop, state.regionPath?.[index], state.conquestVersion, unlocked, completed)
    .map(option => redTrailGate && option.site?.secretLocked ? { ...option, site: { ...option.site, flavour: WRATH_DIALOGUE.gate } } : option);
}

/** Moves on to the crossroads of the next stop. */
const advanceToNextStop = (state: RunState): RunState => {
  const stop = state.stop + 1;
  const chainState = closeStoryCurioChainsOutsideRegion(state.storyCurioChains, regionIndexOf(stop));
  return {
    ...state,
    ...(chainState && chainState !== state.storyCurioChains && { storyCurioChains: chainState }),
    stop,
    storyRingUnlocked: undefined,
    area: undefined,
    phase: { kind: 'route', options: optionsFor(state, stop) },
  };
};

// --- ONE-REGION DAILY ---
/** Shrinks freshly spawned enemies to Region 1 power in a one-region Daily (rankedDailyRules.ts). */
const oneRegionScaled = <T extends HeroUnit>(state: RunState, heroes: T[]): T[] =>
  isOneRegionDaily(state) ? heroes.map(unit => shrinkToRegionOne(unit, (isDailyCity(state) ? campaignBossHome(unit.heroId, state.conquestVersion) : undefined) ?? regionIndexOf(state.stop), getHero(unit.heroId).tier)) : heroes;

/** Starts a location's next battle or a fresh wave after a reset. */
/** Endless and older saved runs keep their existing move tables. */
const campaignMoveRegion = (state: RunState, battle?: AreaBattle) => {
  const tuning = battle && battle.finish !== 'endless-boss'
    ? tunedRegionFor(regionIndexOf(state.stop), state.conquestVersion ?? 0) : undefined;
  return {
    ...(tuning !== undefined && { tunedRegion: tuning }),
    ...(tuning !== undefined && (state.conquestVersion ?? 0) < OFFICER_CURVE_CONQUEST_VERSION && { legacyOfficerScale: true as const }),
    ...(tuning !== undefined && (state.conquestVersion ?? 0) < SLOW_TIER_GROWTH_CONQUEST_VERSION && { legacyTierGrowth: true as const }),
    ...(tuning !== undefined && (state.conquestVersion ?? 0) < SLOW_OFFICER_GROWTH_CONQUEST_VERSION && { legacyOfficerGrowth: true as const }),
    ...(tuning !== undefined && (state.conquestVersion ?? 0) < STEADY_GROWTH_178_CONQUEST_VERSION && { legacySteadyGrowth: true as const }),
    ...((state.conquestVersion ?? 0) >= REGIONAL_MOVES_CONQUEST_VERSION && battle?.finish !== 'endless-boss' && { regionalMoveRegion: regionIndexOf(state.stop) }),
    ...(((state.conquestVersion ?? 0) >= WORLD_CAPACITY_CONQUEST_VERSION || state.currentMountedTactics) && { mountedTactics: true as const }),
  };
};

/** The seed Legendary gift tolls roll from; none (always −1 Draw) before v80. */
export const legendaryTollSeed = (state: RunState): string | undefined =>
  (state.conquestVersion ?? 0) >= LEGENDARY_TOLL_CONQUEST_VERSION ? hellGiftSeed(state) : undefined;

/** How this run prices Legendary gifts for the offer screens (none before v22). */
export function legendaryTollOfRun(state: RunState): LegendaryTollOf | undefined {
  if ((state.conquestVersion ?? 0) < LEGENDARY_GIFT_DRAW_CONQUEST_VERSION) return undefined;
  const seed = legendaryTollSeed(state);
  return offerId => legendaryGiftTollOf(offerId, seed);
}

/** The drawback the accepted gift costs, if it was a Legendary card gift (the selected gift, not every offer shown). */
export function acceptedLegendaryToll(state: RunState): LegendaryGiftToll | undefined {
  const gift = state.artifacts?.[0];
  if ((state.conquestVersion ?? 0) < LEGENDARY_GIFT_DRAW_CONQUEST_VERSION || !gift || !legendaryGiftDrawPenalty(getRunArtifact(gift))) return undefined;
  return legendaryGiftTollOf(gift, legendaryTollSeed(state));
}

function acceptedLegendaryGiftDraw(state: RunState) {
  return acceptedLegendaryToll(state) === 'draw' ? 1 : 0;
}

/** Adds two optional stat sets stat by stat. */
function mergeStats(a: BorrowedStats | undefined, b: BorrowedStats | undefined): BorrowedStats | undefined {
  if (!a || !b) return a ?? b;
  const merged = { ...a };
  for (const [stat, amount] of Object.entries(b) as [keyof BorrowedStats, number][]) merged[stat] = (merged[stat] ?? 0) + amount;
  return merged;
}

/** The gift's borrowed stats plus an Energy toll and the Daily boon, added stat by stat. */
function runGiftStats(state: RunState) {
  const gift = hellGiftStats(state.artifacts, (state.conquestVersion ?? 0) >= HELL_RELICS_CONQUEST_VERSION);
  const toll = mergeStats(legendaryTollStats(acceptedLegendaryToll(state)), rankedDailyBoonStats(state.rankedDaily?.boon));
  if (!toll) return gift;
  const merged = { ...gift };
  for (const [stat, amount] of Object.entries(toll) as [keyof typeof toll, number][]) merged[stat] = (merged[stat] ?? 0) + amount;
  return merged;
}

/**
 * Pays a one-off or timed toll the moment the Legendary gift is taken: max HP and HP come
 * off now; the weak tolls become run-long modifiers (6 fights before v118). Draw and Energy apply per fight.
 */
function payLegendaryToll(state: RunState): RunState {
  const toll = acceptedLegendaryToll(state);
  if (toll === 'damage') return { ...state, hp: Math.max(1, state.hp - LEGENDARY_TOLL_DAMAGE) };
  if (toll === 'maxHp') {
    const cut = Math.round(state.maxHp * LEGENDARY_TOLL_MAX_HP_PERCENT / 100);
    return { ...state, maxHp: state.maxHp - cut, hp: Math.min(state.hp, state.maxHp - cut), ...(state.baseMaxHp !== undefined && { baseMaxHp: state.baseMaxHp - cut }) };
  }
  if (toll === 'weakDamage' || toll === 'weakGuard' || toll === 'weakHealing') {
    // RUN-LONG (v118, Sam 2026-12-07): the weak tolls last the whole run; older runs keep 6 fights.
    // REGION-ONLY (v129, Sam 2026-12-07): Greed's Last Match pays its toll for the next region only.
    const version = state.conquestVersion ?? 0;
    const gift = state.artifacts?.[0];
    const regionOnly = version >= REGION_MATCH_TOLL_CONQUEST_VERSION && !!gift && isRegionLegendaryToll(gift, toll);
    const runLong = version >= RUN_LONG_TOLLS_CONQUEST_VERSION;
    const duration: StoryCurioModifierDuration = regionOnly ? { kind: 'region', region: regionIndexOf(state.stop) }
      : runLong ? { kind: 'run' } : { kind: 'fights', count: LEGENDARY_TOLL_WEAK_FIGHTS };
    return grantRunStoryCurioModifier(state, 'legendary-toll', LEGENDARY_TOLL_MODIFIER[toll], -LEGENDARY_TOLL_WEAK_PERCENT, duration);
  }
  return state;
}

/** The run's rules version and region, which decide how a Curio boost is scoped. */
const storyCurioEffectContext = (state: RunState) => ({ version: state.conquestVersion ?? 0, region: regionIndexOf(state.stop) });

/** Call from a resolved, explicitly authored Curio choice; does not activate any events. */
export function grantRunStoryCurioModifier(state: RunState, sourceId: string, stat: StoryCurioModifierStat, percent: number, duration: StoryCurioModifierDuration): RunState {
  if ((state.conquestVersion ?? 0) < STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION) return state;
  const next = grantStoryCurioModifier(state.storyCurioModifiers, sourceId, stat, percent, duration);
  return next === state.storyCurioModifiers || next.grantedSources.length === 0 ? state : { ...state, storyCurioModifiers: next };
}

// --- AMBUSH FIGHTS ---
/** True while the area is fighting a camp or Curio ambush (not Kemor's duel). One rule for the opening strike and the night look. */
export const isAmbushFight = (area: AreaProgress | undefined): boolean =>
  !!(area?.restAmbush || (area?.curioAmbush && !area.curioAmbush.duel));

export function beginAreaBattle(state: RunState, area: AreaProgress): RunState {
  const battle = area.battles[area.battle]!;
  if ((state.conquestVersion ?? 0) >= MAP_VISITS_CONQUEST_VERSION && bossRestOpensFirst(battle) && !area.separateBossWave) {
    return openRestSite({ ...state, area: { ...area, separateBossWave: true } }, { kind: 'rest-site', style: 'campfire' });
  }
  const first = battle.waves[area.wave]!;
  // AMBUSH: the heroes wait in their ideal lines and strike before your first turn.
  const ambush = isAmbushFight(area) && area.wave === 0;
  // FIRST WAVE (v84): heroes start in their best lines and fight from turn one, no Arriving turn.
  const startsHome = area.wave === 0 && startsFirstWaveHome(state);
  const previous = state.phase.kind === 'combat' && area.wave > 0 && state.area?.battle === area.battle && !area.separateBossWave ? state.phase.combat : undefined;
  const orderForFight = area.wave === 0 && battle.finish !== 'endless-boss' && state.curioDrawOrder?.length ? state.curioDrawOrder : undefined;
  const storyCurioFight = (state.conquestVersion ?? 0) >= STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION &&
    state.storyCurioModifiers?.active.length && battle.finish !== 'endless-boss'
    ? previous?.player.storyCurioFight ?? snapshotStoryCurioFight(state.storyCurioModifiers, regionIndexOf(state.stop)) : undefined;
  const guardReviveSource = previous ? previous.player.storyCurioRevive === 'armed' ? previous.player.storyCurioGuardReviveSource : undefined
    : !equipmentValue(state.character.equipment, 'lastBreath') ? storyCurioOpeningGuardReviveSource(storyCurioFight) : undefined;
  const rushTurnsOpened = storyCurioFight?.modifiers.some(modifier => modifier.stat === 'openingRush')
    ? (area.wave === 0 ? 0 : previous?.storyCurioRushTurnsOpened ?? area.storyCurioRushTurnsOpened) : undefined;
  const combat = startCombat({
    legacyRetainNodes: !!state.character.legacyRetainNodes,
    legacyEnduranceDraw: !!state.character.legacyEnduranceDraw,
    balancedTraitBoard: !!state.character.balancedTraitBoard,
    arcaneCharge: !!state.character.arcaneCharge,
    edgeArms: !!state.character.edgeArms,
    specificArms: !!state.character.specificArms,
    legacyIceSummonDurability: !state.currentEndlessIceSummonHp && (state.conquestVersion ?? 0) < ICE_SUMMON_HP_CONQUEST_VERSION,
    legacyIceSummonScaling: !state.currentEndlessMagicIceSummons && (state.conquestVersion ?? 0) < MAGIC_ICE_SUMMONS_CONQUEST_VERSION,
    legacyFrostSummons: !state.currentEndlessFrostSummons && (state.conquestVersion ?? 0) < FROST_SUMMONS_CONQUEST_VERSION,
    legacyFrostPenalty: !state.currentEndlessFrostVulnerability && (state.conquestVersion ?? 0) < FROST_VULNERABILITY_CONQUEST_VERSION,
    legacyArmorBreak: (state.conquestVersion ?? 0) < ARMOR_BREAK_CONQUEST_VERSION,
    legacyStagArmorBreak: (state.conquestVersion ?? 0) < STAG_ARMOR_BREAK_CONQUEST_VERSION,
    legacyHalfArmorRecovery: (state.conquestVersion ?? 0) < ARMOR_THREE_QUARTERS_CONQUEST_VERSION,
    legacyPerHitBleed: !state.currentEndlessAttackBleed && (state.conquestVersion ?? 0) < ATTACK_BLEED_CONQUEST_VERSION,
    legacyBaseDraw: !state.currentEndlessSixCardDraw && (state.conquestVersion ?? 0) < SIX_CARD_DRAW_CONQUEST_VERSION,
    boltReloads: !!state.currentEndlessBoltReload || (state.conquestVersion ?? 0) >= BOLT_RELOAD_CONQUEST_VERSION,
    legacyRangeRules: !state.currentEndlessRangeDamage && (state.conquestVersion ?? 0) < RANGE_DAMAGE_CONQUEST_VERSION,
    legacyStoryPolish: !state.currentEndlessStoryPolish && (state.conquestVersion ?? 0) < STORY_POLISH_CONQUEST_VERSION,
    siegeCloseKnockback: (state.conquestVersion ?? 0) >= SIEGE_CLOSE_KNOCKBACK_CONQUEST_VERSION,
    legacySiegePull: !state.currentEndlessNoSiegePull && (state.conquestVersion ?? 0) < NO_SIEGE_PULL_CONQUEST_VERSION,
    approvedSignatureCombos: (state.conquestVersion ?? 0) >= APPROVED_ROSTER_CONQUEST_VERSION,
    rangerRework: (state.conquestVersion ?? 0) >= RANGER_REWORK_CONQUEST_VERSION,
    yulaelLastStand: (state.conquestVersion ?? 0) >= YULAEL_LAST_STAND_CONQUEST_VERSION,
    yulaelStrikeTuning: (state.conquestVersion ?? 0) >= YULAEL_STRIKE_TUNING_CONQUEST_VERSION,
    yulaelConcentrateKit: (state.conquestVersion ?? 0) >= YULAEL_CONCENTRATE_CONQUEST_VERSION,
    yulaelBleedKit: (state.conquestVersion ?? 0) >= YULAEL_BLEED_CONQUEST_VERSION,
    paladinKit: (state.conquestVersion ?? 0) >= PALADIN_OFFICER_CONQUEST_VERSION,
    legacyRangerSwift: rangerHasSwift(state.conquestVersion ?? 0),
    runWideUses: usesLastAllRun(state),
    ...(rushTurnsOpened !== undefined && { storyCurioRushTurnsOpened: rushTurnsOpened }),
    ...(orderForFight && { curioDrawOrder: orderForFight }),
    worldCursePreviousWave: previous,
    ...(previous?.pendingWaitPlays?.length && freshWaveTurns(state) && { carriedWaitPlays: previous.pendingWaitPlays }),
    ...(area.wave > 0 && { continuationWave: true as const }),
    ...(state.storyCurioRelics?.length && { storyCurioRelics: state.storyCurioRelics }),
    ...(state.storyCurioScornRanks && { storyCurioScornRanks: state.storyCurioScornRanks }),
    ...(guardReviveSource && { storyCurioGuardReviveSource: guardReviveSource }),
    ...(battle.finish !== 'endless-boss' && state.storyCurioRevive &&
      ((state.phase.kind === 'combat' && previous) ? previous.player.storyCurioRevive === 'armed'
        : !equipmentValue(state.character.equipment, 'lastBreath')) && { storyCurioRevive: true as const }),
    ...(storyCurioFight && { storyCurioFight }),
    hp: state.hp, maxHp: state.maxHp, deck: state.deck,
    legacyEnergyAccuracy: !state.currentEndlessEnergyAccuracy && (state.conquestVersion ?? 0) < ENERGY_ACCURACY_CONQUEST_VERSION,
    legacyInquisitor: (state.conquestVersion ?? 0) < INQUISITOR_KIT_CONQUEST_VERSION,
    legacyFormation: (state.conquestVersion ?? 0) < HYBRID_FORMATION_CONQUEST_VERSION,
    legacyUnitStats: (state.conquestVersion ?? 0) < GILDED_BANDS_CONQUEST_VERSION,
    legacyChargeMomentum: (state.conquestVersion ?? 0) < MOMENTUM_STACK_CONQUEST_VERSION,
    legacyFreeMoves: !state.currentEndlessPaidMoves && (state.conquestVersion ?? 0) < PAID_MOVES_CONQUEST_VERSION,
    legacyWideUnits: keepsWideUnits(state),
    legacyDoubleDamage: !state.currentEndlessDoubleDamage && (state.conquestVersion ?? 0) < DOUBLE_DAMAGE_CONQUEST_VERSION,
    legacyDodgeRoll: !state.currentEndlessParryRoll && (state.conquestVersion ?? 0) < PARRY_ROLL_CONQUEST_VERSION,
    // Defensive Maneuvers ships with the Guard expansion; old signed combat keeps its own rules.
    defensiveManeuvers: hasRunGuardExpansion(state),
    shockShedOnMove: hasMovementShockShed(state),
    shockPerAttack: hasAttackShock(state),
    parryDecay: hasParryDecay(state),
    deferLastingRecycle: defersLastingRecycle(state),
    pinHoldsFormation: hasParryDecay(state), // Both changes share the same issued-turn rules.
    unifiedAloft: hasUnifiedAloft(state),
    rioWatchtowerKit: hasRioWatchtowerKit(state),
    rioReducedDive: hasReducedRioDive(state),
    rioMidlinePhase: hasRioMidlinePhase(state),
    rioSkiesSeals: hasRioSkiesSeals(state),
    rioAirKit: hasRioAirKit(state),
    lightningAspect: hasLightningAspect(state),
    rioThundercry: hasRioThundercry(state),
    rioChargeApproach: hasRioChargeApproach(state),
    rioAloftLightning: hasRioAloftLightning(state),
    rioLingeringLightning: hasLingeringRioLightning(state),
    reveredSovereign: hasReveredSovereign(state),
    artusSupport: hasArtusSupport(state),
    artusMidline: hasArtusMidline(state),
    artusEarlyLeo: hasArtusEarlyLeo(state),
    artusLeoWards: hasArtusLeoWards(state),
    tyrellSwordsman: hasTyrellSwordsman(state),
    rioHorizonDive: hasRioHorizonDive(state),
    rioMidlineFlight: hasRioMidlineFlight(state),
    rioMidlineAirStart: battle.finish === 'location-boss' && first.heroIds.length === 1 && first.heroIds[0] === 'grandGriffon' && hasRioMidlineAirOpening(state),
    rioDistantStart: battle.finish === 'location-boss' && first.heroIds.length === 1 && first.heroIds[0] === 'grandGriffon' && hasRioDistantOpening(state),
    legacyCardTuning: !state.currentEndlessCardTuning && (state.conquestVersion ?? 0) < CARD_TUNING_CONQUEST_VERSION,
    legacyScytheEbb: !state.currentEndlessScytheEbb && (state.conquestVersion ?? 0) < SCYTHE_EBB_CONQUEST_VERSION,
    legacyAngelHeart: !state.currentEndlessAngelHeart && (state.conquestVersion ?? 0) < ANGEL_HEART_TUNING_CONQUEST_VERSION,
    legacyWhisperblade: !state.currentEndlessWhisperblade && (state.conquestVersion ?? 0) < WHISPERBLADE_TUNING_CONQUEST_VERSION,
    legacyFollowUp: !state.currentEndlessFollowUp && (state.conquestVersion ?? 0) < FOLLOW_UP_TUNING_CONQUEST_VERSION,
    legacyBash: !state.currentEndlessBash && (state.conquestVersion ?? 0) < BASH_LEVELS_CONQUEST_VERSION,
    legacyThinCut: !state.currentEndlessThinCut && (state.conquestVersion ?? 0) < THIN_CUT_TUNING_CONQUEST_VERSION,
    legacyRushNightshade: !state.currentEndlessRushNightshade && (state.conquestVersion ?? 0) < RUSH_NIGHTSHADE_CONQUEST_VERSION,
    legacyVeilbreaker: !state.currentEndlessVeilbreaker && (state.conquestVersion ?? 0) < VEILBREAKER_CONQUEST_VERSION,
    legacyRuinShelter: !state.currentEndlessFortify && (state.conquestVersion ?? 0) < FORTIFY_CONQUEST_VERSION,
    legacyUnheldConsumables: !state.currentEndlessHeldConsumables && (state.conquestVersion ?? 0) < HELD_CONSUMABLES_CONQUEST_VERSION,
    legacyKeepsake: !state.currentEndlessKeepsakeAll && (state.conquestVersion ?? 0) < KEEPSAKE_ALL_CONQUEST_VERSION,
    borrowedStats: runGiftStats(state),
    legendaryGiftDrawPenalty: acceptedLegendaryGiftDraw(state),
    legendaryGiftToll: acceptedLegendaryToll(state),
    ...(state.pandoraEffect && { pandoraEffect: state.pandoraEffect }),
    ...(state.matchGirlCurse && { additionalWorldCurse: state.matchGirlCurse }),
  ...(state.blackNoteCurse && { blackNoteCurse: state.blackNoteCurse }),
  ...(state.storyCurioCurses && { storyCurioCurses: state.storyCurioCurses }),
    traits: state.character.traits, equipment: state.character.equipment,
    ...(state.character.traitNodes && { traitNodes: state.character.traitNodes }),
    ...(state.character.skillPicks && { skillPicks: state.character.skillPicks }),
    heroIds: first.heroIds, ...(first.homeRows && { homeRows: first.homeRows }), formation: ambush || startsHome ? 'home' : 'furthest', ...campaignMoveRegion(state, battle), might: storyWaveMight(battle, area.wave, state.stop, state.conquestVersion),
    ...((state.conquestVersion ?? 0) >= 4 && { campaignRules: true }),
    ...((state.conquestVersion ?? 0) < 4 && area.battles[area.battle]?.finish !== 'endless-boss' && { legacyCombatSkills: true }),
    ...(!state.spoilsFive && area.battles[area.battle]?.finish !== 'endless-boss' && { legacyArcaneFocus: true }),
    legacyTraitLayout: state.character.legacyTraitLayout === true,
    legacyElementalScaling: area.battles[area.battle]?.finish !== 'endless-boss' && (state.conquestVersion ?? 0) < ELEMENTAL_HIT_CONQUEST_VERSION,
    seed: stopSeed(state.dailyKey, 'area-battle:' + area.stop.optionIndex + ':' + area.battle +
      ((state.conquestVersion ?? 0) >= MAP_VISITS_CONQUEST_VERSION && area.wave > 0 ? ':wave:' + area.wave : ''), state.stop),
    usesSpent: state.usesSpent,
    ...(state.deckImbues && { copyImbues: state.deckImbues }),
    ...(state.albumUtilitySlots && { albumUtilitySlots: state.albumUtilitySlots }),
  });
  const secretTrial = area.site.kind === 'secret' && area.battle === 0 && !area.restAmbush;
  const named = oneRegionScaled(state, withUnitNicknames(combat.heroes, state.conquestVersion ?? 0, regionIndexOf(state.stop), nicknameKey(state, area)));
  const blessing = area.wave === 0 ? cityBlessingOfArea(state, area) : undefined;
  const blessed = blessing ? blessLineup(named, cityBlessingSlots(blessing, named.length),
    stopSeed(rewardSeedKey(state), 'godly-city-bonus:' + area.site.name + ':' + area.battle, state.stop)) : named;
  const heroes = area.curioAmbush?.duel === 'kemor'
    ? blessed.map(unit => unit.heroId === 'kemor' ? { ...unit, hp: unit.hp * KEMOR_QUEST_MIGHT, maxHp: unit.maxHp * KEMOR_QUEST_MIGHT, might: KEMOR_QUEST_MIGHT } : unit)
    : area.site.kind === 'secret' && !area.restAmbush ? blessed.map(markSecretRetreat) : blessed;
  const sunTrial = secretTrial && area.site.secretBoss === 'holyDragon';
  const unblessed = secretTrial && area.site.secretBoss === 'sloth' ? shrineFrost(combat.player) : combat.player;
  const openingGuard = area.wave === 0 ? storyCurioOpeningGuardAmount(combat.player.storyCurioFight) : 0;
  const player = openingGuard ? addFixedGuard(unblessed, openingGuard) : unblessed;
  return { ...state, ...(orderForFight && { curioDrawOrder: [] }), ...(battle.finish === 'region-boss' && area.wave === battle.waves.length - 1 && { facedRegionBoss: true as const }),
    area, phase: { kind: 'combat', stop: area.stop, combat: {
    ...combat, player: state.shrineBlessedFights ? { ...player, shrineDamagePercent: SHRINE_DAMAGE_BONUS } : player, heroes, waveArrival: !sunTrial && !ambush && !startsHome && (area.wave === 0 || !freshWaveTurns(state)), ...(ambush && { ambushStrike: true as const }),
    ...(sunTrial && { surviveUntilTurn: combat.turn + SUN_TRIAL_TURNS }),
  } } };
}

// --- CITY GODLY BLESSING ---
/** The blessed unit of the current City / Capital fight (side fights and ambushes have none). */
function cityBlessingOfArea(state: RunState, area: AreaProgress): CityBlessing | undefined {
  if (area.curioAmbush || area.restAmbush) return undefined;
  return cityGodlyBlessingOf({ run: state, stop: state.stop, site: area.site, option: area.stop.optionIndex ?? 0,
    battle: area.battles[area.battle], battleIndex: area.battle });
}

/**
 * Blessing III's Legendary (Sam: "legendary equipment or cards"): a seeded coin
 * flip picks equipment or a card; a full bag or no free equipment falls back to a card.
 */
function godlyLegendaryPrize(state: RunState, area: AreaProgress, deck: readonly CardId[]): { item?: ReturnType<typeof randomStoryCurioLegendaryEquipment>; card?: CardId } {
  const key = 'godly-city:' + area.site.name + ':' + area.battle;
  const [coin] = nextInt(stopSeed(rewardSeedKey(state), key + ':prize', state.stop), 2);
  const item = coin === 0 ? randomStoryCurioLegendaryEquipment(state, key) : undefined;
  if (item) return { item };
  const pool = cardsOfRarity('legendary').filter(id => !isUniqueInDeck(deck, id) && !legacyUtilityExclusions(state).includes(id));
  const [card] = pickOne(stopSeed(rewardSeedKey(state), key + ':card', state.stop), pool);
  return card ? { card } : {};
}

/** Enters the chosen stop: starts a fight, or opens the grave or altar. */
const enterStop = (state: RunState, stop: Stop, approach?: AreaApproach): RunState => {
  if (stop.site) {
    const route = buildAreaBattles(stop.site, state.dailyKey, state.stop, stop.optionIndex ?? 0, state.conquestVersion, approach, state.character.level, isDailyCity(state));
    const battles = stop.site.secretBoss === 'previousLordOfWrath' && state.redTrail?.key
      ? route.filter(battle => battle.finish === 'secret-boss') : route;
    const area = { site: stop.site, stop, battles, battle: 0, wave: 0, ...(approach !== undefined && { approach }) };
    return beginAreaBattle(state, state.shortBattleTrials ? withShortBattleTrials(state, area) : area);
  }
  if (stop.kind === 'greed-bargain') return { ...state, phase: { kind: 'greed-bargain' } };
  if (stop.kind === 'grave') return { ...state, phase: { kind: 'grave' } };
  if (stop.kind === 'altar') {
    const offers = rollOffers(
      stopSeed(state.dailyKey, 'altar', state.stop),
      'altar',
      guardExpansionExclusions(state),
      undefined,
      state.character.skillPicks,
      runOwnedCards(state), undefined, !!state.deckImbues, undefined, undefined, undefined, cardOfferBonus(state.character.equipment), state.character.legacyTraitLayout, hasRunGuardExpansion(state)
    );
    return { ...state, phase: { kind: 'altar', offers } };
  }
  const combat = startCombat({
    legacyRetainNodes: !!state.character.legacyRetainNodes,
    legacyEnduranceDraw: !!state.character.legacyEnduranceDraw,
    balancedTraitBoard: !!state.character.balancedTraitBoard,
    arcaneCharge: !!state.character.arcaneCharge,
    edgeArms: !!state.character.edgeArms,
    specificArms: !!state.character.specificArms,
    legacyIceSummonDurability: (state.conquestVersion ?? 0) < ICE_SUMMON_HP_CONQUEST_VERSION,
    legacyIceSummonScaling: (state.conquestVersion ?? 0) < MAGIC_ICE_SUMMONS_CONQUEST_VERSION,
    legacyFrostSummons: (state.conquestVersion ?? 0) < FROST_SUMMONS_CONQUEST_VERSION,
    legacyFrostPenalty: (state.conquestVersion ?? 0) < FROST_VULNERABILITY_CONQUEST_VERSION,
    legacyArmorBreak: (state.conquestVersion ?? 0) < ARMOR_BREAK_CONQUEST_VERSION,
    legacyStagArmorBreak: (state.conquestVersion ?? 0) < STAG_ARMOR_BREAK_CONQUEST_VERSION,
    legacyHalfArmorRecovery: (state.conquestVersion ?? 0) < ARMOR_THREE_QUARTERS_CONQUEST_VERSION,
    legacyPerHitBleed: (state.conquestVersion ?? 0) < ATTACK_BLEED_CONQUEST_VERSION,
    legacyBaseDraw: (state.conquestVersion ?? 0) < SIX_CARD_DRAW_CONQUEST_VERSION,
    boltReloads: (state.conquestVersion ?? 0) >= BOLT_RELOAD_CONQUEST_VERSION,
    legacyRangeRules: (state.conquestVersion ?? 0) < RANGE_DAMAGE_CONQUEST_VERSION,
    legacyStoryPolish: (state.conquestVersion ?? 0) < STORY_POLISH_CONQUEST_VERSION,
    siegeCloseKnockback: (state.conquestVersion ?? 0) >= SIEGE_CLOSE_KNOCKBACK_CONQUEST_VERSION,
    legacySiegePull: !state.currentEndlessNoSiegePull && (state.conquestVersion ?? 0) < NO_SIEGE_PULL_CONQUEST_VERSION,
    approvedSignatureCombos: (state.conquestVersion ?? 0) >= APPROVED_ROSTER_CONQUEST_VERSION,
    rangerRework: (state.conquestVersion ?? 0) >= RANGER_REWORK_CONQUEST_VERSION,
    yulaelLastStand: (state.conquestVersion ?? 0) >= YULAEL_LAST_STAND_CONQUEST_VERSION,
    yulaelStrikeTuning: (state.conquestVersion ?? 0) >= YULAEL_STRIKE_TUNING_CONQUEST_VERSION,
    yulaelConcentrateKit: (state.conquestVersion ?? 0) >= YULAEL_CONCENTRATE_CONQUEST_VERSION,
    yulaelBleedKit: (state.conquestVersion ?? 0) >= YULAEL_BLEED_CONQUEST_VERSION,
    paladinKit: (state.conquestVersion ?? 0) >= PALADIN_OFFICER_CONQUEST_VERSION,
    legacyRangerSwift: rangerHasSwift(state.conquestVersion ?? 0),
    runWideUses: usesLastAllRun(state),
    legacyEnergyAccuracy: (state.conquestVersion ?? 0) < ENERGY_ACCURACY_CONQUEST_VERSION,
    legacyCombatSkills: (state.conquestVersion ?? 0) < 4,
    legacyInquisitor: (state.conquestVersion ?? 0) < INQUISITOR_KIT_CONQUEST_VERSION,
    legacyFormation: (state.conquestVersion ?? 0) < HYBRID_FORMATION_CONQUEST_VERSION,
    legacyUnitStats: (state.conquestVersion ?? 0) < GILDED_BANDS_CONQUEST_VERSION,
    legacyChargeMomentum: (state.conquestVersion ?? 0) < MOMENTUM_STACK_CONQUEST_VERSION,
    legacyFreeMoves: !state.currentEndlessPaidMoves && (state.conquestVersion ?? 0) < PAID_MOVES_CONQUEST_VERSION,
    legacyWideUnits: keepsWideUnits(state),
    legacyDoubleDamage: !state.currentEndlessDoubleDamage && (state.conquestVersion ?? 0) < DOUBLE_DAMAGE_CONQUEST_VERSION,
    legacyDodgeRoll: !state.currentEndlessParryRoll && (state.conquestVersion ?? 0) < PARRY_ROLL_CONQUEST_VERSION,
    // Defensive Maneuvers ships with the Guard expansion; old signed combat keeps its own rules.
    defensiveManeuvers: hasRunGuardExpansion(state),
    shockShedOnMove: hasMovementShockShed(state),
    shockPerAttack: hasAttackShock(state),
    parryDecay: hasParryDecay(state),
    deferLastingRecycle: defersLastingRecycle(state),
    pinHoldsFormation: hasParryDecay(state), // Both changes share the same issued-turn rules.
    unifiedAloft: hasUnifiedAloft(state),
    rioWatchtowerKit: hasRioWatchtowerKit(state),
    rioReducedDive: hasReducedRioDive(state),
    rioMidlinePhase: hasRioMidlinePhase(state),
    rioSkiesSeals: hasRioSkiesSeals(state),
    rioAirKit: hasRioAirKit(state),
    lightningAspect: hasLightningAspect(state),
    rioThundercry: hasRioThundercry(state),
    rioChargeApproach: hasRioChargeApproach(state),
    rioAloftLightning: hasRioAloftLightning(state),
    rioLingeringLightning: hasLingeringRioLightning(state),
    reveredSovereign: hasReveredSovereign(state),
    artusSupport: hasArtusSupport(state),
    artusMidline: hasArtusMidline(state),
    artusEarlyLeo: hasArtusEarlyLeo(state),
    artusLeoWards: hasArtusLeoWards(state),
    tyrellSwordsman: hasTyrellSwordsman(state),
    rioHorizonDive: hasRioHorizonDive(state),
    legacyCardTuning: !state.currentEndlessCardTuning && (state.conquestVersion ?? 0) < CARD_TUNING_CONQUEST_VERSION,
    legacyScytheEbb: !state.currentEndlessScytheEbb && (state.conquestVersion ?? 0) < SCYTHE_EBB_CONQUEST_VERSION,
    legacyAngelHeart: !state.currentEndlessAngelHeart && (state.conquestVersion ?? 0) < ANGEL_HEART_TUNING_CONQUEST_VERSION,
    legacyWhisperblade: !state.currentEndlessWhisperblade && (state.conquestVersion ?? 0) < WHISPERBLADE_TUNING_CONQUEST_VERSION,
    legacyFollowUp: !state.currentEndlessFollowUp && (state.conquestVersion ?? 0) < FOLLOW_UP_TUNING_CONQUEST_VERSION,
    legacyBash: !state.currentEndlessBash && (state.conquestVersion ?? 0) < BASH_LEVELS_CONQUEST_VERSION,
    legacyThinCut: !state.currentEndlessThinCut && (state.conquestVersion ?? 0) < THIN_CUT_TUNING_CONQUEST_VERSION,
    legacyRushNightshade: !state.currentEndlessRushNightshade && (state.conquestVersion ?? 0) < RUSH_NIGHTSHADE_CONQUEST_VERSION,
    legacyVeilbreaker: !state.currentEndlessVeilbreaker && (state.conquestVersion ?? 0) < VEILBREAKER_CONQUEST_VERSION,
    legacyRuinShelter: !state.currentEndlessFortify && (state.conquestVersion ?? 0) < FORTIFY_CONQUEST_VERSION,
    legacyUnheldConsumables: !state.currentEndlessHeldConsumables && (state.conquestVersion ?? 0) < HELD_CONSUMABLES_CONQUEST_VERSION,
    legacyKeepsake: !state.currentEndlessKeepsakeAll && (state.conquestVersion ?? 0) < KEEPSAKE_ALL_CONQUEST_VERSION,
    borrowedStats: runGiftStats(state),
    legendaryGiftDrawPenalty: acceptedLegendaryGiftDraw(state),
    legendaryGiftToll: acceptedLegendaryToll(state),
    legacyArcaneFocus: !state.spoilsFive,
    legacyTraitLayout: state.character.legacyTraitLayout === true,
    legacyElementalScaling: (state.conquestVersion ?? 0) < ELEMENTAL_HIT_CONQUEST_VERSION,
    ...(state.pandoraEffect && { pandoraEffect: state.pandoraEffect }),
    ...(state.matchGirlCurse && { additionalWorldCurse: state.matchGirlCurse }),
  ...(state.blackNoteCurse && { blackNoteCurse: state.blackNoteCurse }),
  ...(state.storyCurioCurses && { storyCurioCurses: state.storyCurioCurses }),
    traits: state.character.traits,
    ...(state.character.traitNodes && { traitNodes: state.character.traitNodes }),
    ...(state.character.skillPicks && { skillPicks: state.character.skillPicks }),
    equipment: state.character.equipment,
    hp: state.hp,
    maxHp: state.maxHp,
    deck: state.deck,
    ...(state.curioDrawOrder?.length && { curioDrawOrder: state.curioDrawOrder }),
    heroIds: stop.heroIds,
    ...campaignMoveRegion(state),
    might: mightAt(state.stop),
    seed: stopSeed(state.dailyKey, 'combat', state.stop),
    usesSpent: state.usesSpent,
    ...(state.deckImbues && { copyImbues: state.deckImbues }),
    ...(state.albumUtilitySlots && { albumUtilitySlots: state.albumUtilitySlots }),
  });
  return { ...state, ...(state.curioDrawOrder?.length && { curioDrawOrder: [] }), phase: { kind: 'combat', stop, combat } };
};

/** Which reward odds a won fight uses (elites and champions pay better). */
const rewardSourceOf = (stop: Stop): 'horde' | 'elite' | 'champion' =>
  stop.kind === 'elite' || stop.kind === 'champion' ? stop.kind : 'horde';

/** HP damage every hero of this fight took, standing or fallen (each fight starts them at 0). */
const damageDealtInFight = (combat: CombatState): number =>
  [...combat.heroes, ...combat.fallen].reduce((total, hero) => total + hero.damageTaken, 0);

/** Adds the finished fight's numbers to the run's totals. */
const tallyFight = (
  stats: RunStats,
  combat: CombatState,
  won: boolean,
  isRegionBoss: boolean,
  waves: number
) => ({
  wavesCleared: stats.wavesCleared + waves,
  heroesSlain: stats.heroesSlain + combat.slain,
  regionsConquered:
    stats.regionsConquered + (won && isRegionBoss ? 1 : 0),
  turns: stats.turns + combat.turn,
  damageDealt: (stats.damageDealt ?? 0) + damageDealtInFight(combat),
});

/**
 * Checks a fight after each action. While it is ongoing the new combat
 * state is stored; once it ends the run moves to rewards or to defeat.
 */
const finishRun = (state: RunState, battlefield?: { stop: Stop; combat: CombatState }): RunState => {
  return { ...state, ringDrops: [], phase: { kind: 'fallen', ...(battlefield && { battlefield }) } };
};

/** The run's Rare-or-better offset, or undefined for runs older than the pity rule. */
const rareOffsetOf = (state: RunState): number | undefined =>
  (state.conquestVersion ?? 0) >= RARE_PITY_CONQUEST_VERSION ? state.rareOffset ?? RARE_OFFSET.start : undefined;

/** 1–5 wave regular fights use Normal odds, 10+ waves use Elite, actual bosses always use Boss. */
const previewRewardSource = (source: 'horde' | 'elite' | 'champion', battle: AreaBattle | undefined) =>
  source === 'elite' && battle && battle.waves.length < BATTLE_WAVES.regimental ? 'horde' : source;

/** Roll boss choices from the encounter tier without touching loot or victory receipts. */
function freshBossRerollOffers(
  state: RunState, seed: RngState, rarity: BossCardRarity, count: number, previous: readonly CardId[],
  deck = state.deck,
): CardId[] {
  return rollBossCardOffers(seed, rarity, regionIndexOf(state.stop), {
    exclude: [...previous, ...legacyUtilityExclusions(state)], classMatch: rewardClassMatch(state), omitImbues: true,
    skillPicks: state.character.skillPicks, deck: runOwnedCards(state, deck), specialImbues: !!state.deckImbues,
    offerCount: count, strictBossRarity: true, guardExpansion: hasRunGuardExpansion(state),
  });
}

const settleCombat = (
  state: RunState,
  stop: Stop,
  combat: CombatState,
  afterRespite = false,
  playedUtility = false,
  wavePreviouslySettled = false
): RunState => {
  if (combat.player.equipment && combat.player.equipment !== state.character.equipment) state = { ...state, character: { ...state.character, equipment: combat.player.equipment } };
  const area = state.area;
  const battle = area?.battles[area.battle];
  const outcome = combatOutcome(combat);
  if (state.storyCurioModifiers && combat.player.storyCurioRevive === 'spent' && combat.player.storyCurioGuardReviveSource) {
    const storyCurioModifiers = consumeStoryCurioOpeningGuardRevive(state.storyCurioModifiers, combat.player.storyCurioGuardReviveSource);
    if (storyCurioModifiers !== state.storyCurioModifiers) state = { ...state, storyCurioModifiers };
  }
  if (state.storyCurioRevive && combat.player.storyCurioRevive === 'spent' && !combat.player.storyCurioGuardReviveSource) {
    const { storyCurioRevive: _spent, ...rest } = state;
    state = rest;
  }
  if (!afterRespite && state.phase.kind === 'combat' && combat === state.phase.combat) return state;
  if (!wavePreviouslySettled && (state.conquestVersion ?? 0) >= CAPACITY_GOALS_CONQUEST_VERSION) {
    const previous = state.phase.kind === 'combat' ? state.phase.combat : undefined;
    const destroyed = (combat.copies?.destroyed.length ?? combat.exhausted.length) -
      (previous?.copies?.destroyed.length ?? previous?.exhausted.length ?? 0);
    const work = Math.max(Number(playedUtility), destroyed, 0);
    if (work || combat.fallen.length > 0) state = {
      ...state, capacityCardWork: (state.capacityCardWork ?? 0) + work,
      capacityCardsDestroyed: (state.capacityCardsDestroyed ?? 0) + Math.max(destroyed, 0),
      capacitySeenUnits: [...new Set([...(state.capacitySeenUnits ?? []), ...combat.fallen.map(unit => unit.heroId)])],
    };
  }
  const lost = (combat.copies?.destroyed ?? []).flatMap(copy => {
    const slot = state.albumUtilitySlots?.[copy];
    return slot === undefined ? [] : [slot];
  });
  if (combat.consumedAlbumUtilitySlots?.length || lost.length) {
    state = { ...state, consumedAlbumUtilitySlots: [...new Set([
      ...(state.consumedAlbumUtilitySlots ?? []), ...(combat.consumedAlbumUtilitySlots ?? []), ...lost,
    ])] };
  }
  if (outcome === 'ongoing') return { ...state, phase: { kind: 'combat', stop, combat } };
  const won = outcome === 'won';
  const resets = area && battle && storyWaveResets(state, area, battle);
  if (won && !afterRespite && area && battle && (((state.conquestVersion ?? 0) >= 3 &&
      (state.conquestVersion ?? 0) < MAP_VISITS_CONQUEST_VERSION) || battle.finish === 'endless-boss') &&
      (area.wave + 1) % BATTLE_WAVES.skirmish === 0) {
    const stash = battle.finish === 'endless-boss' ? state.dailyStash : undefined;
    if (stash?.length) {
      const { dailyStash: _returned, ...rest } = state;
      return { ...rest, area: { ...area, respite: { returned: stash.length } },
        phase: { kind: 'combat', stop, combat: returnCopies(combat, state.deck, stash) } };
    }
    return { ...state, area: { ...area, respite: {} }, phase: { kind: 'combat', stop, combat } };
  }
  if (!wavePreviouslySettled && won && area && state.secretProgress && regionIndexOf(state.stop) === 7 && area.site.kind !== 'secret') {
    const riders = combat.fallen.filter(unit => unit.heroId === 'wyvernRider').length;
    if (riders) state = { ...state, secretProgress: { ...state.secretProgress, riders: (state.secretProgress.riders ?? 0) + riders } };
  }
  if (won && area && battle && area.wave + 1 < battle.waves.length) {
    return { ...state, area: { ...area, wavePending: true }, phase: { kind: 'combat', stop, combat } };
  }

  const isRegionBoss = battle ? battle.finish === 'region-boss' : stop.kind === 'champion';
  const source = battle ? battle.finish === 'elite' ? 'elite' : 'champion' : rewardSourceOf(stop);
  const stats = tallyFight(state.stats, combat, won, isRegionBoss, (area?.waveBase ?? 0) + (area?.separateBossWave || resets ? 0 : area?.wave ?? 0) + Number(won));
  if (!won) return finishRun({ ...state, hp: 0, stats }, { stop, combat });

  // Reached only for the final wave of a won encounter. Capital guards, ordinary
  // Curio ambushes, and siege trials are not named boss fights.
  if (!state.wonRecoveryBoss && (isRegionBoss || battle?.finish === 'location-boss' ||
      battle?.finish === 'secret-boss' || battle?.finish === 'dragon-boss' ||
      area?.curioAmbush?.duel === 'kemor' || area?.curioAmbush?.prize)) {
    state = { ...state, wonRecoveryBoss: true };
  }

  const victoriesToWake = STORY_CURIO_RELICS.falseNorth.wakeAfterVictories;
  const falseNorthActive = state.falseNorthWins !== undefined && state.falseNorthWins >= victoriesToWake;
  // Count every completed Story battle win, including goldless ambushes and side battles.
  if (state.falseNorthWins !== undefined && !falseNorthActive) state = { ...state, falseNorthWins: state.falseNorthWins + 1 };
  const bentMercy = STORY_CURIO_RELICS.bentMercy;
  if (!state.bentMercySpent && state.storyCurioRelics?.includes('bentMercy') &&
      combat.player.hp > 0 && combat.player.hp * 100 < state.maxHp * bentMercy.onlyBelowHpPercent) {
    const restore = Math.ceil(state.maxHp * bentMercy.restoreHpPercent / 100);
    state = { ...state, bentMercySpent: true };
    combat = { ...combat, player: { ...combat.player, hp: Math.min(state.maxHp, combat.player.hp + restore) } };
  }

  if (state.storyCurioModifiers && combat.player.storyCurioFight && (state.conquestVersion ?? 0) >= STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION) {
    state = { ...state, storyCurioModifiers: finishStoryCurioFight(state.storyCurioModifiers, combat.player.storyCurioFight) };
  }
  if (state.shrineBlessedFights) state = { ...state, shrineBlessedFights: state.shrineBlessedFights - 1 };
  const waves = battle?.waves.length;
  // GODLY BLESSING SPOILS: a blessed city fight pays more (one table in cityGodlyBlessing.ts).
  const godlyBlessing = area && cityBlessingOfArea(state, area)?.tier;
  const godlyReward = godlyFightReward(godlyBlessing);
  const baseXp = (state.conquestVersion ?? 0) >= 4 && battle && battle.finish !== 'endless-boss'
    ? regionBattleXp(isOneRegionDaily(state) ? 0 : regionIndexOf(state.stop), state.character.level, waves, state.conquestVersion) : undefined;
  const campaignXp = baseXp === undefined ? undefined : Math.round(baseXp * godlyReward.xpMultiplier);
  const character = awardCharacterVictory(state.character, rankedDailyXp(state, campaignXp ?? XP_PER_VICTORY * battleRewardMultiplier(waves)));
  const levelsGained = character.level - state.character.level;
  const isChampion = source === 'champion';
  const bossWins = character.ringProgress.bossWins + (isRegionBoss ? 1 : 0);
  const victoryHeal = isRegionBoss ? CHAMPION_VICTORY_HEAL : 0;
  const rewardKey = area ? 'reward:area:' + area.battle : 'reward';
  const copies = combat.copies;
  const survivors = state.deck.map((_, index) => index).filter(index => !copies?.destroyed.includes(index));
  const deck = copies ? survivors.map(index => state.deck[index]!) : deckWithout(state.deck, combat.exhausted);
  const redTrailVictory = battle?.finish === 'secret-boss' && area?.site.secretBoss === 'previousLordOfWrath' && state.redTrail?.key && !state.redTrail.won;
  const foundCards = area?.finds?.filter(id => !runOwnsUnique(state, deck, id)) ?? [];
  if (redTrailVictory) foundCards.push('sinWrathLegendary');
  const godlyPrize = area && godlyReward.legendary ? godlyLegendaryPrize(state, area, deck) : undefined;
  if (godlyPrize?.card) foundCards.push(godlyPrize.card);
  const rewardedDeck = [...deck, ...foundCards];
  const deckImbues = copies ? remapImbues(copies.gifts, survivors) : undefined;
  const ambush = area?.restAmbush ?? area?.curioAmbush;
  if (ambush) {
    const prize = area?.curioAmbush?.prize;
    const rewarded = prize ? { ...character, inventory: [...character.inventory, prize] } : character;
    const kemorWon = area?.curioAmbush?.duel === 'kemor';
    const kemorCard: CardId = (state.conquestVersion ?? 0) >= FIERY_CORRUPTION_CONQUEST_VERSION ? 'corruptedSun' : 'cinderDecree';
    const prizeCard = kemorWon && !runOwnsUnique(state, deck, kemorCard) ? kemorCard : undefined;
    const scene = ambush.phase.kind === 'area-camp' ? ambush.phase.storyCurio : undefined;
    const phase = prizeCard && scene?.result ? {
      ...ambush.phase, storyCurio: { ...scene, result: { ...scene.result, card: prizeCard } },
    } : ambush.phase;
    return { ...state, area: ambush.area, phase, hp: combat.player.hp,
      ...(kemorWon && { kemorDefeated: true as const }),
      stats, character: rewarded, deck: prizeCard ? [...deck, prizeCard] : deck, ...remapGiftedCopies(state, survivors), ...(deckImbues && { deckImbues }), usesSpent: combat.player.legacyCombatSkills ? combat.usesSpent : runUsesSpent(combat.usesSpent, combat.player.legacyStoryPolish, combat.player.runWideUses) };
  }
  if (area?.branchCombat) {
    const { branchCombat, ...progress } = area;
    const restored = { ...progress, battle: branchCombat.battle, wave: branchCombat.wave,
      battles: area.battles.slice(0, -1), branchWon: { battle: branchCombat.battle, room: branchCombat.room,
        ...(branchCombat.manualCurio && { visitManually: true as const }) } };
    const resumed = { ...state, area: restored, phase: branchCombat.camp, hp: combat.player.hp,
      stats, character, deck, ...remapGiftedCopies(state, survivors), ...(deckImbues && { deckImbues }), usesSpent: combat.player.legacyCombatSkills ? combat.usesSpent : runUsesSpent(combat.usesSpent, combat.player.legacyStoryPolish, combat.player.runWideUses) };
    const { event: _previousEvent, ...map } = branchCombat.camp;
    const visit: TrialReturn['visit'] = branchCombat.manualCurio ? undefined : { type: 'areaCamp', choice: 'explore', room: branchCombat.room, ...(branchCombat.chooseReward && {chooseReward:true}),
      ...(branchCombat.eventLibrary && {eventLibrary:true}), ...(branchCombat.shopMap && {shopMap:true}), ...(branchCombat.worldStock && {worldStock:true}), ...(branchCombat.curatedEvents && {curatedEvents:true}), ...(branchCombat.currentShopStock && {currentShopStock:true}), ...(branchCombat.discountLimitedUses && {discountLimitedUses:true}) };
    // BATTLE TRIALS: a Challenge, Gauntlet or Siege pays Gold and a card pick first, then returns to the lane's stop.
    // SKIRMISH SPOILS: from v125 a plain side Skirmish pays Horde Spoils the same way.
    if (battle?.trial || (battle && (state.conquestVersion ?? 0) >= SKIRMISH_SPOILS_CONQUEST_VERSION))
      return trialSpoils(resumed, battle.trial, branchCombat, { camp: visit ? branchCombat.camp : map, ...(visit && { visit }) },
        { waves: battle.waves.length, campaignXp, levelsGained });
    if (!visit) return { ...resumed, phase: map };
    return visitAreaCamp(resumed, visit);
  }
  const classSpoils = (state.conquestVersion ?? 0) >= CLASS_SPOILS_CONQUEST_VERSION;
  const bonusImbue = !classSpoils && copies && isChampion && nextInt(stopSeed(rewardSeedKey(state), 'champion-imbue-drop', state.stop), 100)[0] < 35
    ? pickOne(stopSeed(rewardSeedKey(state), 'champion-imbue-card', state.stop), IMBUE_CARDS)[0] : undefined;
  const secretVictory = battle?.finish === 'secret-boss' && state.secretProgress;
  const secretIndex = regionIndexOf(state.stop);
  const finalSin = area?.site.secretBoss;
  const secretProgress = secretVictory ? {
    ...secretVictory,
    completed: [...(secretVictory.completed ?? []), secretIndex],
    ...(isSinId(finalSin) && { defeatedSins: [...new Set([...(secretVictory.defeatedSins ?? []), finalSin])] }),
  } : state.secretProgress;
  const releaseExclusions = legacyUtilityExclusions(state);
  const rare = secretVictory && pickDistinct(stopSeed(rewardSeedKey(state), 'secret-reward', state.stop),
    cardsOfRarity('rare').filter(id => !releaseExclusions.includes(id) && !isUniqueInDeck(rewardedDeck, id) && (!classSpoils ||
      (!isStorySpoilsImbue(id) && (CAMPAIGN_CARD_REGIONS[id] ?? -1) <= secretIndex))), 1)[0][0];
  const aftermath = secretVictory && secretAftermath(secretIndex, (state.conquestVersion ?? 0) >= DAWNFIRE_PRIDE_CONQUEST_VERSION);
  if (area?.site.kind === 'secret' && battle?.finish !== 'secret-boss' && area.battle + 1 < area.battles.length) {
    return beginAreaBattle({ ...state, hp: combat.player.hp, deck: rewardedDeck, stats, ...remapGiftedCopies(state, survivors),
      ...(deckImbues && { deckImbues }), usesSpent: combat.player.legacyCombatSkills ? combat.usesSpent : runUsesSpent(combat.usesSpent, combat.player.legacyStoryPolish, combat.player.runWideUses),
    }, { ...area, battle: area.battle + 1, wave: 0, wavePending: false });
  }
  const rewardSeed = stopSeed(rewardSeedKey(state), rewardKey, state.stop);
  const storyPreview = (state.conquestVersion ?? 0) >= 4 && battle?.finish !== 'endless-boss';
  const bossCardRarity = (state.conquestVersion ?? 0) >= MAP_VISITS_CONQUEST_VERSION
    ? battle?.finish === 'region-boss' ? 'legendary' : battle?.finish === 'location-boss' ? 'epic' : undefined
    : undefined;
  const spoils = hellGiftRewardBonuses(state.artifacts, (state.conquestVersion ?? 0) >= HELL_RELICS_CONQUEST_VERSION);
  const offerBonus = cardOfferBonus(character.equipment) + (spoils.cardChoices ?? 0) + (combineWorldCurseRules(state.pandoraEffect, state.matchGirlCurse, state.blackNoteCurse, ...(state.storyCurioCurses ?? []))?.cardChoices ?? 0);
  const classMatch = classSpoils ? rewardClassMatch(state) : undefined;
  const allowsBossRerolls = (state.conquestVersion ?? 0) >= BOSS_CARD_REROLLS_CONQUEST_VERSION;
  const storySpoils = !bossCardRarity && storyPreview
    ? rollStoryPreviewSpoils(rewardSeed, battle?.trial ?? previewRewardSource(source, battle), regionIndexOf(state.stop), {
        exclude: rare ? [...releaseExclusions, rare] : releaseExclusions, starter: classSpoils ? undefined : state.rewardStarter, classMatch, omitImbues: classSpoils, skillPicks: state.character.skillPicks,
        deck: runOwnedCards(state, rewardedDeck), specialImbues: !!copies, ...(spoils.legendaryPoints && { legendaryPoints: spoils.legendaryPoints }),
        offerCount: (!classSpoils && state.spoilsFive ? 5 : OFFER_SIZE) + offerBonus,
        regionalRarity: (state.conquestVersion ?? 0) >= REGIONAL_SPOILS_CONQUEST_VERSION, guardExpansion: hasRunGuardExpansion(state),
        rareOffset: rareOffsetOf(state),
      })
    : undefined;
  const offers = bossCardRarity
    ? rollBossCardOffers(rewardSeed, bossCardRarity, regionIndexOf(state.stop), {
        starter: classSpoils ? undefined : state.rewardStarter, classMatch, omitImbues: classSpoils, skillPicks: state.character.skillPicks,
        deck: runOwnedCards(state, rewardedDeck), specialImbues: !!copies, exclude: classMatch && rare ? [...releaseExclusions, rare] : releaseExclusions,
        offerCount: OFFER_SIZE + offerBonus, strictBossRarity: allowsBossRerolls, guardExpansion: hasRunGuardExpansion(state),
      })
    : storySpoils ? storySpoils.offers
    : rollOffers(rewardSeed, source, guardExpansionExclusions(state), state.rewardStarter, state.character.skillPicks, rewardedDeck, undefined, !!copies, waves, area?.pushes,
        (state.conquestVersion ?? 0) >= 4 ? regionIndexOf(state.stop) : undefined, offerBonus, state.character.legacyTraitLayout, hasRunGuardExpansion(state));
  let rewardOffers = rare ? [rare, ...offers.filter(id => id !== rare)].slice(0, offers.length) : offers;
  if (rare && classMatch && !rewardOffers.some(id => matchesStoryRewardClass(id, classMatch))) {
    const classCard = offers.find(id => matchesStoryRewardClass(id, classMatch));
    if (classCard && rewardOffers.length) rewardOffers = [...rewardOffers.slice(0, -1), classCard];
  }
  const isFinale = area?.site.kind === 'capital' && isRegionBoss && isFinalRegion(state);
  const bossLoot = (state.conquestVersion ?? 0) >= 5 ? rollBossEquipment(battle,
    stopSeed(rewardSeedKey(state), 'boss-gear:' + state.attempt + ':' + area?.site.name + ':' + area?.battle, state.stop), character.inventory, combat.equipmentCounters?.bossDropPenalty, pandoraTrade(state.pandoraEffect).bossDropPoints) : undefined;
  const curseRules = combineWorldCurseRules(state.pandoraEffect, state.matchGirlCurse, state.blackNoteCurse, ...(state.storyCurioCurses ?? []));
  // Freeze effective artifact math on each receipt; three subsequently logged wins stay untouched.
  const artifactGoldPercent = falseNorthActive
    ? ((spoils.battleGoldPercent ?? 0) + 100) * STORY_CURIO_RELICS.falseNorth.battleGoldMultiplier - 100
    : spoils.battleGoldPercent;
  const worldCurseGoldPercent = combineWorldCurseRules(state.matchGirlCurse, state.blackNoteCurse, ...(state.storyCurioCurses ?? []))?.battleGoldPercent;
  const canReroll = classSpoils && storyPreview && !aftermath &&
    (!bossCardRarity || (allowsBossRerolls && rewardOffers.length > 0 &&
      freshBossRerollOffers(state, rewardSeed, bossCardRarity, 1, rewardOffers, rewardedDeck).length > 0));
  const hasRegionReroll = !!curseRules?.regionReroll && !state.worldCurseRerollRegions?.includes(regionIndexOf(state.stop));
  const takesFirstReroll = !!curseRules?.firstRerollPenalty && !state.worldCurseFirstRerollApplied;
  const bossGoldPenalty = (state.conquestVersion ?? 0) >= 5 ? combat.equipmentCounters?.bossGoldPenalty : undefined;
  // A v96 city entry trial pays trial drop odds; lane -1 marks a main-path fight.
  const receipt: GoldVictory = { stop: state.stop, encounter: source, ...(area && { battle: area.battle }),
    ...(battle?.trial && { trial: { kind: battle.trial, lane: -1 } }),
    ...(waves && battleRewardMultiplier(waves) > 1 && { waves }), ...(area?.pushes && { pushes: area.pushes }),
    ...(campaignXp !== undefined && { xp: campaignXp }), ...(bossGoldPenalty && { bossGoldPenalty }),
    ...(artifactGoldPercent && { artifactGoldPercent }), ...(worldCurseGoldPercent && { worldCurseGoldPercent }),
    ...(godlyBlessing && { godlyBlessing }) };
  const goldEarned = goldRewardFor(localRunGoldSeed(state), receipt.stop, receipt.encounter, state.pandoraEffect,
    receipt.battle, receipt.waves, receipt.pushes, receipt.bossGoldPenalty, receipt.artifactGoldPercent, receipt.worldCurseGoldPercent, receipt.godlyBlessing);
  return {
    ...state,
    ...(secretProgress && { secretProgress }),
    ...(redTrailVictory && { redTrail: { ...state.redTrail, won: true as const } }),
    ...(canReroll && takesFirstReroll && { worldCurseFirstRerollApplied: true as const }),
    ...(storySpoils?.rareOffset !== undefined && { rareOffset: storySpoils.rareOffset }),
    hp: Math.min(state.maxHp, combat.player.hp + healInStoryRun(state, victoryHeal, character)),
    character: { ...character, ringProgress: { ...character.ringProgress, bossWins },
      ...((bossLoot || godlyPrize?.item) && { inventory: [...character.inventory,
        ...[bossLoot, godlyPrize?.item].flatMap(item => item ? [{ id: item.id, name: item.name, slot: item.slot }] : [])] }) },
    storyRingUnlocked: isRegionBoss && bossWins <= 5 ? bossWins : undefined,
    deck: bonusImbue ? [...rewardedDeck, bonusImbue] : rewardedDeck,
    ...remapGiftedCopies(state, survivors),
    ...(deckImbues && { deckImbues }),
    usesSpent: combat.player.legacyCombatSkills ? combat.usesSpent : runUsesSpent(combat.usesSpent, combat.player.legacyStoryPolish, combat.player.runWideUses),
    stats,
    goldVictories: [...state.goldVictories, receipt],
    phase: isFinale && !bossCardRarity ? { kind: 'sealing', source: 'champion', ...(bossLoot && { bossLoot: bossLoot.id }) }
      : { kind: 'reward', offers: rewardOffers, goldEarned,
        ...(canReroll && { rerollLimit: Math.max(0, 1 + equipmentValue(character.equipment, 'rewardRerolls') + Number(hasRegionReroll) - Number(takesFirstReroll)) }),
        ...(aftermath && { secretAftermath: aftermath, rerolled: true }),
        ...(bossCardRarity && { bossCardRarity }),
        ...(isFinale && { sealsKingdom: true }),
        source, leveledUp: levelsGained > 0, ...(bossLoot && { bossLoot: bossLoot.id }), ...(battle?.trial && { trial: battle.trial }),
        ...(levelsGained > 1 && { levelsGained }), ...(bonusImbue && { bonusImbue }),
        ...(foundCards.length && { foundCards }),
        ...(godlyBlessing && { godlyBlessing }), ...(godlyPrize?.item && { godlyLoot: godlyPrize.item.id }) },
  };
};

// --- BATTLE TRIAL SPOILS ---
type TrialWin = { waves: number; campaignXp: number | undefined; levelsGained: number };

/**
 * The reward screen after a Challenge, Gauntlet or Siege: Elite Gold (x2 for
 * a 10-wave Siege), a card pick at the trial's rarity odds, and a receipt
 * whose trial raises the battle-drop chance and Equipment's share.
 * `state` is already back on the area map; picking a card returns to the lane.
 */
function trialSpoils(state: RunState, trial: BattleTrial | undefined, lane: { battle: number; room: number }, trialReturn: TrialReturn, win: TrialWin): RunState {
  const region = regionIndexOf(state.stop);
  const classSpoils = (state.conquestVersion ?? 0) >= CLASS_SPOILS_CONQUEST_VERSION;
  const spoils = hellGiftRewardBonuses(state.artifacts, (state.conquestVersion ?? 0) >= HELL_RELICS_CONQUEST_VERSION);
  const curses = combineWorldCurseRules(state.pandoraEffect, state.matchGirlCurse, state.blackNoteCurse, ...(state.storyCurioCurses ?? []));
  const offerBonus = cardOfferBonus(state.character.equipment) + (spoils.cardChoices ?? 0) + (curses?.cardChoices ?? 0);
  const rewardSeed = stopSeed(rewardSeedKey(state), 'reward:trial:' + lane.battle + ':' + lane.room, state.stop);
  const { offers, rareOffset } = rollStoryPreviewSpoils(rewardSeed, trial ?? 'horde', region, {
    exclude: legacyUtilityExclusions(state), starter: classSpoils ? undefined : state.rewardStarter, classMatch: classSpoils ? rewardClassMatch(state) : undefined,
    omitImbues: classSpoils, skillPicks: state.character.skillPicks, deck: runOwnedCards(state), specialImbues: !!state.deckImbues,
    ...(spoils.legendaryPoints && { legendaryPoints: spoils.legendaryPoints }),
    offerCount: (!classSpoils && state.spoilsFive ? 5 : OFFER_SIZE) + offerBonus,
    regionalRarity: (state.conquestVersion ?? 0) >= REGIONAL_SPOILS_CONQUEST_VERSION, guardExpansion: hasRunGuardExpansion(state), rareOffset: rareOffsetOf(state),
  });
  const worldCurseGoldPercent = combineWorldCurseRules(state.matchGirlCurse, state.blackNoteCurse, ...(state.storyCurioCurses ?? []))?.battleGoldPercent;
  const receipt: GoldVictory = { stop: state.stop, encounter: trial ? 'elite' : 'horde', battle: lane.battle,
    ...(trial ? { trial: { kind: trial, lane: lane.room } } : { lane: lane.room }),
    ...(battleRewardMultiplier(win.waves) > 1 && { waves: win.waves }), ...(win.campaignXp !== undefined && { xp: win.campaignXp }),
    ...(spoils.battleGoldPercent && { artifactGoldPercent: spoils.battleGoldPercent }), ...(worldCurseGoldPercent && { worldCurseGoldPercent }) };
  const goldEarned = goldRewardFor(localRunGoldSeed(state), receipt.stop, receipt.encounter, state.pandoraEffect,
    receipt.battle, receipt.waves, undefined, undefined, receipt.artifactGoldPercent, receipt.worldCurseGoldPercent);
  const rerollLimit = classSpoils ? Math.max(0, 1 + equipmentValue(state.character.equipment, 'rewardRerolls')) : undefined;
  return { ...state, ...(rareOffset !== undefined && { rareOffset }), goldVictories: [...state.goldVictories, receipt],
    phase: { kind: 'reward', offers, goldEarned, source: trial ? 'elite' : 'horde', ...(trial && { trial }), trialReturn, leveledUp: win.levelsGained > 0,
      ...(win.levelsGained > 1 && { levelsGained: win.levelsGained }), ...(rerollLimit !== undefined && { rerollLimit }) } };
}

/**
 * Adds the picked offer (if any) to the deck and moves on. A second
 * copy of a Unique card is never added.
 */
const takeOffer = (
  state: RunState,
  offers: CardId[],
  offerIndex: number | null
): RunState => {
  if (offerIndex !== null && offers[offerIndex] === undefined && state.phase.kind === 'reward' && state.phase.bossCardRarity) return state;
  const picked = offerIndex === null ? undefined : offers[offerIndex];
  const canAdd = picked !== undefined && !runOwnsUnique(state, state.deck, picked);
  const deck = canAdd ? [...state.deck, picked] : state.deck;
  if (state.phase.kind === 'reward' && state.phase.trialReturn) {
    const { camp, visit } = state.phase.trialReturn;
    const back = { ...state, deck, phase: camp };
    return visit ? visitAreaCamp(back, visit) : back;
  }
  if (state.phase.kind === 'reward' && state.phase.sealsKingdom) {
    const { bossLoot } = state.phase;
    return { ...state, deck, phase: { kind: 'sealing', source: 'champion', ...(bossLoot && { bossLoot }) } };
  }
  return state.area && state.area.battles[state.area.battle]?.finish !== 'endless-boss'
    ? { ...state, deck, phase: { kind: 'area-camp', explored: 0 } }
    : advanceToNextStop({ ...state, deck });
};

/** Mark immortal foes in the secret detour for a non-death presentation. */
function markSecretRetreat(unit: CombatState['heroes'][number]): CombatState['heroes'][number] {
  return isSinId(unit.heroId) || unit.heroId === 'previousLordOfWrath' ? { ...unit, secretRetreat: true } : unit;
}

/** The frozen shrine adds Frost each time another guard wave arrives. */
function shrineFrost(player: CombatState['player']): CombatState['player'] {
  return { ...player, statuses: { ...player.statuses, frost: player.statuses.frost + SHRINE_WAVE_FROST } };
}

/**
 * NEW WAVE TURNS: a wave cleared mid-turn waits for End Turn, the next wave
 * opens on a fresh player turn and acts after it, and sealed spells keep counting.
 */
export const freshWaveTurns = (state: Pick<RunState, 'conquestVersion' | 'currentEndlessWaveTurns'>): boolean =>
  (state.conquestVersion ?? 0) >= WAVE_TURN_CONQUEST_VERSION || !!state.currentEndlessWaveTurns;

/** Story fights reset turn, resources and afflictions, but not HP or destroyed cards. */
const storyWaveResets = (state: RunState, area: AreaProgress, battle: AreaBattle) =>
  (state.conquestVersion ?? 0) >= MAP_VISITS_CONQUEST_VERSION && battle.finish === 'elite' && area.site.kind !== 'secret';

function acceptNextWave(state: RunState): RunState {
  const { area, phase } = state;
  if (phase.kind !== 'combat' || !area?.wavePending) return state;
  const next = area.wave + 1;
  const battle = area.battles[area.battle];
  if ((state.conquestVersion ?? 0) >= MAP_VISITS_CONQUEST_VERSION && battleNeedsRest(battle) && next === battle!.waves.length - 1) {
    return restAfterBossApproach(state, area, phase.combat, next);
  }
  if (battle && storyWaveResets(state, area, battle)) {
    const { combat } = phase;
    const copies = combat.copies;
    const survivors = state.deck.map((_, index) => index).filter(index => !copies?.destroyed.includes(index));
    const deck = copies ? survivors.map(index => state.deck[index]!) : deckWithout(state.deck, combat.exhausted);
    const { wavePending: _wavePending, waveRefillPending: _waveRefillPending, ...progress } = area;
    // CHANNEL CARRY: sealed spells follow their copy into the reset deck (see startCombat).
    const pendingWaitPlays = freshWaveTurns(state) && combat.pendingWaitPlays?.map(({ copy, ...spell }) => {
      const moved = copy === undefined || !copies ? -1 : survivors.indexOf(copy);
      return moved >= 0 ? { ...spell, copy: moved } : spell;
    });
    return settleArrivedWave(beginAreaBattle({ ...state, hp: combat.player.hp, deck,
      ...(pendingWaitPlays && { phase: { ...phase, combat: { ...combat, pendingWaitPlays } } }),
      ...remapGiftedCopies(state, survivors),
      ...(copies && { deckImbues: remapImbues(copies.gifts, survivors) }),
      usesSpent: runUsesSpent(combat.usesSpent, combat.player.legacyStoryPolish, combat.player.runWideUses),
      stats: tallyFight(state.stats, combat, true, false, 1),
    }, { ...progress, wave: next }));
  }
  return spawnReinforcements(state, area, phase, next);
}

/**
 * Settles a reset wave that is already over when it arrives. Channel spells
 * carried across the break land on its first turn and can wipe it before the
 * player acts; without this the fight sat on an empty field with no way on.
 */
function settleArrivedWave(state: RunState): RunState {
  if (state.phase.kind !== 'combat' || combatOutcome(state.phase.combat) === 'ongoing') return state;
  const { stop, combat } = state.phase;
  // A fresh copy, so settleCombat treats it as a change rather than the standing combat.
  return settleCombat(state, stop, { ...combat });
}

/**
 * Spawn fresh units at range without resetting cards or afflictions.
 * The player always opens the new wave with a fresh turn, and the wave
 * acts right after it. A wave cleared mid-turn closes that turn first,
 * so the clock (and every Channel count) moves on as if it were the next turn.
 */
/** The seed of one wave's unit names: run, stop, area fight and wave. */
const nicknameKey = (state: RunState, area: Pick<AreaProgress, 'battle' | 'wave'>) =>
  state.dailyKey + ':' + state.attempt + ':' + state.stop + ':' + area.battle + ':' + area.wave;

// --- UNIT FOOTPRINTS ---
/** True for runs issued before single-cell units: their non-boss units keep the wide footprint so replays match. */
const keepsWideUnits = (state: RunState): boolean =>
  !state.currentEndlessSingleCellUnits && (state.conquestVersion ?? 0) < SINGLE_CELL_UNITS_CONQUEST_VERSION;

function spawnReinforcements(state: RunState, area: AreaProgress, phase: Extract<RunPhase, { kind: 'combat' }>, index: number): RunState {
  const battle = area.battles[area.battle];
  const wave = battle?.waves[index];
  if (!battle || !wave) return state;
  const combat = phase.combat;
  const might = storyWaveMight(battle, index, state.stop, state.conquestVersion);
  const regionMoves = campaignMoveRegion(state, battle);
  const spawned = formUp(wave.heroIds.map((id, index) =>
    assignRangedHome({ ...(combat.player.legacyFrostPenalty && { legacyFrostPenalty: true as const }), ...(keepsWideUnits(state) && { legacyWideUnits: true as const }), ...createHeroUnit(id, combat.nextUid + index, id === 'ballista' ? 1 : might,
    false, (state.conquestVersion ?? 0) < INQUISITOR_KIT_CONQUEST_VERSION,
    (state.conquestVersion ?? 0) < HYBRID_FORMATION_CONQUEST_VERSION,
    (state.conquestVersion ?? 0) < GILDED_BANDS_CONQUEST_VERSION, regionMoves.tunedRegion, regionMoves.legacyOfficerScale, regionMoves.legacyTierGrowth, regionMoves.legacyOfficerGrowth, regionMoves.legacySteadyGrowth), ...regionMoves,
      ...(id === YULAEL_BOSS_ID && (state.conquestVersion ?? 0) >= YULAEL_BLEED_CONQUEST_VERSION && { yulaelBleedKit: true as const }),
      ...(id === YULAEL_BOSS_ID && (state.conquestVersion ?? 0) >= YULAEL_CONCENTRATE_CONQUEST_VERSION && { yulaelConcentrateKit: true as const }),
      ...(id === YULAEL_BOSS_ID && (state.conquestVersion ?? 0) >= YULAEL_STRIKE_TUNING_CONQUEST_VERSION && { yulaelStrikeTuning: true as const }),
      ...(id === YULAEL_BOSS_ID && (state.conquestVersion ?? 0) >= YULAEL_LAST_STAND_CONQUEST_VERSION && { yulaelLastStand: true as const }) }, combat.rng)), 'furthest', fieldWithObjects({ ...combat, heroes: [] }));
  const heroes = oneRegionScaled(state, withUnitNicknames(spawned, state.conquestVersion ?? 0, regionIndexOf(state.stop), nicknameKey(state, { ...area, wave: index })));
  const { waveRefillPending, ...progress } = area;
  const player = area.site.secretBoss === 'sloth' && area.battle === 0 ? shrineFrost(combat.player) : combat.player;
  const freshTurn = freshWaveTurns(state);
  const arriving = { ...combat, player, heroes: area.site.kind === 'secret' ? heroes.map(markSecretRetreat) : heroes, fallen: [], waveArrival: !freshTurn, nextUid: combat.nextUid + heroes.length };
  const next = { ...state, ...(battle.finish === 'region-boss' && index === battle.waves.length - 1 && { facedRegionBoss: true as const }),
    area: { ...progress, wave: index, wavePending: false },
    phase: { ...phase, combat: arriving } };
  // Older runs keep the unfinished turn when the wave fell mid-turn.
  if (!freshTurn && !waveRefillPending) return next;
  // End Turn already closed the turn when the wave fell during it.
  const closed = waveRefillPending ? arriving : finishPlayerTurn(arriving);
  return settleCombat(next, phase.stop, openPlayerRound(closed));
}

/** Inspection of the field can find a card without changing combat's active card copies. */
function respiteFind(state: RunState, area: AreaProgress): CardId | undefined {
  const seed = stopSeed(state.dailyKey, 'respite:' + area.battle + ':' + area.wave, state.stop);
  if (nextInt(seed, 3)[0] !== 0) return undefined;
  const deck = [...state.deck, ...(area.finds ?? [])];
  return rollOffers(seed, 'horde', disabledCardExclusions(state), state.rewardStarter, state.character.skillPicks, deck, undefined, true, undefined, undefined, undefined, undefined, state.character.legacyTraitLayout, hasRunGuardExpansion(state))
    .find(id => !isUniqueInDeck(deck, id));
}

/** Endless swaps the mob queue, not the combat. Its spoils enter the current discard pile. */
function continueOnslaught(state: RunState, area: AreaProgress, phase: Extract<RunPhase, { kind: 'combat' }>, card?: CardId): RunState {
  let next = phase;
  const combat = phase.combat;
  if (card) next = { ...phase, combat: { ...combat, discardPile: [...combat.discardPile, card],
    ...(combat.copies && { copies: { ...combat.copies, discard: [...combat.copies.discard, state.deck.length] } }) } };
  const waveBase = (area.waveBase ?? 0) + BATTLE_WAVES.skirmish;
  const { respite: _respite, ...progress } = area;
  const nextArea = { ...progress, waveBase, battles: [buildEndlessWaves(state.dailyKey, waveBase)] };
  return spawnReinforcements(card ? { ...state, deck: [...state.deck, card] } : state, nextArea, next, 0);
}

/** Borrowed powers affect only the Endless combat and survive card movement and trait edits. */
export function applyBorrowedPower(state: RunState, power: BorrowedPower, targets: readonly number[] = []): RunState {
  if (state.phase.kind !== 'combat' || state.area?.battles[state.area.battle]?.finish !== 'endless-boss') return state;
  const { benefit, price } = power;
  // Deck powers (Destroy, Transform, Add card) need the player's picks; a bad pick changes nothing.
  const edited = applyDeckEdit({ deck: state.deck, combat: state.phase.combat }, power, targets, state.rewardStarter, hasRunGuardExpansion(state));
  if (!edited) return state;
  const deck = edited.deck;
  const initial = edited.combat;
  const combat = benefit.kind === 'imbue' || benefit.kind === 'randomImbue' ? imbueBorrowedCopies(initial, deck, power) : initial;
  const stats = { ...combat.player.borrowedStats };
  if (benefit.kind === 'stat') stats[benefit.stat] = (stats[benefit.stat] ?? 0) + benefit.amount;
  if (price?.kind === 'stat') stats[price.stat] = (stats[price.stat] ?? 0) - price.amount;
  const hpGain = benefit.kind === 'hp' ? (benefit.percent ? Math.ceil(combat.player.maxHp * benefit.amount / 100) : benefit.amount) : 0;
  const runMaxHpPercent = state.storyCurioMaxHp?.percent;
  const maxHp = maxHpAfterCurioCosts(state, scaleRunMaxHp(unscaleRunMaxHp(maxHpBeforeCurioCosts(state, combat.player.maxHp), runMaxHpPercent) + hpGain, runMaxHpPercent));
  const blood = price?.kind === 'blood' ? Math.ceil(combat.player.maxHp * price.percent / 100) : 0;
  const hp = Math.max(1, Math.min(maxHp, combat.player.hp + hpGain - blood));
  const player = { ...combat.player, hp, maxHp, borrowedStats: stats };
  const { retainEnergy } = combatantBonuses(player);
  return { ...state, deck, hp, maxHp, borrowedHp: (state.borrowedHp ?? 0) + hpGain,
    ...(combat.copies && { deckImbues: combat.copies.gifts }),
    phase: { ...state.phase, combat: { ...combat, player, reserve: Math.min(combat.reserve, retainEnergy),
      borrowedPowers: [...(combat.borrowedPowers ?? []), power] } } };
}

/** Apply the one Daily box and record its ownership without applying the power twice. */
export function claimDailyPandoraPower(state: RunState, power: BorrowedPower): RunState {
  if (state.dailyPandoraPower) return state;
  const next = applyBorrowedPower(state, power);
  return next === state ? state : { ...next, dailyPandoraPower: power };
}

/** Resolves one choice at a five-wave checkpoint. */
function resolveRespite(state: RunState, area: AreaProgress, phase: Extract<RunPhase, { kind: 'combat' }>, action: RunAction): RunState {
  const endless = area.battles[area.battle]?.finish === 'endless-boss';
  const pandora = area.respite?.pandora;
  if (endless && pandora) {
    if (action.type !== 'acceptDailyPandora') return state;
    const next = claimDailyPandoraPower(state, pandora);
    return next.phase.kind === 'combat' ? continueOnslaught(next, area, next.phase) : state;
  }
  const offers = area.respite?.offers;
  const powers = area.respite?.powers;
  if (endless && powers) {
    if (action.type === 'closeBorrowedPowers') return { ...state, area: { ...area, respite: {} } };
    if (action.type !== 'takeBorrowedPower') return state;
    const power = powers[action.index];
    if (!power) return state;
    const next = applyBorrowedPower(state, power, action.targets);
    if (next === state) return state;
    return next.phase.kind === 'combat' ? continueOnslaught(next, area, next.phase) : state;
  }
  const event = area.respite?.event;
  if (endless && event) return resolveDailyExploreEvent(state, area, phase, event, action);
  const restSite = area.respite?.restSite;
  if (endless && restSite) return visitDailyRestSite(state, area, phase, restSite, action);
  if (endless && offers) {
    if (action.type !== 'pickCard') return state;
    const card = action.offerIndex === null ? undefined : offers[action.offerIndex];
    if (action.offerIndex !== null && !card) return state;
    return continueOnslaught(state, area, phase, card && !runOwnsUnique(state, state.deck, card) ? card : undefined);
  }
  if (action.type !== 'battleRespite') return state;
  const { choice } = action;
  const combat = phase.combat;
  if (choice === 'pandora') {
    if (!endless || area.pandoraOpened) return state;
    const wave = (area.waveBase ?? 0) + area.wave + 1;
    const pandora = rollDailyPandora(state.dailyKey, wave, combat, state.deck, state.wildImbues === true, state.vitalPowers === true);
    return { ...state, area: { ...area, pandoraOpened: true, respite: { pandora } } };
  }
  if (choice === 'borrow') {
    if (!endless) return state;
    const wave = (area.waveBase ?? 0) + area.wave + 1;
    const powers = rollBorrowedPowers(state.dailyKey + ':' + state.deck.join(','), wave, combat, state.deck, state.rewardStarter, { legacyPool: !state.wildImbues, vitalPowers: state.vitalPowers === true, guardExpansion: hasRunGuardExpansion(state) });
    return { ...state, area: { ...area, respite: { powers } } };
  }
  if (endless && choice === 'fight') {
    const wave = (area.waveBase ?? 0) + area.wave + 1;
    const cards = rollOffers(stopSeed(state.dailyKey, 'endless-spoils', wave), 'champion', disabledCardExclusions(state), state.rewardStarter,
      state.character.skillPicks, state.deck, undefined, true, wave, 1, undefined, cardOfferBonus(state.character.equipment), state.character.legacyTraitLayout, hasRunGuardExpansion(state));
    return { ...state, area: { ...area, respite: { offers: cards } } };
  }
  const fraction = choice === 'rest' ? REST_FRACTION : choice === 'explore' ? EXPLORE_RESUPPLY_FRACTION : 0;
  const hp = Math.min(state.maxHp, combat.player.hp + healInStoryRun(state, Math.ceil(state.maxHp * fraction),
    { ...state.character, ...(combat.player.borrowedStats && { borrowedStats: combat.player.borrowedStats }) }));
  const healed = { ...combat, player: { ...combat.player, hp } };
  if (endless && choice === 'rest' && state.currentEndlessRestSite) return { ...state, area: { ...area, respite: { restSite: {} } } };
  if (endless && choice === 'explore' && state.currentEndlessExploreEvents) return exploreForDailyEvent(state, area, { ...phase, combat: healed });
  if (endless) return continueOnslaught(state, area, { ...phase, combat: choice === 'explore' ? drawCards(healed, 1) : healed });
  const { respite: _respite, ...progress } = area;
  const found = choice === 'explore' ? respiteFind(state, area) : undefined;
  const nextArea = { ...progress, ...(choice === 'fight' && { pushes: (area.pushes ?? 0) + 1 }),
    ...(found && { finds: [...(area.finds ?? []), found] }) };
  return settleCombat({ ...state, area: nextArea }, phase.stop, healed, true);
}


// --- DAILY EXPLORE EVENTS ---
/** The found event, and the choice index once one is picked (its outcome shows before the onslaught resumes). */
export type DailyExploreScene = { id: string; picked?: number };

/** Explore keeps its resupply (heal now, one draw on leaving) and may also find a Story event on the rising odds. */
function exploreForDailyEvent(state: RunState, area: AreaProgress, phase: Extract<RunPhase, { kind: 'combat' }>): RunState {
  const wave = (area.waveBase ?? 0) + area.wave + 1;
  const { event, odds } = rollDailyExploreEvent(stopSeed(state.dailyKey, 'endless-explore', wave), state.dailyExploreOdds);
  const next = { ...state, dailyExploreOdds: odds };
  if (!event) return continueOnslaught(next, area, { ...phase, combat: drawCards(phase.combat, 1) });
  return { ...next, area: { ...area, respite: { event: { id: event.id } } }, phase };
}

/** Pick a choice, then continue (applying it) or leave (applying nothing). */
function resolveDailyExploreEvent(state: RunState, area: AreaProgress, phase: Extract<RunPhase, { kind: 'combat' }>,
  scene: DailyExploreScene, action: RunAction): RunState {
  if (action.type !== 'dailyEventChoice') return state;
  const story = storyCurioFor(scene.id);
  const choices = story ? dailyEventChoices(story) : undefined;
  if (action.choice === 'leave') return scene.picked === undefined ? leaveDailyEvent(state, area, phase) : state;
  if (action.choice !== 'continue') {
    if (scene.picked !== undefined || !choices?.some(choice => choice.index === action.choice)) return state;
    return { ...state, area: { ...area, respite: { event: { ...scene, picked: action.choice } } } };
  }
  const picked = choices?.find(choice => choice.index === scene.picked);
  return picked ? leaveDailyEvent(state, area, phase, picked) : state;
}

/** Apply the picked choice's HP cost, heal, stats or card, then draw Explore's card and resume the onslaught. */
function leaveDailyEvent(state: RunState, area: AreaProgress, phase: Extract<RunPhase, { kind: 'combat' }>, picked?: DailyEventChoice): RunState {
  const { player } = phase.combat;
  const effect = picked?.effect;
  const cost = picked?.hpCostPercent ? storyCurioHpCost(player.maxHp, picked.hpCostPercent) : 0;
  const owner = { ...state.character, ...(player.borrowedStats && { borrowedStats: player.borrowedStats }) };
  const heal = effect?.kind === 'healFull' ? player.maxHp
    : effect?.kind === 'heal' ? healInStoryRun(state, Math.ceil(player.maxHp * effect.percent / 100), owner) : 0;
  const stats = { ...player.borrowedStats };
  if (effect?.kind === 'stats') for (const stat of effect.stats) stats[stat] = (stats[stat] ?? 0) + effect.percent;
  // An event can hurt, but never knocks the villain out between waves.
  const hp = Math.max(1, Math.min(player.maxHp, player.hp - cost + heal));
  const combat = drawCards({ ...phase.combat, player: { ...player, hp, borrowedStats: stats } }, 1);
  const card = effect?.kind === 'card' && !runOwnsUnique(state, state.deck, effect.card) ? effect.card : undefined;
  return continueOnslaught(state, area, { ...phase, combat }, card);
}

// --- DAILY REST SITE ---
/** What the player has done at this Daily campfire: HP healed and cards stashed (each once). */
export type DailyRestScene = { healed?: number; stashed?: number };

/** Most cards a Daily stash holds, and how many live cards must stay in the fight. */
export const dailyStashLimits = (state: RunState, combat: CombatState) => {
  const live = activeCopies(combat).length;
  return { capacity: Math.max(0, Math.min(restStashCapacity(state), live - MIN_DECK_AFTER_DESTROY)), floor: MIN_DECK_AFTER_DESTROY };
};

/** Rest heals by the campfire rule; stash sets live copies aside until the next Respite; continue resumes the waves. */
function visitDailyRestSite(state: RunState, area: AreaProgress, phase: Extract<RunPhase, { kind: 'combat' }>,
  scene: DailyRestScene, action: RunAction): RunState {
  if (action.type !== 'restSite') return state;
  const combat = phase.combat;
  const withScene = (next: DailyRestScene, change: Partial<RunState>, nextCombat = combat): RunState =>
    ({ ...state, ...change, area: { ...area, respite: { restSite: next } }, phase: { ...phase, combat: nextCombat } });
  if (action.choice === 'continue') return continueOnslaught(state, area, phase);
  if (action.choice === 'rest') {
    if (scene.healed !== undefined) return state;
    const owner = { ...state.character, ...(combat.player.borrowedStats && { borrowedStats: combat.player.borrowedStats }) };
    const base = Math.ceil(combat.player.maxHp * restHealPercent(state, 'campfire') / 100);
    const hp = Math.min(combat.player.maxHp, combat.player.hp + healInStoryRun(state, base, owner));
    return withScene({ ...scene, healed: hp - combat.player.hp }, {}, { ...combat, player: { ...combat.player, hp } });
  }
  if (action.choice !== 'stash' || scene.stashed !== undefined) return state;
  const picked = new Set(action.indices);
  const live = activeCopies(combat);
  if (!picked.size || picked.size !== action.indices.length || picked.size > dailyStashLimits(state, combat).capacity ||
      action.indices.some(copy => !live.includes(copy))) return state;
  return withScene({ ...scene, stashed: picked.size }, { dailyStash: [...(state.dailyStash ?? []), ...action.indices] },
    setAsideCopies(combat, action.indices));
}

/** A temporary stash must not allow a second copy of a Unique card. */
function runOwnsUnique(state: Pick<RunState, 'restStash'>, deck: readonly CardId[], id: CardId): boolean {
  return isUniqueInDeck(deck, id) || (isUniqueCard(id) && state.restStash?.some(card => card.id === id) === true);
}

/** Recover all reserved copies at the next rest site, keeping each copy's Imbues. */
function openRestSite(state: RunState, phase: RestPhase): RunState {
  const { restStash, ...run } = state;
  if (!restStash?.length) return { ...run, phase };
  const deckImbues = { ...run.deckImbues };
  restStash.forEach((card, index) => {
    if (card.imbues?.length) deckImbues[run.deck.length + index] = card.imbues;
  });
  return { ...run, phase: { ...phase, returned: restStash.length }, deck: [...run.deck, ...restStash.map(card => card.id)],
    ...(run.deckImbues && { deckImbues }),
    ...(restStash.some(card => card.albumUtilitySlot !== undefined) && { albumUtilitySlots: {
      ...run.albumUtilitySlots, ...Object.fromEntries(restStash.flatMap((card, index) =>
        card.albumUtilitySlot === undefined ? [] : [[run.deck.length + index, card.albumUtilitySlot]])),
    } }),
    ...((run.giftedRunCopies || restStash.some(card => card.giftedRunOnly)) && { giftedRunCopies: [
      ...(run.giftedRunCopies ?? []), ...restStash.flatMap((card, index) => card.giftedRunOnly ? [run.deck.length + index] : []),
    ] }) };
}

/** Settle the lead-up before resetting combat for the boss proper. */
function restAfterBossApproach(state: RunState, area: AreaProgress, combat: CombatState, wave: number): RunState {
  const copies = combat.copies;
  const survivors = state.deck.map((_, index) => index).filter(index => !copies?.destroyed.includes(index));
  const deck = copies ? survivors.map(index => state.deck[index]!) : deckWithout(state.deck, combat.exhausted);
  const { wavePending: _wavePending, waveRefillPending: _waveRefillPending, ...progress } = area;
  return openRestSite({ ...state, area: { ...progress, wave, separateBossWave: true, ...(combat.storyCurioRushTurnsOpened !== undefined && { storyCurioRushTurnsOpened: combat.storyCurioRushTurnsOpened }) }, hp: combat.player.hp, deck,
    ...remapGiftedCopies(state, survivors),
    ...(copies && { deckImbues: remapImbues(copies.gifts, survivors) }),
    usesSpent: combat.player.legacyCombatSkills ? combat.usesSpent : runUsesSpent(combat.usesSpent, combat.player.legacyStoryPolish, combat.player.runWideUses),
    stats: tallyFight(state.stats, combat, true, false, wave),
  }, { kind: 'rest-site', style: 'campfire' });
}

/** New campaign campfires commit one preparation action and then move on. */
export function campfireStashEndsVisit(state: Pick<RunState, 'conquestVersion' | 'phase'>): boolean {
  return (state.conquestVersion ?? 0) >= HOLLOW_WATCH_CONQUEST_VERSION &&
    state.phase.kind === 'rest-site' && state.phase.style === 'campfire';
}

// --- REST SITE FINDS ---
/** Equipment rarity odds for a Rest Site find: mostly Common, sometimes better. */
const REST_FIND_RARITY: readonly (readonly [number, 'Common' | 'Uncommon' | 'Rare'])[] = [[60, 'Common'], [90, 'Uncommon'], [100, 'Rare']];

/** Explore turns up a card or a piece of equipment (even odds); the player then takes it or leaves it. */
function restSiteFind(state: RunState, phase: RestPhase, seed: RngState): RunState {
  const [kindRoll, raritySeed] = nextInt(seed, 2);
  const [rarityRoll, pickSeed] = nextInt(raritySeed, 100);
  const rarity = REST_FIND_RARITY.find(([below]) => rarityRoll < below)![1];
  const gear = implementedEquipment.filter(item => item.rarity === rarity && !state.character.inventory.some(owned => owned.id === item.id));
  if (kindRoll === 0 && gear.length) {
    const item = pickOne(pickSeed, gear)[0];
    return { ...state, phase: { ...phase, outcome: { title: 'Something glints in the dark', detail: 'You find ' + item.name + '.',
      equipmentOffer: item.id, found: { kind: 'equipment', id: item.id } } } };
  }
  const cardOffer = rollOffers(pickSeed, 'horde', disabledCardExclusions(state), state.rewardStarter, state.character.skillPicks, state.deck, undefined, !!state.deckImbues, undefined, undefined, undefined, undefined, state.character.legacyTraitLayout, hasRunGuardExpansion(state))
    .find(id => !runOwnsUnique(state, state.deck, id));
  return { ...state, phase: { ...phase, outcome: { title: 'A card in the ashes', detail: 'Someone left a card behind.', ...(cardOffer && { cardOffer }) } } };
}

/** Resolve exactly one preparation action; a display-only outcome can then be dismissed. */
function visitRestSite(state: RunState, action: Extract<RunAction, { type: 'restSite' }>): RunState {
  const { phase, area } = state;
  if (phase.kind !== 'rest-site' || !area || (state.conquestVersion ?? 0) < MAP_VISITS_CONQUEST_VERSION) return state;
  const finish = (next: RunState): RunState => phase.resume
    ? { ...next, phase: phase.resume } : beginAreaBattle(next, area);
  if (phase.outcome) {
    if (phase.outcome.cardOffer) {
      if (action.choice !== 'takeCard' && action.choice !== 'leaveCard') return state;
      const { cardOffer, ...outcome } = phase.outcome;
      return { ...state, deck: action.choice === 'takeCard' && !runOwnsUnique(state, state.deck, cardOffer)
        ? [...state.deck, cardOffer] : state.deck, phase: { ...phase, outcome } };
    }
    if (phase.outcome.equipmentOffer) {
      if (action.choice !== 'takeItem' && action.choice !== 'leaveItem') return state;
      const { equipmentOffer, ...outcome } = phase.outcome;
      const item = equipmentItem(equipmentOffer);
      const take = action.choice === 'takeItem' && item && !state.character.inventory.some(owned => owned.id === item.id);
      const { found: _found, ...left } = outcome;
      return { ...state, phase: { ...phase, outcome: take ? outcome : left },
        ...(take && { character: { ...state.character, inventory: [...state.character.inventory, { id: item.id, name: item.name, slot: item.slot }] } }) };
    }
    return action.choice === 'continue' ? finish(state) : state;
  }
  const outcome = (title: string, detail: string, change: Partial<RunState> = {}, found?: FoundItem): RunState =>
    ({ ...state, ...change, phase: { ...phase, outcome: { title, detail, ...(found && { found }) } } });
  if (phase.questApproach) return state;
  if ((action.choice === 'explore' || action.choice === 'drink') &&
      phase.style === 'inn' && (state.conquestVersion ?? 0) >= INN_DRINK_CONQUEST_VERSION) {
    const checked: RunState = { ...state, phase: { ...phase, questApproach: action.choice } };
    if (capacityQuestVisit(checked)?.stage === 'offer') return checked;
    if (action.choice === 'drink') {
      if ((state.conquestVersion ?? 0) < GUARANTEED_INN_DRINK_CONQUEST_VERSION)
        return outcome('A Quiet Drink', 'The room goes quiet when the last mug is set down.');
      // Turn-ins are already offered before the inn choices; leave that offer intact.
      if (capacityQuestVisit(state)?.stage === 'turnIn') return state;
      const gold = 10;
      return outcome('Good Company', 'A traveler slides ' + gold + ' Gold across the table for sharing a drink.',
        { storyCurioGold: (state.storyCurioGold ?? 0) + gold });
    }
  }
  if (action.choice === 'rest') {
    const base = Math.ceil(state.maxHp * restHealPercent(state, phase.style) / 100);
    const recovered = (state.conquestVersion ?? 0) >= STORY_POLISH_CONQUEST_VERSION
      ? healInStoryRun(state, base, state.character)
      : Math.floor(base * (100 - equipmentValue(state.character.equipment, 'healingReductionPercent')) / 100);
    const hp = Math.min(state.maxHp, state.hp + recovered);
    return outcome('Rested', 'Recovered ' + (hp - state.hp) + ' HP.', { hp });
  }
  if (action.choice === 'stash') {
    const selected = new Set(action.indices);
    if (!selected.size || selected.size !== action.indices.length || selected.size > restStashCapacity(state) ||
        state.deck.length - selected.size < restStashDeckFloor(state) ||
        action.indices.some(index => !isIndex(index) || index >= state.deck.length)) return state;
    const kept = state.deck.map((_, index) => index).filter(index => !selected.has(index));
    const restStash = action.indices.map(index => {
      const imbues = state.deckImbues?.[index];
      const albumUtilitySlot = state.albumUtilitySlots?.[index];
      return { id: state.deck[index]!, ...(albumUtilitySlot !== undefined && { albumUtilitySlot }), ...(imbues && { imbues }),
        ...(state.giftedRunCopies?.includes(index) && { giftedRunOnly: true as const }) };
    });
    const prepared = { deck: kept.map(index => state.deck[index]!), restStash,
      ...remapGiftedCopies(state, kept),
      ...(state.deckImbues && { deckImbues: remapImbues(state.deckImbues, kept) }) };
    return (campfireStashEndsVisit(state) || (phase.style === 'inn' && action.finishVisit === true))
      ? finish({ ...state, ...prepared })
      : outcome('Deck prepared', 'Stashed ' + selected.size + (selected.size === 1 ? ' card' : ' cards') + ' until the next rest site.', prepared);
  }
  if (action.choice !== 'explore') return state;
  const seed = stopSeed(rewardSeedKey(state), 'rest-site:' + area.site.name + ':' + area.battle + ':' + (phase.resume?.visited?.at(-1) ?? 'boss'), state.stop);
  const [risk, eventSeed] = nextInt(seed, 100);
  if (risk < REST_AMBUSH_PERCENT) {
    const skirmish = buildBranchSkirmish(eventSeed, state.stop, 0, true);
    return beginAreaBattle(state, { ...area, battle: area.battles.length, wave: 0, battles: [...area.battles, skirmish],
      restAmbush: { area, phase: { ...phase, outcome: { title: 'Ambush survived', detail: 'The camp is safe again.' } } } });
  }
  const keepsake = equipmentItem(PILGRIM_HEARTH);
  const innTriggers = [
    ...(keepsake && !state.character.inventory.some(item => item.id === keepsake.id) ? ['keepsake' as const] : []),
    ...(state.stop >= 3 && !state.foundHexBox ? ['hex-box' as const] : []),
  ];
  const [triggerRoll, triggerSeed] = nextInt(eventSeed, 100);
  const triggered = phase.style === 'inn' && innTriggers.length > 0 && triggerRoll < REST_AMULET_FIND_PERCENT
    ? pickOne(triggerSeed, innTriggers)[0] : undefined;
  if (triggered === 'keepsake' && keepsake) {
    return outcome('Pilgrim Hearth found', 'An amulet hangs beside the hearth. Resting restores an extra 10% of max HP while you wear it.',
      { character: { ...state.character, inventory: [...state.character.inventory, { id: keepsake.id, name: keepsake.name, slot: keepsake.slot }] } },
      { kind: 'equipment', id: keepsake.id });
  }
  if (triggered === 'hex-box') return outcome('The Unclaimed Reliquary',
    'Behind a loose stone you find a Hex Box, still held shut by a red seal.', { foundHexBox: true }, { kind: 'worldItem', id: HEX_BOX });
  const draw = drawCurioEvent({ site: area.site, regionName: action.curatedEvents ? CAMPAIGN_REGION_NAMES[regionIndexOf(state.stop)] ?? regionName(regionIndexOf(state.stop)) : regionName(regionIndexOf(state.stop)), fromRest: true, ...((state.conquestVersion ?? 0) >= CURIO_COOLDOWN_CONQUEST_VERSION && { version: state.conquestVersion! }), ...((state.conquestVersion ?? 0) >= EVENT_RARITY_CONQUEST_VERSION && { weightedRarity: true }) }, state.curioEventsSeen ?? [], eventSeed, action.curatedEvents === true);
  // FIND AN ITEM: newer runs never come up empty; a find stands in for a missing event and also rolls on its own.
  const [findRoll, findSeed] = nextInt(triggerSeed, 100);
  if ((state.conquestVersion ?? 0) >= REST_FINDS_CONQUEST_VERSION && (!draw || findRoll < REST_ITEM_FIND_PERCENT)) return restSiteFind(state, phase, findSeed);
  if (!draw) return outcome('Nothing found', 'Continue when ready.');
  const curio = draw.room;
  const hp = Math.min(state.maxHp, state.hp + (curio.heal ? healInStoryRun(state, Math.ceil(state.maxHp * curio.heal), state.character) : 0));
  const cardOffer = curio.reward && rollOffers(eventSeed, curio.reward, disabledCardExclusions(state), state.rewardStarter, state.character.skillPicks, state.deck, undefined, !!state.deckImbues, undefined, undefined, undefined, undefined, state.character.legacyTraitLayout, hasRunGuardExpansion(state))
    .find(id => !runOwnsUnique(state, state.deck, id));
  return { ...state, hp, curioEventsSeen: recordCurioEvent(state.curioEventsSeen ?? [], draw.id), phase: { ...phase, outcome: { title: curio.title,
    detail: curio.detail + (hp > state.hp ? ' Recovered ' + (hp - state.hp) + ' HP.' : ''), ...(cardOffer && { cardOffer }) } } };
}

export const areaTrailKey = (stop: number, option: number) => stop + ':' + option;

/** Use actual camp actions, not marker selection, to reconstruct the trail. */
export function currentAreaTrail(state: RunState): AreaTrail | undefined {
  const { area, phase } = state;
  if (!area) return undefined;
  const camp = phase.kind === 'rest-site' ? phase.resume : area.branchCombat?.camp ?? phase;
  const visits = camp?.kind === 'area-camp' || camp?.kind === 'sin-curio'
    ? areaVisitedRooms(camp.explored, camp.visited)
    : camp?.kind === 'greed-bargain' && camp.explored !== undefined ? areaVisitedRooms(camp.explored, camp.visited) : [];
  const guard = area.branchWon?.battle === area.battle && area.branchWon.visitManually ? area.branchWon.room : undefined;
  return {
    battle: area.battle,
    ...(area.approach !== undefined && { approach: area.approach }),
    rooms: { ...area.travelledRooms, [area.battle]: visits },
    ...(guard !== undefined && !visits.includes(guard) && { clearedGuard: guard }),
    ...(area.branchRules !== undefined && { branchRules: area.branchRules }),
    ...(area.restRoom !== undefined && { restRoom: area.restRoom }),
  };
}

/** Continue deeper into this site, leave for the map, or complete the campaign. */
function leaveCamp(state: RunState, area: AreaProgress): RunState {
  const { pushes: _pushes, finds: _finds, separateBossWave: _separateBossWave, ...progress } = area;
  if (area.battle + 1 < area.battles.length) {
    const visited = state.phase.kind === 'area-camp' ? areaVisitedRooms(state.phase.explored, state.phase.visited) : [];
    const travelledRooms = visited.length ? { ...area.travelledRooms, [area.battle]: visited } : area.travelledRooms;
    return beginAreaBattle(state, { ...progress, ...(travelledRooms && { travelledRooms }), battle: area.battle + 1, wave: 0 });
  }
  const waitingForLift = state.storyCurioChains?.pending.find(ref => ref.chainId === FOURTH_SHADOW_ID);
  if (waitingForLift) {
    const closed = advanceStoryCurioChain(state.storyCurioChains, waitingForLift, 'leave', state.stop, regionIndexOf(state.stop), state.conquestVersion ?? 0);
    if (closed) state = { ...state, storyCurioChains: closed };
  }
  const trail = currentAreaTrail(state);
  if (trail && area.stop.optionIndex !== undefined) {
    state = { ...state, areaTrails: { ...state.areaTrails,
      [areaTrailKey(state.stop, area.stop.optionIndex)]: { ...trail, exited: true } } };
  }
  if (area.site.kind === 'secret') return { ...state, area: undefined, phase: { kind: 'route', options: optionsFor(state, state.stop) } };
  const region = regionIndexOf(state.stop);
  const progressState = state.secretProgress;
  const secretProgress = progressState && {
    ...progressState,
    ...(region === 1 && area.site.kind !== 'capital' && { glacierStops: (progressState.glacierStops ?? 0) + 1 }),
    ...(region === 3 && area.site.cityBoss === 'abbess' && { abbess: true as const }),
    ...(region === 4 && area.site.kind === 'depths' && { depths: (progressState.depths ?? 0) + 1 }),
    ...(region === 6 && area.site.map === 'Oasis' && { oasis: true as const }),
  };
  return advanceToNextStop(secretProgress ? { ...state, secretProgress } : state);
}

/** The hoist token opens a real, separately visited Deep Forge chamber. */
export function fourthShadowLiftRef(state: RunState): StoryCurioChainRef | undefined {
  const area = state.area;
  if (state.phase.kind !== 'area-camp' || !area || area.site.kind !== 'depths' ||
      area.site.map !== 'Dwarf Forge Hall' || state.phase.visited?.includes(FORGE_LIFT_ROOM)) return undefined;
  const version = state.conquestVersion ?? 0;
  const region = regionIndexOf(state.stop);
  const ref = pendingStoryCurioChain(state.storyCurioChains, state.stop, CAMPAIGN_REGION_NAMES[region] ?? '', region,
    { ...area.site, name: FORGE_LIFT_NAME }, version);
  return ref?.stageId === FOURTH_SHADOW_LIFT_ID ? ref : undefined;
}

// --- KEMOR'S MAP TRAIL ---
/** The trail is optional, advances across distinct stops, and never displaces Pride's trial. */
export function kemorQuestMapRef(state: RunState): (StoryCurioChainRef & { label: string }) | undefined {
  const { area, phase } = state;
  const version = state.conquestVersion ?? 0;
  const region = regionIndexOf(state.stop);
  const regionName = CAMPAIGN_REGION_NAMES[region];
  const pursuingSun = regionName === KEMOR_FOLLOWUP_REGION && !!state.kemorDefeated;
  if (!area || phase.kind !== 'area-camp' || version < KEMOR_QUEST_CONQUEST_VERSION ||
      (!pursuingSun && regionName !== KEMOR_QUEST_REGION && regionName !== KEMOR_QUEST_START_REGION) ||
      area.site.kind === 'secret' || area.site.kind === 'dragon' || area.site.kind === 'capital' ||
      phase.visited?.includes(KEMOR_QUEST_ROOM)) return undefined;
  if (version >= FIERY_CORRUPTION_CONQUEST_VERSION) {
    return regionName === KEMOR_QUEST_REGION && state.corruptedKey && !state.kemorDefeated
      ? { chainId: KEMOR_QUEST_ID, stageId: KEMOR_QUEST_GATE, label: 'The Gate Beneath Noon' } : undefined;
  }
  const chainId = pursuingSun ? KEMOR_FOLLOWUP_ID : KEMOR_QUEST_ID;
  const ledger = state.storyCurioChains;
  if (ledger?.closed.includes(chainId)) return undefined;
  const pending = ledger?.pending.find(ref => ref.chainId === chainId);
  if (pending) {
    if (pending.earliestStop > state.stop || (pending.lockedRegion !== undefined && pending.lockedRegion !== region)) return undefined;
    if (pending.stageId === KEMOR_QUEST_LEDGER) return { ...pending, label: 'Half-Buried Ledger' };
    if (pending.stageId === KEMOR_QUEST_GATE && regionName === KEMOR_QUEST_REGION) return { ...pending, label: 'The Gate Beneath Noon' };
    if (pending.stageId === KEMOR_FOLLOWUP_LENS) return { ...pending, label: 'The Unbroken Lens' };
    return undefined;
  }
  if (pursuingSun ? (state.stop - 1) % STOPS_PER_REGION > 2 : regionName !== KEMOR_QUEST_START_REGION) return undefined;
  const entry = storyCurioChainEntry(chainId, ledger, version);
  return entry && { ...entry, label: pursuingSun ? 'The Wounded Keeper' : 'The Second Shadow' };
}

/** A chosen room resolves once. Rest skips unexplored rooms. */
// --- QUIET FIND ---
/** A small heal stands in for "nothing found" once every event here has been seen. */
const QUIET_FIND: RoomEvent = { title: 'Forgotten Shrine', detail: 'The candles are still warm, though no one is here.', heal: 0.08 };
const quietFind = (generated: RoomEvent): RoomEvent => generated.heal && !generated.secret ? generated : QUIET_FIND;

function visitAreaCamp(state: RunState, { choice, room: pickedRoom, chooseReward, eventLibrary, shopMap, worldStock, curatedEvents, manualCurio, manualShop, currentShopStock, discountLimitedUses, eventDraft, draftPick }:  Extract<RunAction, { type: 'areaCamp' }>): RunState {
    const { phase, area } = state;
    if (phase.kind !== 'area-camp' || !area || phase.event?.cardOffer || (phase.matchGirlScene && !phase.matchGirlScene.result) || phase.shinigamiScene || phase.storyCurio)
        return state;
    // An open Mile Marker draft only accepts a pick for that same stop.
    if (phase.curioDraft ? draftPick === undefined || pickedRoom !== phase.curioDraft.room : draftPick !== undefined)
        return state;
    if (choice === 'explore' && pickedRoom === KEMOR_QUEST_ROOM) {
        const route = curatedEvents && kemorQuestMapRef(state);
        if (!route) return state;
        const { label: _label, ...ref } = route;
        const visited = areaVisitedRooms(phase.explored, phase.visited);
        return { ...state, phase: { kind: 'area-camp', explored: phase.explored + 1,
          visited: [...visited, KEMOR_QUEST_ROOM], storyCurio: { id: ref.stageId, ...((state.conquestVersion ?? 0) < FIERY_CORRUPTION_CONQUEST_VERSION && { chain: ref }) } } };
    }
    if (choice === 'explore' && pickedRoom === FORGE_LIFT_ROOM) {
        const lift = curatedEvents && draftPick === undefined && fourthShadowLiftRef(state);
        if (!lift) return state;
        const visited = areaVisitedRooms(phase.explored, phase.visited);
        return { ...state, phase: { kind: 'area-camp', explored: phase.explored + 1,
          visited: [...visited, FORGE_LIFT_ROOM], storyCurio: { id: lift.stageId, chain: lift } } };
    }
    const shopSeed = { dailyKey: state.dailyKey, stop: state.stop, attempt: state.attempt, version: area.branchRules ?? state.conquestVersion, rulesVersion: state.conquestVersion, shortTrials: state.shortBattleTrials,
      authoredVillage: (state.conquestVersion ?? 0) >= GREED_REWARDS_CONQUEST_VERSION };
    const extraShop = shopMap ? bonusShop(area.site, area.battles, shopSeed, state.bonusShopRegion) : undefined;
    if (choice === 'continue' && area.battles[area.battle]?.villageStage !== 'approach') {
        const departing = extraShop && area.battle + 1 === area.battles.length
            ? { ...state, bonusShopRegion: regionIndexOf(state.stop) } : state;
        return leaveCamp(departing, area);
    }
    if (choice === 'rest') {
        if (phase.explored > 0 || (state.conquestVersion ?? 0) >= 3)
            return state;
        const hp = Math.min(state.maxHp, state.hp + healInStoryRun(state, Math.ceil(state.maxHp * REST_FRACTION), state.character));
        return leaveCamp({ ...state, hp }, area);
    }
    const battle = area.battles[area.battle]!;
    const visited = areaVisitedRooms(phase.explored, phase.visited);
    const branches = areaBranches(area.site, battle, area.battle, {
        dailyKey: state.dailyKey, stop: state.stop, attempt: state.attempt, version: area.branchRules ?? state.conquestVersion, rulesVersion: state.conquestVersion, shortTrials: state.shortBattleTrials,
    });
    const wonRoom = area.branchWon?.visitManually && area.branchWon.battle === area.battle ? area.branchWon.room : undefined;
    const routeVisits = wonRoom === undefined || visited.includes(wonRoom) ? visited : [...visited, wonRoom];
    const lane = battle.villageStage === 'approach' ? villageLane(visited, branches) : undefined;
    if (choice === 'continue')
        return lane?.canContinue ? leaveCamp(state, area) : state;
    const oneWay = oneWayOutdoorRoutes(area.site, state.conquestVersion);
    const service = shopMap ? regionalService(area.site, area.battles, shopSeed) : undefined;
    // City Gate buildings (v156) reuse the regional service rooms, so every service branch below opens them too.
    const sharedService = (service?.room === pickedRoom && service?.battle === area.battle) || isCityBuildingRoom(battle, pickedRoom);
    const sharedShop = sharedService && pickedRoom === GUARANTEED_SHOP_ROOM;
    const innHere = service?.room === REGIONAL_INN_ROOM && service.battle === area.battle;
    const isCampfire = (state.conquestVersion ?? 0) >= MAP_VISITS_CONQUEST_VERSION && pickedRoom === CAMPFIRE_ROOM
        && !innHere && sharedRestBattle(area.site, area.battles) === area.battle && area.approach === undefined;
    const originalCount = pickedRoom === undefined && !branches.length ? battle.rooms : areaVisitCount(area.site, battle);
    const count = branches.length ? Math.max(originalCount, ...branches.map(branch => branch.room + 1)) : originalCount;
    const roomIndex = pickedRoom ?? (area.battle === 0 ? area.approach : undefined) ?? Array.from({ length: count }, (_, index) => index)
        .find(index => !visited.includes(index) && !branchClosed(branches, index, routeVisits)
        && (!oneWay || !outdoorSideRouteClosed(index, routeVisits))
        && (!lane || (lane.building === undefined ? index < 3 : index === lane.branch?.room)));
    const roadside = chooseReward && pickedRoom !== undefined
        ? roadsideCurios(area.site, area.battles, state.conquestVersion).find(node => node.battle === area.battle && node.room === roomIndex)?.destination : undefined;
    const cache = chooseReward && pickedRoom !== undefined
        ? mainRouteVaultCache(area.site, area.battles, state.stop, state.conquestVersion) : undefined;
    const mainCache = cache?.room === roomIndex && cache?.battle === area.battle ? cache?.destination : undefined;
    if (roomIndex === undefined || !isIndex(roomIndex) || (!roadside && !mainCache && !isCampfire && !sharedService && roomIndex >= count) || visited.includes(roomIndex))
        return state;
    // One-way map: once the battle's service stop is visited, the main-path Curio is behind the player (Sam, 2026-12-06).
    if (mainCache && serviceSpurPassesCache(area.site, area.battles) && mainCacheBehindService(roomIndex, visited))
        return state;
    if (branchClosed(branches, roomIndex, routeVisits) || (!isCampfire && !sharedService && oneWay && outdoorSideRouteClosed(roomIndex, shopMap ? routeVisits.filter(room => !isSharedServiceRoom(room)) : routeVisits)))
        return state;
    if (lane && (lane.building === undefined ? roomIndex >= 3 : roomIndex !== lane.branch?.room))
        return state;
    if (area.battle === 0 && area.approach !== undefined && roomIndex !== area.approach)
        return state;
    if (area.site.kind === 'secret')
        return state;
    const branch = branches.find(candidate => candidate.room === roomIndex);
    // LANE GUARD: a seeded fork's own Skirmish, else the even-lane guard every side lane gets from v85.
    // It runs before the Rest Site opens, because from v88 the straight middle lane guards the Rest Site itself.
    const corridor = {
        hasCenterCurio: roadsideCurios(area.site, area.battles, state.conquestVersion).some(node => node.battle === area.battle && node.room === CENTER_OUTDOOR_CURIO),
        hasCampfire: (state.conquestVersion ?? 0) >= MAP_VISITS_CONQUEST_VERSION && !innHere && sharedRestBattle(area.site, area.battles) === area.battle && area.approach === undefined,
        hasCache: mainRouteVaultCache(area.site, area.battles, state.stop, state.conquestVersion)?.battle === area.battle,
    };
    const guard = branch?.skirmish ?? laneGuard(area.site, area.battles, area.battle, roomIndex, {
        dailyKey: state.dailyKey, stop: state.stop, attempt: state.attempt, version: area.branchRules ?? state.conquestVersion, rulesVersion: state.conquestVersion, shortTrials: state.shortBattleTrials },
        { visited: routeVisits, corridor });
    if (guard && !(area.branchWon?.battle === area.battle && area.branchWon.room === roomIndex)) {
        return beginAreaBattle(state, { ...area, battle: area.battles.length, wave: 0,
            battles: [...area.battles, guard],
            branchCombat: { battle: area.battle, wave: area.wave, room: roomIndex, ...(chooseReward && { chooseReward: true }),
                // Clients that send manualShop return to the map after a guard even when a Shop waits behind it (Sam, 2026-12-06);
                // older logged clicks without it still auto-enter the shop, so saved runs replay unchanged.
                ...(manualCurio && (manualShop || !(extraShop?.battle === area.battle && extraShop.room === roomIndex)) && { manualCurio: true }),
                ...(eventLibrary && { eventLibrary: true }), ...(shopMap && { shopMap: true }), ...(worldStock && { worldStock: true }), ...(curatedEvents && { curatedEvents: true }), ...(currentShopStock && { currentShopStock: true }), ...(discountLimitedUses && { discountLimitedUses: true }), camp: phase },
        });
    }
    if (sharedService && roomIndex === REGIONAL_INN_ROOM) {
        if (visited.includes(CAMPFIRE_ROOM))
            return state;
        return openRestSite(state, { kind: 'rest-site', style: 'inn',
            resume: { kind: 'area-camp', explored: phase.explored + 1, visited: [...visited, roomIndex] } });
    }
    if (isCampfire || ((state.conquestVersion ?? 0) >= MAP_VISITS_CONQUEST_VERSION && areaTerrain(area.site) === 'village' && roomIndex === 0)) {
        if (area.restRoom !== undefined)
            return state;
        return openRestSite({ ...state, area: { ...area, restRoom: roomIndex } }, { kind: 'rest-site', style: isCampfire ? 'campfire' : 'inn',
            resume: { kind: 'area-camp', explored: phase.explored + 1, visited: [...visited, roomIndex] } });
    }
    const tomes = (state.conquestVersion ?? 0) >= TOME_SHOPS_CONQUEST_VERSION;
    const currentPrices = (offers: ReturnType<typeof rollSinCurioStock>) => currentShopStock ? currentStoryStockPrices(offers, discountLimitedUses === true) : offers;
    const statusAmulets = (state.conquestVersion ?? 0) >= STATUS_AMULETS_CONQUEST_VERSION;
    const vitalGear = (state.conquestVersion ?? 0) >= VITAL_BOONS_CONQUEST_VERSION;
    const specialStock = worldStock || tomes ? { hexBoxFound: state.foundHexBox, tomes, statusAmulets, vitalGear, fewerWares: (state.conquestVersion ?? 0) >= FEWER_SIN_WARES_CONQUEST_VERSION } : undefined;
    if ((sharedService && roomIndex === REGIONAL_SMITH_ROOM) ||
        ((state.conquestVersion ?? 0) >= MAP_VISITS_CONQUEST_VERSION && areaTerrain(area.site) === 'village' && roomIndex === 1)) {
        const seed = stopSeed(rewardSeedKey(state), 'blacksmith:' + state.attempt + ':' + area.site.name, state.stop);
        return { ...state, phase: { kind: 'sin-curio', sin: 'sloth', explored: phase.explored + 1, visited: [...visited, roomIndex],
                blacksmith: { sloth: (state.conquestVersion ?? 0) < ROAMING_SLOTH_CONQUEST_VERSION && isSlothAtBlacksmith(seed + 17) },
                offers: rollBlacksmithStock(seed, card => imbueBoxTargets(state, card).length > 0, tomes, currentShopStock === true) } };
    }
    if (sharedShop || (extraShop?.battle === area.battle && extraShop.room === roomIndex)) {
        const sin = mapSinMerchant({ ...shopSeed, version: state.conquestVersion ?? shopSeed.version }, area.site, area.battle, roomIndex);
        const seed = stopSeed(rewardSeedKey(state), 'map-shop-stock:' + state.attempt + ':' + area.site.name + ':' + roomIndex, state.stop);
        return { ...state, phase: { kind: 'sin-curio', sin, explored: phase.explored + 1, visited: [...visited, roomIndex],
                offers: currentPrices(rollSinCurioStock(sin, sinCurioGold(state), seed, true, true, state.deck, specialStock, legacyUtilityExclusions(state))) } };
    }
    const progress = state.secretProgress;
    const vaultCacheStops = mainCache ? [...new Set([...(progress?.vaultCacheStops ?? []), state.stop])] : undefined;
    const keyFound = vaultCacheStops?.length === VAULT_CACHE_GOAL && progress?.vaultCacheStops?.length !== VAULT_CACHE_GOAL;
    const eventLibraryRules = eventLibrary === true || (state.conquestVersion ?? 0) >= MAP_VISITS_CONQUEST_VERSION;
    const authoredBuilding = roomIndex < 3 && areaTerrain(area.site) === 'village'
        && (pickedRoom !== undefined || eventLibraryRules);
    // ROLLED MAIN CURIO: newer runs roll the main-path Curio like any other; only the Vault Key count remains.
    const fixedMainCache = mainCache && isFixedMainCacheRun(state.conquestVersion) ? mainCache : undefined;
    // A rolled main-path Curio may turn into a fight, a shop or a draft, so record the Vault Key visit up front.
    if (!fixedMainCache && vaultCacheStops) state = { ...state, secretProgress: { ...progress, vaultCacheStops } };
    const generated = fixedMainCache && vaultCacheStops ? {
        ...fixedMainCache, detail: keyFound ? 'Beneath the card lies a brass key to the Gilded Vault.' :
            fixedMainCache.detail,
        ...(keyFound && { vaultKey: true as const }),
    } : roadside ?? branches.find(branch => branch.room === roomIndex)?.event ?? areaRoomEvent(state.dailyKey, state.stop, area.site, area.battle, { ...battle, rooms: originalCount }, roomIndex, !!state.deckImbues && !state.promisedToGreed, authoredBuilding, state.conquestVersion);
    const region = regionIndexOf(state.stop);
    const clueRoom = !!progress && area.site.kind !== 'capital' && area.battle === 0 && roomIndex === 0;
    const findsSeed = clueRoom && region === 2 && !progress?.seed;
    const findsFragment = clueRoom && region === 5 && (progress?.fragments ?? 0) < 3;
    const directCache = (state.conquestVersion ?? 0) >= STORY_POLISH_CONQUEST_VERSION && !!branch?.event.reward;
    const eligibleCurio = eventLibraryRules
        && !authoredBuilding && !fixedMainCache && !directCache && !generated.secret && !generated.greed && !findsSeed && !findsFragment;
    const slothSeed = stopSeed(rewardSeedKey(state), 'roaming-sloth:' + state.attempt + ':' + area.site.name + ':' + area.battle + ':' + roomIndex, state.stop);
    const specialCurio = eligibleCurio && state.matchGirl?.status !== 'following' && !generated.fixedCard;
    if (draftPick === undefined && curatedEvents && eligibleCurio && !generated.fixedCard &&
        (state.conquestVersion ?? 0) >= FIERY_CORRUPTION_CONQUEST_VERSION && !state.corruptedKey &&
        region <= CORRUPTION_LAST_REGION_INDEX + 1 && countCorruptionDiscoveries(state.curioEventsSeen) >= CORRUPTION_DISCOVERY_GOAL) {
        return { ...state, phase: { kind: 'area-camp', explored: phase.explored + 1, visited: [...visited, roomIndex],
          storyCurio: { id: CORRUPTED_KEY_CURIO_ID } } };
    }
    const slothEligible = specialCurio && area.site.kind === 'field' && !area.site.cityBoss;
    // Rising odds: one roll on the Sloth seed picks Sloth, an ambush, or the normal event draw.
    const risingOdds = (state.conquestVersion ?? 0) >= CURIO_AMBUSH_CONQUEST_VERSION && specialCurio && !guard;
    const beforeCurioRoll = state;
    const misses = curioMissesIn(state.curioOdds, region);
    const outcome = risingOdds ? rollCurioOutcome(nextInt(slothSeed, 100)[0], misses, slothEligible, roadsideStepPercent(state.conquestVersion ?? 0)) : undefined;
    if (outcome) state = { ...state, curioOdds: { region, ...nextCurioOdds(misses, outcome, slothEligible) } };
    if (outcome === 'ambush') {
        const ambushSeed = stopSeed(rewardSeedKey(state), 'curio-ambush:' + state.attempt + ':' + area.site.name + ':' + area.battle + ':' + roomIndex, state.stop);
        const camp: CampPhase = { kind: 'area-camp', explored: phase.explored + 1, visited: [...visited, roomIndex],
            event: { title: 'Ambush survived', detail: 'The road is quiet again.' } };
        return beginAreaBattle(state, { ...area, battle: area.battles.length, wave: 0,
            battles: [...area.battles, buildCurioAmbush(ambushSeed, state.stop)], curioAmbush: { area, phase: camp } });
    }
    const legacySloth = !risingOdds && (state.conquestVersion ?? 0) >= ROAMING_SLOTH_CONQUEST_VERSION && slothEligible && rollsRoamingSloth(slothSeed);
    // ROADSIDE SINS: from v115 the roadside band opens any of the 6 shop Sins, each with its usual stock.
    if ((outcome === 'sloth' || legacySloth) && (state.conquestVersion ?? 0) >= ROADSIDE_SINS_CONQUEST_VERSION) {
        const sin = roadsideSinMerchant(stopSeed(rewardSeedKey(state), 'roadside-sin:' + state.attempt + ':' + area.site.name + ':' + area.battle + ':' + roomIndex, state.stop));
        const offers = sin === 'sloth'
            ? rollRoamingSlothStock(sinCurioGold(state), slothSeed, state.deck, specialStock, legacyUtilityExclusions(state))
            : rollSinCurioStock(sin, sinCurioGold(state), slothSeed, true, true, state.deck, specialStock, legacyUtilityExclusions(state));
        return { ...state, phase: { kind: 'sin-curio', sin, roadside: true, explored: phase.explored + 1,
                visited: [...visited, roomIndex], offers: currentPrices(offers) } };
    }
    if (outcome === 'sloth' || legacySloth) {
        return { ...state, phase: { kind: 'sin-curio', sin: 'sloth', explored: phase.explored + 1,
                visited: [...visited, roomIndex], offers: currentPrices(rollRoamingSlothStock(sinCurioGold(state), slothSeed, state.deck,
                  specialStock, legacyUtilityExclusions(state))) } };
    }
    const risingRarity = (state.conquestVersion ?? 0) >= CURIO_AMBUSH_CONQUEST_VERSION;
    const rarityMisses = state.eventRarityMisses ?? NO_RARITY_MISSES;
    const curioContext = {
        site: area.site, hasPellaReceipt: state.pellaReceipt === 'held', stop: state.stop, regionIndex: region, regionBossWins: state.stats.regionsConquered, finaleSite: area.site.kind === 'capital' && isFinalRegion(state), ...(state.matchGirl && state.matchGirl.status !== 'following' && { excludeMatchGirl: true as const }),
        regionName: curatedEvents ? CAMPAIGN_REGION_NAMES[region] ?? regionName(region) : regionName(region),
        ...(state.conquestVersion && { version: state.conquestVersion }),
        ...((state.conquestVersion ?? 0) >= EVENT_RARITY_CONQUEST_VERSION && { weightedRarity: true as const }),
        ...(risingRarity && { rarityMisses }),
    };
    const curioSeed = stopSeed(rewardSeedKey(state), 'curio:' + state.attempt + ':' + area.site.name + ':' + area.battle + ':' + roomIndex, state.stop);
    // Follow-ups use fixed, authored progression, not a rarity roll. Authored treasure,
    // ambush/Sloth and an existing Match Girl trail retain their original priorities.
    const nextStage = draftPick === undefined && curatedEvents && eligibleCurio && !generated.fixedCard && state.matchGirl?.status !== 'following' &&
        pendingStoryCurioChain(state.storyCurioChains, state.stop, curioContext.regionName, region, area.site, state.conquestVersion ?? 0);
    if (nextStage) return {
        ...state, phase: { kind: 'area-camp', explored: phase.explored + 1, visited: [...visited, roomIndex],
          storyCurio: { id: nextStage.stageId, chain: nextStage } },
    };
    // A draft is a preview: neither rarity nor encounter odds advance until a slot is picked.
    const drafting = (state.conquestVersion ?? 0) >= MILE_MARKER_DRAFT_CONQUEST_VERSION &&
        eventDraft === true && curatedEvents === true && eligibleCurio && !generated.fixedCard &&
        state.matchGirl?.status !== 'following' && isMileMarkerRoom(area.site, roomIndex);
    const draft = drafting ? draftCurioEvents(curioContext, state.curioEventsSeen ?? [], curioSeed, true) : [];
    if (draft.length && draftPick === undefined)
        return { ...beforeCurioRoll, phase: { ...phase, curioDraft: { room: roomIndex, options: draft.map(option => option.id) } } };
    const selected = draftPick === undefined ? undefined : draft[draftPick];
    if (draftPick !== undefined && (!selected || phase.curioDraft?.options[draftPick] !== selected.id))
        return beforeCurioRoll;
    const randomCurio = selected ?? (eligibleCurio ? drawCurioEvent(curioContext, state.curioEventsSeen ?? [], curioSeed, curatedEvents === true) : undefined);
    if (risingRarity && eligibleCurio) state = { ...state, eventRarityMisses: nextRarityMisses(rarityMisses, randomCurio?.rarity) };
    if ((state.conquestVersion ?? 0) >= MATCH_GIRL_CONQUEST_VERSION && eligibleCurio && !generated.fixedCard &&
        (randomCurio?.id === MATCH_GIRL_ID || (state.matchGirl?.status === 'following' && !randomCurio?.room.fixedCard))) {
        const trailSeed = stopSeed(rewardSeedKey(state), 'match-girl:' + state.attempt, 1);
        const [lengthRoll] = nextInt(trailSeed, 3);
        const trail = state.matchGirl ?? { visit: 0, length: lengthRoll + 4, status: 'following' as const };
        if (trail.status === 'following') {
            return { ...state, matchGirl: { ...trail, visit: trail.visit + 1 },
                curioEventsSeen: recordCurioEvent(state.curioEventsSeen ?? [], MATCH_GIRL_ID),
                phase: { kind: 'area-camp', explored: phase.explored + 1, visited: [...visited, roomIndex], matchGirlScene: {} } };
        }
    }
    if (randomCurio?.id === SHINIGAMI_ID && !generated.fixedCard) return {
        ...state, curioEventsSeen: recordCurioEvent(state.curioEventsSeen ?? [], SHINIGAMI_ID),
        phase: { kind: 'area-camp', explored: phase.explored + 1, visited: [...visited, roomIndex], shinigamiScene: 'offer' },
    };
    if (randomCurio && !generated.fixedCard && !findsSeed && !findsFragment && storyCurioFor(randomCurio.id)) {
      const chain = storyCurioChainEntry(randomCurio.id, state.storyCurioChains, state.conquestVersion ?? 0);
      return {
        ...state, curioEventsSeen: recordCurioEvent(state.curioEventsSeen ?? [], randomCurio.id),
        phase: { kind: 'area-camp', explored: phase.explored + 1, visited: [...visited, roomIndex],
          storyCurio: { id: randomCurio.id, ...(chain && { chain }) } },
      };
    }
    const event: RoomEvent = findsSeed ? { title: 'Druid’s Seed', detail: 'A living seed lies buried under the floor.', secret: true }
        : findsFragment ? { title: 'Star Fragment', detail: 'A sliver of starlight cuts through the dark.', secret: true }
            : randomCurio?.room ?? (curatedEvents && eligibleCurio ? quietFind(generated) : generated);
    const secretProgress = progress && {
        ...progress,
        ...(region === 0 && event.greed && (state.conquestVersion ?? 0) < VAULT_CACHE_CONQUEST_VERSION && { door: true as const }),
        ...(vaultCacheStops && { vaultCacheStops }),
        ...(findsSeed && { seed: true as const }),
        ...(findsFragment && { fragments: (progress.fragments ?? 0) + 1 }),
    };
    const heal = event.heal ? healInStoryRun(state, Math.ceil(state.maxHp * event.heal), state.character) : 0;
    const hp = Math.min(state.maxHp, state.hp + heal);
    const seed = stopSeed(rewardSeedKey(state), 'room-card:' + area.site.name + ':' + area.battle + ':' + roomIndex, state.stop);
    const card = event.fixedCard ? (!curioRewardExclusions(state).includes(event.fixedCard) ? event.fixedCard : undefined) : event.reward ? rollOffers(seed, event.reward, disabledCardExclusions(state), state.rewardStarter, state.character.skillPicks, state.deck, undefined, !!state.deckImbues, undefined, undefined, undefined, undefined, state.character.legacyTraitLayout, hasRunGuardExpansion(state))
        .find(id => !runOwnsUnique(state, state.deck, id)) : undefined;
    const result = card ? 'Found: ' + getCard(card).name : event.heal ? 'Recovered ' + (hp - state.hp) + ' HP' : undefined;
    const room = { ...event, ...(result && { result }), ...(card && chooseReward && { cardOffer: card }) };
    const visits = { explored: phase.explored + 1, event: room,
        ...((branches.length || pickedRoom !== undefined || area.approach !== undefined || phase.visited) && { visited: [...visited, roomIndex] }) };
    // Existing reward and secret-room results retain priority, including Greed's old card bargain.
    const sin = (state.conquestVersion ?? 0) >= 5
        && (!eventLibraryRules || authoredBuilding) && !event.secret && !event.greed && !event.heal && !event.reward
        ? rollSinCurio(stopSeed(rewardSeedKey(state), 'sin-curio:' + area.site.name + ':' + area.battle + ':' + roomIndex, state.stop))
        : undefined;
    if (sin && (sin !== 'sloth' || (state.conquestVersion ?? 0) < ROAMING_SLOTH_CONQUEST_VERSION))
        return { ...state, phase: { kind: 'sin-curio', sin, explored: visits.explored,
                ...(visits.visited && { visited: visits.visited }), offers: currentPrices(rollSinCurioStock(sin, sinCurioGold(state), seed, (state.conquestVersion ?? 0) >= 7, (state.conquestVersion ?? 0) >= MAP_VISITS_CONQUEST_VERSION, state.deck, tomes ? specialStock : undefined, legacyUtilityExclusions(state))) } };
    const foundHexBox = !state.foundHexBox && state.stop >= 3 && !event.secret && !event.greed && !event.heal && !event.reward && !event.fixedCard &&
        nextInt(stopSeed(rewardSeedKey(state), 'hex-box:' + area.site.name + ':' + area.battle + ':' + roomIndex, state.stop), 100)[0] < 8;
    const finalVisits = foundHexBox ? { ...visits, event: {
            title: 'The Unclaimed Reliquary', detail: 'An iron box lies under a broken seal. A red hex still burns on the lid.', result: 'Found: Hex Box',
        } } : visits;
    return { ...state, ...(secretProgress && { secretProgress }),
        ...(randomCurio && !foundHexBox && { curioEventsSeen: recordCurioEvent(state.curioEventsSeen ?? [], randomCurio.id) }),
        ...(foundHexBox && { foundHexBox: true as const }), hp, deck: card && !chooseReward ? [...state.deck, card] : state.deck,
        phase: event.greed ? { kind: 'greed-bargain', ...finalVisits } : { kind: 'area-camp', ...finalVisits } };
}
export const localRunGoldSeed = (state: Pick<RunState, 'dailyKey' | 'attempt'>) => 'local:' + state.dailyKey + ':' + state.attempt;

/** A temporarily stashed card still counts as owned for Unique rules. */
const runOwnedCards = (state: RunState, active = state.deck): CardId[] =>
  state.restStash?.length ? [...active, ...state.restStash.map(card => card.id)] : active;

export const hasMatchbox = (state: RunState): boolean => runOwnedCards(state).includes('finalMatch');

/** Only run-long healing effects apply to camp and event healing. Fight-only buffs are snapshot into actual combat. */
function healInStoryRun(state: RunState, base: number, owner: NonNullable<Parameters<typeof healingAmount>[1]>): number {
  const modifiers = state.storyCurioModifiers?.active.filter(modifier => modifier.stat === 'healingReceived' && modifier.expiresAtCompletedFights === null && storyCurioModifierInRegion(modifier, regionIndexOf(state.stop)));
  return healingAmount(base, { ...owner, storyCurioRelics: state.storyCurioRelics,
    ...(modifiers?.length && { storyCurioFight: { ordinal: 0, modifiers } }) });
}

const storyCurioCursePool = (state: RunState, family: StoryCurioChoice['curseFamily'] | 'any', excludeSurvive = false) => WORLD_CURSES.filter(curse =>
  (family === 'any' || curse.family === family) && (!excludeSurvive || !worldCurseRules(curse.id)?.survive) && curse.id !== state.pandoraEffect && curse.id !== state.matchGirlCurse &&
  curse.id !== state.blackNoteCurse && !state.storyCurioCurses?.includes(curse.id));

// Fixed v52 candidate IDs: catalogue additions must not change an issued run.
const STORY_CURIO_UTILITY_CARDS_V52 = {
  common: ['purge', 'clearMind'],
  uncommon: ['seethe', 'bloodPact', 'thawingSalve', 'cutpursesBreath'],
} as const satisfies Record<'common' | 'uncommon', readonly CardId[]>;

const storyCurioUtilityFilter = (state: RunState, rarity: 'common' | 'uncommon'): StoryCurioCardFilter => ({
  pool: 'standard',
  candidates: STORY_CURIO_UTILITY_CARDS_V52[rarity],
  regionIndex: regionIndexOf(state.stop),
  rarities: [rarity],
  types: ['utility'],
  ownedCards: runOwnedCards(state),
});

/** The uncapped base, excluding bonuses that are recomputed when gear or traits change. */
const inferRunBaseHp = (state: RunState, maxHp: number): number =>
  Math.ceil(unscaleRunMaxHp(maxHp, state.storyCurioMaxHp?.percent) * 100 /
    (100 - gearMaxHpTradePercent(state.character.equipment))) - (state.borrowedHp ?? 0) -
    equipmentValue(state.character.equipment, 'maxHp') - buildStats(state.character).maxHp + PLAYER_MAX_HP;

/** Keep run-long sacrifices separate from healing, equipment and percentage boosts. */
const maxHpBeforeCurioCosts = (state: RunState, maxHp = state.maxHp): number => {
  const loss = state.storyCurioMaxHpLost ?? 0;
  if (!loss) return maxHp;
  if (maxHp > 1) return maxHp + loss;
  // At the 1 HP floor, cap + loss no longer recovers the uncut value.
  const character = state.character;
  return traitHealth(0, maxHp, character.traits, character, character.highestVigor, state.baseMaxHp,
    character.traitNodes, character.highestVigorHp, state.borrowedHp, character.highestEquipmentHpBonus,
    equipmentValue(character.equipment, 'maxHp'), gearMaxHpTradePercent(character.equipment),
    state.storyCurioMaxHp?.percent).maxHp;
};
const maxHpAfterCurioCosts = (state: RunState, maxHp: number): number => Math.max(1, maxHp - (state.storyCurioMaxHpLost ?? 0));

/** Block unavailable costs and already-owned offers before changing the run. */
const CURIO_STARTER_CARDS = new Set(starterNames.flatMap(starterPool));
const curioCanDestroyCopy = (state: RunState, card: CardId, index: number, eligibility: NonNullable<StoryCurioChoice['destroyCopies']>['eligibility']) => {
  const def = getCard(card);
  if (def.questOnly || isRunOnlyGiftCopy(state, index)) return false;
  if (eligibility === 'commonPlusNonBound') return def.rarity !== 'basic' && !def.judgement &&
    state.albumUtilitySlots?.[index] === undefined;
  if (eligibility === 'skillNonBound') return state.albumUtilitySlots?.[index] === undefined && isCurioSkillCard(card);
  if (eligibility === 'rareWeaponAttack') return (def.rarity === 'rare' || def.rarity === 'epic' || def.rarity === 'legendary') &&
    !CURIO_STARTER_CARDS.has(card) && !def.judgement && !state.carriedCards?.includes(card) &&
    state.albumUtilitySlots?.[index] === undefined &&
    ((def.type === 'melee' && (def.edge === 'sharp' || def.edge === 'blunt')) || def.type === 'range') &&
    def.effects.some(effect => effect.kind === 'damage' && effect.amount > 0 && !('self' in effect && effect.self));
  if (eligibility === 'nonstarterAttack') return def.rarity !== 'basic' && !CURIO_STARTER_CARDS.has(card) &&
    state.albumUtilitySlots?.[index] === undefined && isStoryCurioAttackCard(card);
  if (eligibility === 'expendableUtility') return def.type === 'utility' && (def.uses ?? 0) > 0 && state.albumUtilitySlots?.[index] === undefined;
  if (eligibility === 'nonstarter') return !CURIO_STARTER_CARDS.has(card);
  if (eligibility === 'nonstarterNonJudgement') return !CURIO_STARTER_CARDS.has(card) && !def.judgement;
  if (eligibility === 'attackRunOnly') return state.albumUtilitySlots?.[index] === undefined && def.type !== 'movement' && def.effects.some(effect => effect.kind === 'damage' || effect.kind === 'random' || effect.kind === 'reap');
  if (eligibility === 'epicPlus') return def.rarity === 'epic' || def.rarity === 'legendary';
  return eligibility === 'eligible' || (eligibility === 'runOnly' && state.albumUtilitySlots?.[index] === undefined);
};

const isDamagingMovement = (card: CardId): boolean => {
  const definition = getCard(card);
  return definition.type === 'movement' && definition.effects.some(effect => effect.kind === 'damage' && effect.amount > 0);
};
const requiresMovementDamageDeck = (option: StoryCurioChoice) => storyCurioEffectStat(option.effect) === 'movementDamage';
/** Mirror transformations never consume a Coffin-linked, Judgement, quest, or borrowed gift copy. */
const mirrorEligible = (state: RunState, card: CardId, index: number) =>
  curioCanDestroyCopy(state, card, index, 'eligible') && !getCard(card).judgement &&
  state.albumUtilitySlots?.[index] === undefined && !state.carriedCards?.includes(card);

const mirrorCanKeepFive = (state: RunState) =>
  !state.restStash?.length && state.deck.length >= 5 && state.deck.every((card, index) => mirrorEligible(state, card, index));

export function storyCurioDeckWagerTargets(state: RunState, option: StoryCurioChoice): CurioDeckCopy[] {
  if (option.effect.kind === 'keepFive') return mirrorCanKeepFive(state) ? state.deck.map((card, index) => ({ card, index })) : [];
  if (option.effect.kind === 'mirrorRebirth') {
    if (state.deck.filter((card, index) => mirrorEligible(state, card, index)).length < 4) return [];
    return state.deck.flatMap((card, index) => mirrorEligible(state, card, index) &&
      ['epic', 'legendary'].includes(getCard(card).rarity) ? [{ card, index }] : []);
  }
  const wager = option.destroyCopies;
  if (!wager || state.deck.length - (wager.minimum ?? wager.count) < restStashDeckFloor(state)) return [];
  const damageDeck = requiresMovementDamageDeck(option);
  const damagingMovementCount = damageDeck ? state.deck.filter(isDamagingMovement).length : 0;
  return state.deck.flatMap((card, index) => curioCanDestroyCopy(state, card, index, wager.eligibility) &&
    (!damageDeck || damagingMovementCount > 1 || damagingMovementCount === 1 && !isDamagingMovement(card)) ? [{ card, index }] : []);
}

export function storyCurioDeckWagerLimits(state: RunState, option: StoryCurioChoice) {
  if (option.effect.kind === 'keepFive') return { min: 5, max: mirrorCanKeepFive(state) ? 5 : 0 };
  const wager = option.destroyCopies;
  return wager ? { min: wager.minimum ?? wager.count,
    max: Math.min(wager.count, state.deck.length - restStashDeckFloor(state), storyCurioDeckWagerTargets(state, option).length) } : undefined;
}

/** Recompute from replay state, never from a submitted list or browser selection. */
function curioRevealedFilter(state: RunState, effect: Extract<StoryCurioChoice['effect'], { kind: 'revealedCard' }>) {
  const filter = storyCurioFilteredCardFilter(effect.group, regionIndexOf(state.stop), curioRewardExclusions(state));
  const starter = state.rewardStarter;
  const compatible = effect.classCompatible && starter
    ? filter.candidates.filter(id => matchesStoryRewardClass(id, starter))
    : filter.candidates;
  return effect.excludeWageredCards ? { ...filter, candidates: compatible.filter(isStoryCurioAttackCard) }
    : { ...filter, candidates: compatible };
}

export function storyCurioRevealedOffers(state: RunState, eventId: string, choice: number, option: StoryCurioChoice, deckCopies?: readonly CurioDeckCopy[]): readonly CardId[] {
  const effect = option.effect;
  if (effect.kind !== 'revealedCard' || (state.conquestVersion ?? 0) < FILTERED_CURIO_REWARDS_CONQUEST_VERSION) return [];
  const filter = curioRevealedFilter(state, effect);
  if (effect.excludeWageredCards) {
    const donor = deckCopies?.[0];
    if (deckCopies?.length !== 1 || !donor || !storyCurioDeckWagerTargets(state, option)
      .some(copy => copy.index === donor.index && copy.card === donor.card)) return [];
    // The pre-trade owned set already includes the sacrificed definition (and any other copies).
  }
  return pickStoryCurioCardRewards(
    stopSeed(rewardSeedKey(state), 'story-curio-revealed:' + state.attempt + ':' + eventId + ':' + choice, state.stop),
    filter,
    effect.offerCount,
  )[0];
}

/** Copy the printed card, not its Imbues, use counter, or Coffin ownership. */
export function storyCurioCopyTargets(state: RunState): CurioDeckCopy[] {
  const counts = new Map<CardId, number>();
  for (const card of runOwnedCards(state)) counts.set(card, (counts.get(card) ?? 0) + 1);
  const disabled = new Set(disabledCardExclusions(state));
  return state.deck.flatMap((card, index) => {
    const def = getCard(card);
    return counts.get(card) === 1 && isCardInPlay(card) && !disabled.has(card) && !isUniqueCard(card) &&
      !def.questOnly && !def.trainingOnly && !def.judgement && def.type !== 'imbue' && !(def.uses && def.uses > 0) &&
      !isRunOnlyGiftCopy(state, index) && state.albumUtilitySlots?.[index] === undefined && !state.carriedCards?.includes(card)
      ? [{ card, index }] : [];
  });
}

export function storyCurioDrawOrderTargets(state: RunState, eventId: string, effect: Extract<StoryCurioChoice['effect'], { kind: 'drawOrder' }>): CurioDeckCopy[] {
  if (state.curioDrawOrder?.length) return [];
  const candidates = state.deck.flatMap((card, index) => !getCard(card).questOnly &&
    (!effect.nonStarter || !CURIO_STARTER_CARDS.has(card)) &&
    !cardHasKeyword(card, state.deckImbues?.[index] ?? [], 'opening') ? [{ index, card }] : []);
  return effect.offered ? pickDistinct(stopSeed(rewardSeedKey(state), 'story-curio-draw-order-v52:' + state.attempt + ':' + eventId, state.stop),
    candidates, effect.offered)[0] : candidates;
}

const curioRewardExclusions = (state: RunState): CardId[] => [...runOwnedCards(state), ...disabledCardExclusions(state)];

function storyCurioChoiceHasDisabledCard(state: RunState, { effect }: StoryCurioChoice): boolean {
  const excluded = disabledCardExclusions(state);
  return excluded.length > 0 && ((effect.kind === 'card' && excluded.includes(effect.card)) ||
    ((effect.kind === 'filteredCard' || effect.kind === 'revealedCard') && effect.group === 'wolfShelterTrap' &&
      excluded.includes('sillSpike') && excluded.includes('pineLoop')));
}

function storyCurioHasFilteredReward(state: RunState, group: Parameters<typeof storyCurioFilteredCardFilter>[0]): boolean {
  return (state.conquestVersion ?? 0) >= FILTERED_CURIO_REWARDS_CONQUEST_VERSION &&
    eligibleStoryCurioCardRewards(storyCurioFilteredCardFilter(group, regionIndexOf(state.stop), curioRewardExclusions(state))).length > 0;
}

/** Hide only explicitly optional, empty reward branches; never renumber choices. */
export function isStoryCurioChoiceVisible(state: RunState, option: StoryCurioChoice): boolean {
  if (storyCurioChoiceHasDisabledCard(state, option)) return false;
  if (option.ivenBottle === 'consume' && (state.ivenBottle !== 'held' || option.effect.kind === 'equipmentSalvage' && !canGrantCurioEquipmentSalvage(state, option.effect, false))) return false;
  if (option.ivenBottle === 'grant' && (state.ivenBottle || state.curioEventsSeen?.includes('epic-veiled-wilds-the-bottle-in-the-floor'))) return false;
  if (requiresMovementDamageDeck(option) && !storyCurioDeckWagerTargets(state, option).length) return false;
  if (option.effect.kind === 'pellaRingOffer' && state.pellaReceipt !== 'held') return false;
  if (option.hideWithoutCurse && option.curseFamily && !storyCurioCursePool(state, option.curseFamily).length) return false;
  if (option.hideIfNoWorldItemRoom && option.effect.kind === 'worldItem') return state.phase.kind === 'area-camp' && !!state.phase.storyCurio && canGrantCurioWorldItem(state, state.phase.storyCurio.id, option.effect);
  return option.effect.kind !== 'filteredCard' || !option.effect.hideIfUnavailable ||
    storyCurioHasFilteredReward(state, option.effect.group);
}

export function storyCurioRewardClasses(state: RunState): readonly StarterName[] {
  return starterNames.filter(name => name !== (state.rewardStarter ?? 'Warrior'));
}

// STORY CURIO CHOICE AVAILABILITY
/** Why a Curio choice can't be taken right now, or undefined when it can. One source of truth for the button and the reducer. */
export function storyCurioChoiceBlockReason(state: RunState, option: StoryCurioChoice): string | undefined {
  if (storyCurioChoiceHasDisabledCard(state, option)) return 'That card is switched off.';
  if (option.effect.kind === 'skillReshape' && !storyCurioSkillReshapeCount(state)) return 'No Attacks to reshape.';
  if (option.ivenBottle && !isStoryCurioChoiceVisible(state, option)) return "You don't carry the bottle.";
  if (option.equipmentStake && !storyCurioEquipmentStakeChoices(state, option).length) return 'No gear to stake.';
  if (option.effect.kind === 'equipmentSalvage' && !canGrantCurioEquipmentSalvage(state, option.effect, !!option.equipmentStake)) return 'No gear it can use.';
  if (option.effect.kind === 'albumTransfer' && storyCurioAlbumCandidates(state, option.effect.count).length < (option.effect.count ?? 1)) return 'Not enough cards for the Coffin.';
  if (option.pellaReceipt === 'consume' && state.pellaReceipt !== 'held') return "You need Pella's receipt.";
  if (option.effect.kind === 'holyRelicChoice' && HEAVEN_SERVICE_RELICS.some(relic => state.storyCurioRelics?.includes(relic))) return 'You already carry a holy relic.';
  const resolved = resolveStoryCurioEffect(option.effect, storyCurioEffectContext(state));
  if (resolved.kind === 'scornRanks' && (state.storyCurioScornRanks || effectiveRunScornRank(state.character.traits.scorn, resolved.amount) === state.character.traits.scorn)) return "Your Scorn can't rise further.";
  if (resolved.kind === 'maxHpGrowth' && state.storyCurioMaxHp) return 'Already taken this run.';
  if (option.effect.kind === 'curioArtifact' && state.storyCurioArtifacts?.includes(option.effect.artifact)) return 'You already have this Artifact.';
  if (option.effect.kind === 'runRelic' && state.storyCurioRelics?.includes(option.effect.relic)) return 'You already have this relic.';
  if ((option.effect.kind === 'lethalRevive' || option.effect.kind === 'openingGuard' && option.effect.revive) &&
      (state.storyCurioRevive || storyCurioOpeningGuardReviveSource(snapshotStoryCurioFight(state.storyCurioModifiers, regionIndexOf(state.stop))) || equipmentValue(state.character.equipment, 'lastBreath') ||
       combineWorldCurseRules(state.pandoraEffect, state.matchGirlCurse, state.blackNoteCurse, ...(state.storyCurioCurses ?? []))?.survive)) return 'You already have a revive.';
  const limits = storyCurioDeckWagerLimits(state, option);
  if (option.effect.kind === 'imbueTransfer' && !storyCurioImbueDonors(state).length) return 'No Imbues to move.';
  if (limits && limits.max < limits.min) return 'Not enough cards to wager.';
  if (option.effect.kind === 'copyDeckCard' && !storyCurioCopyTargets(state).length) return 'No cards can be copied.';
  if (option.effect.kind === 'drawOrder' && (state.phase.kind !== 'area-camp' || !state.phase.storyCurio ||
      !storyCurioDrawOrderTargets(state, state.phase.storyCurio.id, option.effect).length)) return 'No cards to set in order.';
  if (option.effect.kind === 'worldItem' && (state.phase.kind !== 'area-camp' || !state.phase.storyCurio ||
      !canGrantCurioWorldItem(state, state.phase.storyCurio.id, option.effect))) return curioBagCanFitNewStack(state) ? 'Already found here.' : 'Your pack is full.';
  if (option.randomWorldCurse && !storyCurioCursePool(state, 'any').length) return 'No Curse left to give.';
  if (option.effect.kind === 'tieredCard' && !storyCurioHasFilteredReward(state, option.effect.primary) && !storyCurioHasFilteredReward(state, option.effect.fallback)) return 'No cards left to offer.';
  if (option.curseFamily && !storyCurioCursePool(state, option.curseFamily, option.effect.kind === 'lethalRevive').length) return 'No Curse left to give.';
  // The duel's prize is a Legendary amulet, so a full pack blocks it; say so instead of a vague "Not available".
  if (option.effect.kind === 'colossusDuel' && (!state.area || state.phase.kind !== 'area-camp' || !state.phase.storyCurio ||
      !rollColossusAmulet(state, state.phase.storyCurio.id))) return curioBagCanFitNewStack(state) ? 'Not available here.' : 'Your pack is full.';
  if (option.effect.kind === 'card' &&
      (option.effect.card === 'colossus' || option.effect.card === 'corruptedSun') &&
      runOwnsUnique(state, state.deck, option.effect.card)) return 'You already own this card.';
  if (option.effect.kind === 'randomLegendaryEquipment' && (state.phase.kind !== 'area-camp' || !state.phase.storyCurio ||
      !randomStoryCurioLegendaryEquipment(state, state.phase.storyCurio.id))) return 'No Legendary gear left.';
  if (option.effect.kind === 'fixedEquipment' && !fixedCurioEquipment(state, option.effect.id)) return 'You already have this gear.';
  // Gluttony's jewelry needs a free bag slot before he takes the card.
  if (option.effect.kind === 'gluttonyFeast' && !curioBagCanFitNewStack(state)) return 'Your pack is full.';
  if (option.effect.kind === 'envyCurse' && !storyCurioCursePool(state, 'any').length) return 'No Curse left to give.';
  if (option.effect.kind === 'legendaryEquipmentOffer' && (state.phase.kind !== 'area-camp' || !state.phase.storyCurio ||
      storyCurioLegendaryEquipmentOffers(state, state.phase.storyCurio.id).length !== 2)) return 'No Legendary gear left.';
  if (option.effect.kind === 'pellaRingOffer' && (state.phase.kind !== 'area-camp' || !state.phase.storyCurio ||
      storyCurioPellaRingOffers(state, state.phase.storyCurio.id).length !== 3)) return 'No rings left to offer.';
  if (option.effect.kind === 'rareRingOffer' && (state.phase.kind !== 'area-camp' || !state.phase.storyCurio ||
      storyCurioRareRingOffers(state, state.phase.storyCurio.id).length !== 2)) return 'No rings left to offer.';
  if (option.effect.kind === 'curioRisk' && (!hasValidCurioRiskWeights(option.effect) ||
      option.effect.outcomes.some(({ result }) => result.kind === 'curse' ? !storyCurioCursePool(state, result.family).length :
        (result.kind === 'card' || result.kind === 'cardOffer') && !(result.withoutEligible && !option.cost) && !eligibleStoryCurioCardRewards(storyCurioFilteredCardFilter(result.group, regionIndexOf(state.stop), curioRewardExclusions(state))).length))) return 'No rewards left to risk.';
  if (option.effect.kind === 'goldWager' && (option.cost?.kind !== 'gold' || option.cost.amount <= 0 ||
      !Number.isSafeInteger(option.effect.chance) || option.effect.chance < 1 || option.effect.chance > 100 ||
      !Number.isSafeInteger(option.effect.gross) || option.effect.gross <= 0 ||
      !!option.effect.missCurse && !storyCurioCursePool(state, option.effect.missCurse).length)) return 'Not available here.';
  if (option.effect.kind === 'card' && runOwnedCards(state).includes(option.effect.card)) return 'You already own this card.';
  if (option.effect.kind === 'revealedCard' &&
      ((state.conquestVersion ?? 0) < FILTERED_CURIO_REWARDS_CONQUEST_VERSION ||
       eligibleStoryCurioCardRewards(curioRevealedFilter(state, option.effect)).length < option.effect.offerCount)) return 'No cards left to offer.';
  if (option.effect.kind === 'filteredCard' &&
      ((state.conquestVersion ?? 0) < FILTERED_CURIO_REWARDS_CONQUEST_VERSION ||
       !eligibleStoryCurioCardRewards(storyCurioFilteredCardFilter(option.effect.group, regionIndexOf(state.stop), curioRewardExclusions(state))).length)) return 'No cards left to offer.';
  if (option.effect.kind === 'utilityCard' &&
      ((state.conquestVersion ?? 0) < FILTERED_CURIO_REWARDS_CONQUEST_VERSION ||
       eligibleStoryCurioCardRewards(storyCurioUtilityFilter(state, option.effect.rarity)).length === 0)) return 'No cards left to offer.';
  if (option.cost?.kind === 'gold' && sinCurioGold(state) < option.cost.amount) return `Need ${option.cost.amount} Gold.`;
  if (option.cost?.kind === 'maxHp' && (state.hp <= 0 || storyCurioHpCost(state.maxHp, option.cost.amount) >= state.maxHp)) return 'Not enough Max HP.';
  if (option.cost?.kind === 'hp' && !(option.cost.lethal ? state.hp > 0 : state.hp > storyCurioHpCost(state.maxHp, option.cost.amount))) return 'Not enough HP.';
  return undefined;
}

/** A Curio choice is open exactly when nothing blocks it. */
export function canChooseStoryCurio(state: RunState, option: StoryCurioChoice): boolean {
  return storyCurioChoiceBlockReason(state, option) === undefined;
}

/** Keep the existing deck floor and at least one Attack. Replacements are replay-generated, never client-submitted. */
function storyCurioSkillReshape(state: RunState, eventId: string) {
  if (state.deck.length < restStashDeckFloor(state)) return undefined;
  const original = state.deck;
  const deck = [...original];
  const deckImbues = { ...state.deckImbues };
  let attacks = original.filter(isStoryCurioAttackCard).length;
  let count = 0;
  for (const [index, id] of original.entries()) {
    if (attacks <= 1) break;
    if (!isStoryCurioAttackCard(id) || curioAlbumProtectedCopy(state, id, index)) continue;
    const options = curioSkillGenerationPool(getCard(id).rarity, regionIndexOf(state.stop))
      .filter(card => !runOwnsUnique(state, deck, card));
    if (!options.length) continue;
    const seed = stopSeed(rewardSeedKey(state), 'curio-skill-reshape-v52:' + state.attempt + ':' + eventId + ':' + index, state.stop);
    deck[index] = pickOne(seed, options)[0];
    delete deckImbues[index];
    count++;
    attacks--;
  }
  return count ? { deck, count, ...(state.deckImbues && { deckImbues }) } : undefined;
}

export function storyCurioSkillReshapeCount(state: RunState): number {
  return state.phase.kind === 'area-camp' && state.phase.storyCurio
    ? storyCurioSkillReshape(state, state.phase.storyCurio.id)?.count ?? 0 : 0;
}

function chooseTieredCurioCard(state: RunState, id: string, choice: number, effect: Extract<StoryCurioChoice['effect'], { kind: 'tieredCard' }>): CardId | undefined {
  const seed = stopSeed(rewardSeedKey(state), 'story-curio-tiered-v52:' + state.attempt + ':' + id + ':' + choice, state.stop);
  const [roll, afterRoll] = nextInt(seed, 100);
  const order = roll < effect.primaryChance ? [effect.primary, effect.fallback] : [effect.fallback, effect.primary];
  for (const group of order) {
    const card = pickStoryCurioCardRewards(afterRoll, storyCurioFilteredCardFilter(group, regionIndexOf(state.stop), curioRewardExclusions(state)), 1)[0][0];
    if (card) return card;
  }
}

/** Only the active deck can supply exact owned copies for the anvil. */
export function storyCurioImbueRecipients(state: RunState, donor: CurioDeckCopy, imbueIndex: number): CurioDeckCopy[] {
  if (state.deck[donor.index] !== donor.card || !curioCanDestroyCopy(state, donor.card, donor.index, 'eligible') ||
      state.deck.length - 1 < restStashDeckFloor(state)) return [];
  const imbue = state.deckImbues?.[donor.index]?.[imbueIndex];
  if (!imbue) return [];
  return state.deck.flatMap((card, index) => index !== donor.index &&
    canImbueOnto(imbue.gift, card, state.deckImbues?.[index] ?? [], imbueFitOf(state)) ? [{ index, card }] : []);
}

export function storyCurioImbueDonors(state: RunState): CurioDeckCopy[] {
  return state.deck.flatMap((card, index) => state.deckImbues?.[index]?.some((_, giftIndex) =>
    storyCurioImbueRecipients(state, { card, index }, giftIndex).length > 0) ? [{ card, index }] : []);
}

function prepareStoryCurioImbueTransfer(state: RunState, copies: readonly CurioDeckCopy[] | undefined, imbueIndex: number | undefined) {
  if (copies?.length !== 2 || imbueIndex === undefined || !isIndex(imbueIndex)) return;
  const [donor, recipient] = copies;
  if (!donor || !recipient || !storyCurioImbueRecipients(state, donor, imbueIndex)
      .some(copy => copy.index === recipient.index && copy.card === recipient.card)) return;
  const gift = state.deckImbues?.[donor.index]?.[imbueIndex];
  const destruction = prepareCurioDeckDestruction(state, [donor], 1, (card, index) => curioCanDestroyCopy(state, card, index, 'eligible'));
  if (!gift || !destruction) return;
  const index = recipient.index - (donor.index < recipient.index ? 1 : 0);
  const deckImbues = { ...destruction.deckImbues, [index]: [...(destruction.deckImbues?.[index] ?? []), gift] };
  return { ...destruction, deckImbues };
}

/** Transfers are not destruction; existing Coffin-origin and bound copies stay protected. */
export function storyCurioAlbumCandidates(state: RunState, count = 1): CurioDeckCopy[] {
  if (!state.facedRegionBoss || state.deck.length - count < restStashDeckFloor(state)) return [];
  return state.deck.flatMap((card, index) => curioAlbumProtectedCopy(state, card, index) ? [] : [{ card, index }]);
}

function curioAlbumProtectedCopy(state: RunState, card: CardId, index: number) {
  return !isCardInPlay(card) || CURIO_STARTER_CARDS.has(card) || getCard(card).questOnly ||
    getCard(card).judgement === true || isRunOnlyGiftCopy(state, index) || state.albumUtilitySlots?.[index] !== undefined;
}

/** Only server-authorized copies reach persistence; this function is deterministic for replay. */
export function applyCurioAlbumTransfer(state: RunState, action: CurioAlbumTransferAction): RunState {
  const { phase } = state;
  if (!state.facedRegionBoss || phase.kind !== 'area-camp' || !phase.storyCurio ||
      phase.storyCurio.id !== action.eventId || phase.storyCurio.result || phase.storyCurio.equipmentReveal) return state;
  const event = storyCurioFor(action.eventId);
  if (!event) return state;
  const choices = storyCurioChoices(event, state.conquestVersion ?? 0);
  const choice = ([0, 1, 2] as const).find(index => choices[index]?.effect.kind === 'albumTransfer');
  if (choice === undefined) return state;
  const option = choices[choice];
  if (!option || option.effect.kind !== 'albumTransfer' || (option.cost && option.cost.kind !== 'gold')) return state;
  const copies = curioAlbumSelectedCopies(action);
  const price = option.cost?.amount ?? 0;
  if (copies.length !== (option.effect.count ?? 1) || !Number.isSafeInteger(price) || price < 0 || sinCurioGold(state) < price) return state;
  const moving = prepareCurioAlbumDeckRemoval(state, copies, restStashDeckFloor(state),
    (card, index) => curioAlbumProtectedCopy(state, card, index));
  if (!moving) return state;
  const chain = phase.storyCurio.chain;
  const storyCurioChains = chain && advanceStoryCurioChain(state.storyCurioChains, chain, choice,
    state.stop, regionIndexOf(state.stop), state.conquestVersion ?? 0);
  if (chain && !storyCurioChains) return state;
  return { ...state, ...moving, ...(storyCurioChains && { storyCurioChains }),
    sinCurioSpent: (state.sinCurioSpent ?? 0) + price,
    phase: { ...phase, storyCurio: { ...phase.storyCurio, result: { choice, hp: 0, gold: -price } } } };
}

function prepareMirrorDeck(state: RunState, eventId: string, option: StoryCurioChoice, selected?: readonly CurioDeckCopy[]) {
  const keep = option.effect.kind === 'keepFive';
  if (!selected || selected.length !== (keep ? 5 : 3)) return;
  const candidates = storyCurioDeckWagerTargets(state, option);
  const indices = new Set(selected.map(copy => copy.index));
  if (indices.size !== selected.length ||
      !selected.every(copy => candidates.some(target => target.index === copy.index && target.card === copy.card))) return;
  if (keep) {
    const discarded = state.deck.flatMap((card, index) => indices.has(index) ? [] : [{ card, index }]);
    return discarded.length ? prepareCurioDeckDestruction(state, discarded, discarded.length,
      (card, index) => mirrorEligible(state, card, index)) : { deck: [...state.deck] };
  }

  const destruction = prepareCurioDeckDestruction(state, selected, 3, (card, index) => mirrorEligible(state, card, index));
  if (!destruction) return;
  const survivors = state.deck.flatMap((card, index) => indices.has(index) ? [] : [{ card, index }]);
  const replace = new Set(survivors.flatMap(({ card, index }, offset) => mirrorEligible(state, card, index) ? [offset] : []));
  if (!replace.size) return;
  const region = regionIndexOf(state.stop);
  const pool = MIRROR_REBIRTH_POOL.filter(id => isCardInPlay(id) && !getCard(id).trainingOnly &&
    (CAMPAIGN_CARD_REGIONS[id] ?? 0) <= region);
  const occupied = new Set([...survivors.flatMap(({ card }, index) => replace.has(index) ? [] : [card]), ...(state.restStash?.map(copy => copy.id) ?? [])]);
  let seed = stopSeed(rewardSeedKey(state), 'story-curio-mirror-rebirth-v52:' + state.attempt + ':' + eventId, state.stop);
  const deck: CardId[] = [];
  for (const [index, original] of destruction.deck.entries()) {
    if (!replace.has(index)) { deck.push(original); continue; }
    const choices = pool.filter(id => id !== original && (!isUniqueCard(id) || !occupied.has(id)));
    if (!choices.length) return;
    const [next, rng] = pickOne(seed, choices);
    seed = rng;
    occupied.add(next);
    deck.push(next);
  }
  return { ...destruction, deck,
    ...(destruction.deckImbues && { deckImbues: Object.fromEntries(Object.entries(destruction.deckImbues)
      .filter(([index]) => !replace.has(Number(index)))) }),
    ...(destruction.curioDrawOrder && { curioDrawOrder: destruction.curioDrawOrder.filter(copy => !replace.has(copy.index)) }),
  };
}

/** For the animation and settlement, pick the destination before the guess and never reroll it. */
export function storyCurioCupPosition(state: RunState): number | undefined {
  if (state.phase.kind !== 'area-camp' || state.phase.storyCurio?.id !== THREE_CUPS_ID ||
      !state.phase.storyCurio.cupsStarted) return undefined;
  return nextInt(stopSeed(rewardSeedKey(state), 'story-curio-cups:' + state.attempt, state.stop), 3)[0];
}

/** Resolve exactly one logged choice. Exiting grants nothing. */
export function resolveStoryCurio(
  state: RunState,
  choice: 0 | 1 | 2 | 'leave' | 'continue' | 'takeRiskCard' | 'startCups',
  lookup: typeof storyCurioFor = storyCurioFor,
  deckCopies?: readonly CurioDeckCopy[],
  offeredCard?: CardId,
  curioEquipmentOfferIndex?: CurioEquipmentOfferIndex,
  curioRewardClass?: StarterName,
  curioImbueIndex?: number,
  curioEquipmentCopy?: string,
  confirmRetreat?: true,
  confirmSkillReshape?: number,
): RunState {
  if ((deckCopies || offeredCard !== undefined || curioEquipmentOfferIndex !== undefined || curioRewardClass !== undefined || curioImbueIndex !== undefined || curioEquipmentCopy !== undefined) && typeof choice !== 'number') return state;
  const { phase } = state;
  if (phase.kind !== 'area-camp' || !phase.storyCurio) return state;
  const { storyCurio, ...back } = phase;
  if (confirmSkillReshape !== undefined && (typeof choice !== 'number' || storyCurio.result || storyCurio.holyRelicReveal || storyCurio.equipmentReveal)) return state;
  const resolved = storyCurio.result;
  if (resolved) {
    if (resolved.offeringCards) {
      if (choice !== resolved.choice || !offeredCard || deckCopies || !resolved.offeringCards.includes(offeredCard) || state.hp <= 0) return state;
      const { offeringCards: _offers, ...receipt } = resolved;
      return { ...state, deck: [...state.deck, offeredCard], phase: { ...back, storyCurio: { ...storyCurio, result: { ...receipt, card: offeredCard } } } };
    }
    if (choice === 'takeRiskCard' && resolved.riskCardOffer && state.hp > 0 && !runOwnedCards(state).includes(resolved.riskCardOffer)) {
      const { riskCardOffer: card, ...receipt } = resolved;
      return { ...state, deck: [...state.deck, card], phase: { ...back, storyCurio: { ...storyCurio, result: { ...receipt, card } } } };
    }
    return choice === 'continue' ? (state.hp <= 0 ? finishRun(state) : { ...state, phase: back }) : state;
  }
  if (choice === 'continue' || choice === 'takeRiskCard') return state;
  if (choice === 'startCups' || storyCurio.id === THREE_CUPS_ID && typeof choice === 'number') {
    const cups = lookup(storyCurio.id);
    if (storyCurio.id !== THREE_CUPS_ID || !cups || !storyCurioChoices(cups, state.conquestVersion ?? 0).length ||
        state.hp <= 0 || deckCopies || offeredCard !== undefined || curioEquipmentOfferIndex !== undefined ||
        curioRewardClass !== undefined || curioImbueIndex !== undefined || curioEquipmentCopy !== undefined ||
        confirmRetreat || confirmSkillReshape !== undefined) return state;
    if (choice === 'startCups') {
      if (storyCurio.cupsStarted || sinCurioGold(state) < CUPS_STAKE) return state;
      return { ...state, sinCurioSpent: (state.sinCurioSpent ?? 0) + CUPS_STAKE,
        phase: { ...back, storyCurio: { ...storyCurio, cupsStarted: true } } };
    }
    const face = storyCurioCupPosition(state);
    if (face === undefined) return state;
    const gross = face === choice ? CUPS_PRIZE : 0;
    const riskNarration = gross ? 'The ball rolls out. You followed the right cup.'
      : 'The cup is empty. The ball was under the ' + CUP_NAMES[face]!.toLowerCase() + ' cup.';
    return { ...state, ...(gross && { storyCurioGold: (state.storyCurioGold ?? 0) + gross }),
      phase: { ...back, storyCurio: { ...storyCurio, result: {
        choice, hp: 0, gold: gross - CUPS_STAKE, wagerFace: face,
        goldWager: { stake: CUPS_STAKE, gross }, riskNarration,
      } } } };
  }
  if (storyCurio.holyRelicReveal) {
    if (choice === 'leave') return { ...state, phase: back };
    const { holyRelicReveal: reveal, ...scene } = storyCurio;
    if (choice !== reveal.choice || deckCopies || offeredCard || curioEquipmentOfferIndex === undefined) return state;
    if (curioEquipmentOfferIndex !== 0 && curioEquipmentOfferIndex !== 1) return state;
    const relic = HEAVEN_SERVICE_RELICS[curioEquipmentOfferIndex];
    if (!relic || HEAVEN_SERVICE_RELICS.some(id => state.storyCurioRelics?.includes(id))) return state;
    return { ...state, storyCurioRelics: [...(state.storyCurioRelics ?? []), relic],
      phase: { ...back, storyCurio: { ...scene, result: { choice, hp: reveal.hp, gold: 0, curse: reveal.curse, relic } } } };
  }
  if (storyCurio.equipmentReveal) {
    if (choice === 'leave') return { ...state, phase: back };
    const reveal = storyCurio.equipmentReveal;
    if (choice !== reveal.choice || curioEquipmentCopy || deckCopies || offeredCard || curioEquipmentOfferIndex === undefined) return state;
    const def = equipmentItem(reveal.offers[curioEquipmentOfferIndex]);
    if (!def || def.rarity !== 'Legendary' || !curioBagCanFitNewStack(state) || state.character.inventory.some(item => equipmentItem(item.id)?.id === def.id)) return state;
    const item = { id: def.id, name: def.name, slot: def.slot };
    const { equipmentReveal: _picked, ...scene } = storyCurio;
    return { ...state, character: { ...state.character, inventory: [...state.character.inventory, item] },
      phase: { ...back, storyCurio: { ...scene, result: { choice, hp: 0, gold: 0, equipment: item.id } } } };
  }
  const chain = storyCurio.chain;
  if (chain && chain.stageId !== storyCurio.id) return state;
  const chainState = chain && advanceStoryCurioChain(state.storyCurioChains, chain, choice, state.stop, regionIndexOf(state.stop), state.conquestVersion ?? 0);
  if (chain && !chainState) return state;
  if (choice === 'leave') return { ...state, ...(chainState && { storyCurioChains: chainState }), phase: back };
  const event = lookup(storyCurio.id);
  if (event?.requiresPellaReceipt && state.pellaReceipt !== 'held') return state;
  if (event?.id === 'epic-threefold-reach-weights-of-the-uncondemned' && state.area && state.area.site.name !== event.siteName) return state;
  if (event?.siteMap && state.area?.site.map !== event.siteMap && state.area?.site.name !== event.siteMap) return state;
  const option = event && storyCurioChoices(event, state.conquestVersion ?? 0)[choice];
  if (!option || option.effect.kind === 'cupPick' || option.effect.kind === 'albumTransfer' || !canChooseStoryCurio(state, option)) return state;
  if (option.effect.kind === 'corruptedKey') {
    if (storyCurio.id !== CORRUPTED_KEY_CURIO_ID || chain || state.corruptedKey ||
        (state.conquestVersion ?? 0) < FIERY_CORRUPTION_CONQUEST_VERSION ||
        countCorruptionDiscoveries(state.curioEventsSeen) < CORRUPTION_DISCOVERY_GOAL ||
        deckCopies || offeredCard !== undefined || curioEquipmentOfferIndex !== undefined ||
        curioRewardClass !== undefined || curioImbueIndex !== undefined || curioEquipmentCopy !== undefined ||
        confirmRetreat || confirmSkillReshape !== undefined) return state;
    const card = runOwnsUnique(state, state.deck, 'cinderDecree') ? undefined : 'cinderDecree' as const;
    return { ...state, corruptedKey: true, deck: card ? [...state.deck, card] : state.deck,
      phase: { ...back, storyCurio: { ...storyCurio, result: { choice, hp: 0, gold: 0, ...(card && { card }) } } } };
  }
  if (option.effect.kind === 'kemorDuel') {
    const area = state.area;
    const canDuel = (state.conquestVersion ?? 0) >= FIERY_CORRUPTION_CONQUEST_VERSION
      ? !chain && state.corruptedKey && !state.kemorDefeated && CAMPAIGN_REGION_NAMES[regionIndexOf(state.stop)] === KEMOR_QUEST_REGION
      : chain?.chainId === KEMOR_QUEST_ID && !!chainState;
    if (!area || storyCurio.id !== KEMOR_QUEST_GATE || !canDuel ||
        deckCopies || offeredCard !== undefined || curioEquipmentOfferIndex !== undefined ||
        curioRewardClass !== undefined || curioImbueIndex !== undefined || curioEquipmentCopy !== undefined ||
        confirmRetreat || confirmSkillReshape !== undefined) return state;
    const fight: AreaBattle = { finish: 'elite', rooms: 0, secrets: 0,
      waves: [{ name: 'The Gate Beneath Noon', heroIds: ['kemor'], might: 1 }] };
    return beginAreaBattle({ ...state, ...(chainState && { storyCurioChains: chainState }) },
      { ...area, battle: area.battles.length, wave: 0, wavePending: false, battles: [...area.battles, fight],
        curioAmbush: { area, duel: 'kemor', phase: { ...back, storyCurio: {
          id: storyCurio.id, result: { choice, hp: 0, gold: 0 },
        } } } });
  }
  if (option.effect.kind === 'colossusDuel') {
    const area = state.area;
    if (!area || chain || deckCopies || offeredCard !== undefined || curioEquipmentOfferIndex !== undefined ||
        curioRewardClass !== undefined || curioImbueIndex !== undefined || curioEquipmentCopy !== undefined ||
        confirmRetreat || confirmSkillReshape !== undefined) return state;
    const prize = rollColossusAmulet(state, storyCurio.id);
    if (!prize) return state;
    const fight: AreaBattle = { finish: 'elite', rooms: 0, secrets: 0,
      waves: [{ name: 'Kuromori Colossus', heroIds: ['colossus'], might: 1 }] };
    return beginAreaBattle(state, { ...area, battle: area.battles.length, wave: 0, wavePending: false,
      battles: [...area.battles, fight], curioAmbush: { area, prize,
        phase: { ...back, storyCurio: { id: storyCurio.id, result: { choice, hp: 0, gold: 0, equipment: prize.id } } } } });
  }
  if (option.effect.kind === 'skillReshape') {
    if (chain || typeof confirmSkillReshape !== 'number' || deckCopies || offeredCard !== undefined ||
        curioEquipmentOfferIndex !== undefined || curioRewardClass !== undefined || curioImbueIndex !== undefined ||
        curioEquipmentCopy !== undefined || confirmRetreat) return state;
    const reshape = storyCurioSkillReshape(state, storyCurio.id);
    if (!reshape || reshape.count !== confirmSkillReshape) return state;
    const { count: _count, ...replacement } = reshape;
    return { ...state, ...replacement, phase: { ...back,
      storyCurio: { ...storyCurio, result: { choice, hp: 0, gold: 0 } } } };
  }
  if (confirmSkillReshape !== undefined) return state;
  if (option.effect.kind === 'retreatForStash') {
    if (!confirmRetreat || chain || deckCopies || offeredCard !== undefined || curioEquipmentOfferIndex !== undefined ||
        curioRewardClass !== undefined || curioImbueIndex !== undefined || curioEquipmentCopy !== undefined) return state;
    // Voluntary retreat grants no victory or recovery payout; existing completed victories remain earned.
    return finishRun({ ...state, earnedNextStashBoon: true });
  }
  if (confirmRetreat) return state;
  const wager = option.destroyCopies;
  const limits = storyCurioDeckWagerLimits(state, option);
  const transfer = option.effect.kind === 'imbueTransfer';
  const mirror = option.effect.kind === 'keepFive' || option.effect.kind === 'mirrorRebirth';
  if (!transfer && curioImbueIndex !== undefined) return state;
  const destruction = mirror ? prepareMirrorDeck(state, storyCurio.id, option, deckCopies) :
    transfer ? prepareStoryCurioImbueTransfer(state, deckCopies, curioImbueIndex) : wager && limits && deckCopies && deckCopies.length >= limits.min && deckCopies.length <= limits.max
    ? prepareCurioDeckDestruction(state, deckCopies, deckCopies.length,
      (card, index) => curioCanDestroyCopy(state, card, index, wager.eligibility))
    : undefined;
  if (requiresMovementDamageDeck(option) && deckCopies && !destruction?.deck.some(isDamagingMovement)) return state;
  const effect = resolveStoryCurioEffect(option.effect, storyCurioEffectContext(state));
  if (option.equipmentStake ? !curioEquipmentCopy || !storyCurioEquipmentStakeChoices(state, option).some(item => item.id === curioEquipmentCopy) : curioEquipmentCopy !== undefined) return state;
  const salvage = effect.kind === 'equipmentSalvage' ? resolveCurioEquipmentSalvage(state, effect, storyCurio.id, curioEquipmentCopy) : undefined;
  if (effect.kind === 'equipmentSalvage' && !salvage) return state;
  if (effect.kind === 'classPreference'
    ? !curioRewardClass || !storyCurioRewardClasses(state).includes(curioRewardClass)
    : curioRewardClass !== undefined) return state;
  if (wager || transfer || mirror ? !destruction : deckCopies !== undefined && effect.kind !== 'drawOrder' && effect.kind !== 'copyDeckCard') return state;
  if (effect.kind === 'legendaryEquipmentOffer') {
    if (storyCurio.chain || !destruction || offeredCard !== undefined || curioEquipmentOfferIndex !== undefined) return state;
    const offers = storyCurioLegendaryEquipmentOffers(state, storyCurio.id);
    if (offers.length !== 2) return state;
    return { ...state, ...destruction, phase: { ...back, storyCurio: { ...storyCurio, equipmentReveal: { choice, offers } } } };
  }
  if (effect.kind === 'revealedCard'
    ? offeredCard === undefined || !storyCurioRevealedOffers(state, storyCurio.id, choice, option, deckCopies).includes(offeredCard)
    : offeredCard !== undefined) return state;
  const copy = effect.kind === 'copyDeckCard' && deckCopies?.length === 1 ? deckCopies[0] : undefined;
  if (effect.kind === 'copyDeckCard' && (!copy || !storyCurioCopyTargets(state)
    .some(candidate => candidate.index === copy.index && candidate.card === copy.card))) return state;
  let ordered: readonly CurioDeckCopy[] | undefined;
  if (effect.kind === 'drawOrder') {
    if (!deckCopies?.length || deckCopies.length > effect.max || new Set(deckCopies.map(copy => copy.index)).size !== deckCopies.length) return state;
    const allowed = storyCurioDrawOrderTargets(state, storyCurio.id, effect);
    if (!deckCopies.every(copy => allowed.some(candidate => candidate.index === copy.index && candidate.card === copy.card))) return state;
    ordered = deckCopies.map(({ index, card }) => ({ index, card }));
  }
  const curioEquipment = salvage?.item ?? (effect.kind === 'pellaRingOffer' && curioEquipmentOfferIndex !== undefined
    ? selectedCurioPellaRing(state, storyCurio.id, curioEquipmentOfferIndex)
    : effect.kind === 'rareRingOffer' && curioEquipmentOfferIndex !== undefined
    ? selectedCurioRareRing(state, storyCurio.id, curioEquipmentOfferIndex)
    : effect.kind === 'fixedEquipment' ? fixedCurioEquipment(state, effect.id)
    : effect.kind === 'randomLegendaryEquipment' ? randomStoryCurioLegendaryEquipment(state, storyCurio.id)
    // Gluttony pays by the rarity of the exact copy he ate (already validated by the deck destruction above).
    : effect.kind === 'gluttonyFeast' && deckCopies?.length === 1 ? gluttonyFeastJewelry(state, storyCurio.id, deckCopies[0]!.card) : undefined);
  if ((effect.kind === 'rareRingOffer' || effect.kind === 'pellaRingOffer' || effect.kind === 'fixedEquipment' || effect.kind === 'randomLegendaryEquipment' || effect.kind === 'gluttonyFeast') && !curioEquipment) return state;
  const greedPayout = effect.kind === 'greedBuyout' && deckCopies?.length === 1 ? greedBuyoutGold(deckCopies[0]!.card) : 0;
  if (effect.kind === 'greedBuyout' && !greedPayout) return state;
  if (effect.kind !== 'rareRingOffer' && effect.kind !== 'pellaRingOffer' && curioEquipmentOfferIndex !== undefined) return state;
  const worldItem = effect.kind === 'worldItem' ? { item: effect.item, quantity: effect.quantity } : undefined;
  const modified = effect.kind === 'timedModifier'
    ? grantRunStoryCurioModifier(state, storyCurio.id, effect.stat, effect.percent, effect.duration) : state;
  const timedModifier = effect.kind === 'timedModifier' && modified !== state ? effect : undefined;
  if (option.effect.kind === 'curioArtifact' && effect.kind === 'timedModifier' && !timedModifier) return state;
  const openingRush = effect.kind === 'openingRush' ? { amount: effect.amount, turns: effect.turns } : undefined;
  const openingRushLedger = openingRush ? grantStoryCurioOpeningRush(state.storyCurioModifiers, storyCurio.id, openingRush.amount, openingRush.turns) : undefined;
  if (openingRush && (!openingRushLedger || openingRushLedger === state.storyCurioModifiers || !openingRushLedger.grantedSources.includes(storyCurio.id))) return state;
  const openingGuardLedger = effect.kind === 'openingGuard' ? grantStoryCurioOpeningGuard(state.storyCurioModifiers, storyCurio.id, effect.amount, effect.fights, effect.revive) : undefined;
  if (effect.kind === 'openingGuard' && (!openingGuardLedger || openingGuardLedger === state.storyCurioModifiers || !openingGuardLedger.grantedSources.includes(storyCurio.id))) return state;
  const openingGuard = effect.kind === 'openingGuard' ? { amount: effect.amount, fights: effect.fights, ...(effect.revive && { revive: effect.revive }) } : undefined;
  const risk = effect.kind === 'curioRisk' ? pickCurioRiskOutcome(effect, nextInt(
    stopSeed(rewardSeedKey(state), 'story-curio-risk-v52:' + state.attempt + ':' + storyCurio.id + ':' + (effect.visual === 'coin' ? 0 : choice), state.stop), curioRiskWeightTotal(effect),
  )[0]) : undefined;
  const rolled = risk?.result;
  const riskCard = rolled?.kind === 'card' || rolled?.kind === 'cardOffer' ? pickStoryCurioCardRewards(
    stopSeed(rewardSeedKey(state), 'story-curio-risk-card-v52:' + state.attempt + ':' + storyCurio.id + ':' + choice, state.stop),
    storyCurioFilteredCardFilter(rolled.group, regionIndexOf(state.stop), curioRewardExclusions(state)), 1,
  )[0][0] : undefined;
  const emptyRiskNarration = !riskCard && !option.cost && (rolled?.kind === 'card' || rolled?.kind === 'cardOffer') ? rolled.withoutEligible : undefined;
  if ((rolled?.kind === 'card' || rolled?.kind === 'cardOffer') && !riskCard && !emptyRiskNarration) return state;
  const riskCardOffer = rolled?.kind === 'cardOffer' ? riskCard : undefined;
  const offeringCards = effect.kind === 'offeringCard' && destruction ? effect.cards : undefined;
  if (effect.kind === 'offeringCard' && (!offeringCards || !offeringCards.every(isCardInPlay))) return state;
  const tieredCard = effect.kind === 'tieredCard' ? chooseTieredCurioCard(state, storyCurio.id, choice, effect) : undefined;
  if (effect.kind === 'tieredCard' && !tieredCard) return state;
  const rewardCard = copy?.card ?? tieredCard ?? (rolled?.kind === 'card' ? riskCard : undefined) ?? (effect.kind === 'revealedCard' ? offeredCard : effect.kind === 'card' ? effect.card : effect.kind === 'utilityCard'
    ? pickStoryCurioCardRewards(
      stopSeed(rewardSeedKey(state), 'story-curio-utility-v52:' + state.attempt + ':' + storyCurio.id + ':' + choice, state.stop),
      storyCurioUtilityFilter(state, effect.rarity),
      1,
    )[0][0]
    : effect.kind === 'filteredCard' ? pickStoryCurioCardRewards(
      stopSeed(rewardSeedKey(state), 'story-curio-filtered:' + state.attempt + ':' + storyCurio.id + ':' + choice, state.stop),
      storyCurioFilteredCardFilter(effect.group, regionIndexOf(state.stop), curioRewardExclusions(state)),
      1,
    )[0][0] : undefined);
  if ((effect.kind === 'utilityCard' || effect.kind === 'filteredCard') && !rewardCard) return state;
  const maxHpCost = option.cost?.kind === 'maxHp' ? storyCurioHpCost(state.maxHp, option.cost.amount) : 0;
  const hpCost = option.cost?.kind === 'hp' ? storyCurioHpCost(state.maxHp, option.cost.amount) : 0;
  const goldCost = option.cost?.kind === 'gold' ? option.cost.amount : 0;
  const healingPercent = effect.kind === 'heal' ? effect.amount : rolled?.kind === 'heal' ? rolled.amount : 0;
  const heal = healingPercent ? healInStoryRun(state, Math.ceil(state.maxHp * healingPercent / 100), state.character) : 0;
  const goldWager = effect.kind === 'goldWager' ? { stake: goldCost, gross: nextInt(
    stopSeed(rewardSeedKey(state), 'story-curio-gold-wager-v52:' + state.attempt + ':' + storyCurio.id + ':' + choice, state.stop), 100,
  )[0] < effect.chance ? effect.gross : 0 } : undefined;
  // Envy's family follows the rarity of the card she took; a family with nothing left gives way to the next.
  const envyFamily = effect.kind === 'envyCurse' && deckCopies?.length === 1
    ? envyCurseFamilies(deckCopies[0]!.card).find(family => storyCurioCursePool(state, family).length) : undefined;
  if (effect.kind === 'envyCurse' && !envyFamily) return state;
  const curseFamily = envyFamily ?? (rolled?.kind === 'curse' ? rolled.family : (option.randomWorldCurse ? 'any' : option.curseFamily) ?? (effect.kind === 'goldWager' && goldWager?.gross === 0 ? effect.missCurse : undefined));
  const cursePool = curseFamily ? storyCurioCursePool(state, curseFamily, effect.kind === 'lethalRevive') : [];
  const curse = cursePool.length ? pickOne(stopSeed(rewardSeedKey(state), 'story-curio-pact:' + storyCurio.id + ':' + state.attempt, state.stop), cursePool)[0].id : undefined;
  const scornRanks = effect.kind === 'scornRanks' && hpCost < state.hp ? effectiveRunScornRank(state.character.traits.scorn, effect.amount) - state.character.traits.scorn : 0;
  const maxHpGrowth = effect.kind === 'maxHpGrowth' ? effect.percent : undefined;
  if (maxHpGrowth && state.storyCurioMaxHp) return state;
  const runMaxHpPercent = state.storyCurioMaxHp?.percent;
  const oldBase = state.baseMaxHp ?? PLAYER_MAX_HP;
  const baseMaxHp = Math.max(1, Math.round(oldBase * (100 + (worldCurseRules(curse)?.maxHpPercent ?? 0)) / 100));
  const maxHp = maxHpCost && baseMaxHp === oldBase && !maxHpGrowth ? state.maxHp :
    maxHpAfterCurioCosts(state, scaleRunMaxHp(Math.max(1, unscaleRunMaxHp(maxHpBeforeCurioCosts(state), runMaxHpPercent) + baseMaxHp - oldBase), maxHpGrowth ?? runMaxHpPercent));
  const rawRiskHpCost = rolled?.kind === 'loseHp' ? storyCurioHpCost(state.maxHp, rolled.maxHpPercent) : 0;
  const riskHpCost = rolled?.kind === 'loseHp' && rolled.nonlethal ? Math.min(Math.max(0, state.hp - hpCost - 1), rawRiskHpCost) : rawRiskHpCost;
  const spendsEquipment = curioEquipmentCopy && !(effect.kind === 'equipmentSalvage' && effect.wager && salvage?.item);
  const settledStake = spendsEquipment && curioEquipmentCopy
    ? state.character.equipment.amulet === curioEquipmentCopy || state.character.equipment.rings.includes(curioEquipmentCopy)
      ? runReducer(state, { type: 'discardItem', itemId: curioEquipmentCopy })
      : { ...state, character: discardItem(state.character, curioEquipmentCopy) }
    : state;
  if (spendsEquipment && settledStake.character.inventory.some(item => item.id === curioEquipmentCopy)) return state;
  const beforeCost = settledStake === state ? maxHp : Math.max(1, settledStake.maxHp + maxHp - state.maxHp);
  if (maxHpCost >= beforeCost) return state;
  const finalMaxHp = beforeCost - maxHpCost;
  const hp = effect.kind === 'healFull' ? finalMaxHp : Math.max(0, Math.min(finalMaxHp, settledStake.hp - hpCost - riskHpCost + heal));
  if (effect.kind === 'holyRelicChoice') {
    if (!curse) return state;
    return { ...state, hp, baseMaxHp, maxHp, storyCurioCurses: [...(state.storyCurioCurses ?? []), curse],
      phase: { ...back, storyCurio: { ...storyCurio, holyRelicReveal: { choice, hp: hp - state.hp, curse } } } };
  }
  const rolledGold = rolled?.kind === 'gold' ? rolled.amount : 0;
  const gold = effect.kind === 'gold' ? effect.amount : effect.kind === 'greedBuyout' ? greedPayout : goldWager?.gross ?? rolledGold;
  const stake = goldWager ?? (risk && goldCost > 0 ? { stake: goldCost, gross: rolledGold } : undefined);
  // An artifact is only kept when its grant actually landed (a capped Scorn rank grants nothing).
  const artifact = option.effect.kind === 'curioArtifact' && (timedModifier || maxHpGrowth || scornRanks > 0) ? option.effect.artifact : undefined;
  return { ...settledStake, ...(artifact && { storyCurioArtifacts: [...(state.storyCurioArtifacts ?? []), artifact] }), ...destruction, hp, ...(effect.kind === 'scornRanks' && scornRanks > 0 && { storyCurioScornRanks: effect.amount }), ...(maxHpCost && { maxHp: finalMaxHp, storyCurioMaxHpLost: (state.storyCurioMaxHpLost ?? 0) + maxHpCost, baseMaxHp: settledStake.baseMaxHp ?? inferRunBaseHp(settledStake, maxHpBeforeCurioCosts(settledStake)) }), ...(maxHpGrowth && { maxHp: maxHpCost ? finalMaxHp : maxHp, storyCurioMaxHp: { sourceId: storyCurio.id, percent: maxHpGrowth } }),
    ...(option.ivenBottle && { ivenBottle: option.ivenBottle === 'grant' ? 'held' as const : 'spent' as const }),
    ...(option.pellaReceipt === 'consume' && { pellaReceipt: 'spent' as const }),
    ...(option.pellaReceipt === 'grant' && !state.pellaReceipt && { pellaReceipt: 'held' as const }),
    ...(chainState && { storyCurioChains: chainState }), ...(curse && { storyCurioCurses: [...(state.storyCurioCurses ?? []), curse], baseMaxHp, maxHp: maxHpCost ? finalMaxHp : maxHp }), ...(goldCost && { sinCurioSpent: (state.sinCurioSpent ?? 0) + goldCost }),
    ...(gold && { storyCurioGold: (state.storyCurioGold ?? 0) + gold }),
    ...(ordered && { curioDrawOrder: ordered }),
    ...(curioRewardClass && { rewardStarter: curioRewardClass }),
    ...(curioEquipment && { character: { ...settledStake.character, inventory: [...settledStake.character.inventory, curioEquipment] } }),
    ...(rewardCard && { deck: [...(destruction?.deck ?? state.deck), rewardCard] }),
    ...(effect.kind === 'runRelic' && { storyCurioRelics: [...(state.storyCurioRelics ?? []), effect.relic],
      ...(effect.relic === 'falseNorth' && { falseNorthWins: 0 }) }),
    ...(worldItem && { storyCurioWorldItems: [...(state.storyCurioWorldItems ?? []), { eventId: storyCurio.id, ...worldItem }] }),
    ...(timedModifier && modified.storyCurioModifiers && { storyCurioModifiers: modified.storyCurioModifiers }),
    ...(effect.kind === 'lethalRevive' && { storyCurioRevive: true as const }),
    ...(openingRushLedger && { storyCurioModifiers: openingRushLedger }),
    ...(openingGuardLedger && { storyCurioModifiers: openingGuardLedger }),
    ...(effect.kind === 'bless' && { shrineBlessedFights: Math.max(state.shrineBlessedFights ?? 0, SHRINE_BLESSED_FIGHTS) }),
    phase: { ...back, storyCurio: { ...storyCurio, result: { choice, hp: hp - state.hp, gold: gold - goldCost, ...(curse && { curse }),
       ...(effect.kind === 'lethalRevive' && { lethalRevive: true }), ...(ordered && { orderedCopies: ordered.length }), ...(scornRanks > 0 && { scornRanks }), ...(maxHpGrowth && { maxHpGrowth }), ...(maxHpCost && { maxHpLost: maxHpCost }), ...(artifact && { artifact }), ...(curioEquipment && { equipment: curioEquipment.id }), ...(worldItem && { worldItem }), ...(effect.kind === 'runRelic' && { relic: effect.relic }), ...(stake && { goldWager: stake }), ...(risk && { riskNarration: emptyRiskNarration ?? risk.narration,
      ...(effect.kind === 'curioRisk' && effect.visual && { wagerFace: effect.outcomes.indexOf(risk) }) }), ...(salvage?.miss && { riskNarration: salvage.miss }), ...(riskCardOffer && { riskCardOffer }), ...(offeringCards && { offeringCards }), ...(openingGuard && { openingGuard }), ...(openingRush && { openingRush }), ...(timedModifier && { timedModifier }), ...(effect.kind === 'bless' && { blessed: true }), ...(rewardCard && { card: rewardCard }) } } } };
}

function resolveShinigami(state: RunState, choice: 'handApple' | 'steal' | 'leave' | 'continue'): RunState {
  const { phase } = state;
  if (phase.kind !== 'area-camp' || !phase.shinigamiScene) return state;
  const { shinigamiScene, ...back } = phase;
  if (shinigamiScene === 'stolen' || shinigamiScene === 'traded') return choice === 'continue' ? { ...state, phase: back } : state;
  if (choice === 'leave') return { ...state, phase: back };
  if (choice === 'handApple') return state.shinigamiTradedApple ? state : {
    ...state, shinigamiTradedApple: true, phase: { ...back, shinigamiScene: 'traded' },
  };
  if (choice !== 'steal' || state.blackNoteCurse || runOwnedCards(state).includes('blackNote')) return state;
  const seed = stopSeed(rewardSeedKey(state), 'shinigami-curse:' + state.attempt, state.stop);
  const [curse] = pickOne(seed, WORLD_CURSES.filter(entry =>
    entry.family === 'Death' && entry.id !== state.pandoraEffect && entry.id !== state.matchGirlCurse && !state.storyCurioCurses?.includes(entry.id)));
  const oldBase = state.baseMaxHp ?? PLAYER_MAX_HP;
  const baseMaxHp = Math.max(1, Math.round(oldBase * (100 + (worldCurseRules(curse.id)?.maxHpPercent ?? 0)) / 100));
  const runMaxHpPercent = state.storyCurioMaxHp?.percent;
  const maxHp = maxHpAfterCurioCosts(state, scaleRunMaxHp(Math.max(1, unscaleRunMaxHp(maxHpBeforeCurioCosts(state), runMaxHpPercent) + baseMaxHp - oldBase), runMaxHpPercent));
  return { ...state, blackNoteCurse: curse.id, baseMaxHp, maxHp, hp: Math.min(state.hp, maxHp),
    deck: [...state.deck, 'blackNote'], phase: { ...back, shinigamiScene: 'stolen' } };
}

function resolveMatchGirl(state: RunState, choice: MatchGirlChoice): RunState {
  const { phase, matchGirl: trail } = state;
  if (phase.kind !== 'area-camp' || !phase.matchGirlScene) return state;
  const { matchGirlScene: _scene, ...back } = phase;
  if (phase.matchGirlScene.result) return choice === 'dismiss' ? { ...state, phase: back } : state;
  if (trail?.status !== 'following') return state;
  if (trail.visit < trail.length) {
    if (choice === 'stop') return { ...state, matchGirl: { ...trail, status: 'stopped' }, phase: back };
    return choice === 'follow' ? { ...state, phase: back } : state;
  }
  if (!trail.ending) {
    if (choice !== 'hold' && choice !== 'steal') return state;
    return { ...state, matchGirl: { ...trail, ending: choice === 'hold' ? 'awake' : 'asleep' } };
  }
  const complete = { ...trail, status: 'completed' as const };
  if (choice === 'take' && !hasMatchbox(state)) {
    const usesSpent = { ...state.usesSpent };
    if (trail.ending === 'asleep') usesSpent.finalMatch = 2;
    else delete usesSpent.finalMatch;
    return { ...state, matchGirl: complete, usesSpent, deck: [...state.deck, 'finalMatch'],
      phase: { ...back, matchGirlScene: { card: 'finalMatch', result: trail.ending === 'awake' ? 'Found: Matchbox (3/3 uses)' : 'Found: Matchbox (1/3 use)' } } };
  }
  if (choice !== 'seal' || state.matchGirlCurse) return state;
  const seed = stopSeed(rewardSeedKey(state), 'match-girl-seal:' + state.attempt, 1);
  const [curse] = pickOne(seed, WORLD_CURSES.filter(entry => entry.id !== state.pandoraEffect && entry.id !== state.blackNoteCurse && !state.storyCurioCurses?.includes(entry.id)));
  const oldBase = state.baseMaxHp ?? PLAYER_MAX_HP;
  const baseMaxHp = Math.max(1, Math.round(oldBase * (100 + (worldCurseRules(curse.id)?.maxHpPercent ?? 0)) / 100));
  const difference = baseMaxHp - oldBase;
  const runMaxHpPercent = state.storyCurioMaxHp?.percent;
  const maxHp = maxHpAfterCurioCosts(state, scaleRunMaxHp(Math.max(1, unscaleRunMaxHp(maxHpBeforeCurioCosts(state), runMaxHpPercent) + difference), runMaxHpPercent));
  return { ...state, matchGirl: complete, matchGirlCurse: curse.id,
    ...(difference !== 0 && { baseMaxHp, maxHp, hp: Math.max(1, Math.min(state.hp, maxHp)) }),
    phase: { ...back, matchGirlScene: { result: 'Bound: ' + curse.name } } };
}

/** Local conquest shop gold is earned by this run; it never debits the account wallet. */
export function sinCurioGold(state: RunState): number {
  const seed = localRunGoldSeed(state);
  return Math.max(0, (state.hellGiftGold ?? 0) + (state.townWellGold ?? 0) + (state.storyCurioGold ?? 0) + state.goldVictories.reduce((sum, { stop, encounter, battle, waves, pushes, bossGoldPenalty, artifactGoldPercent, worldCurseGoldPercent }) =>
    sum + goldRewardFor(seed, stop, encounter, state.pandoraEffect, battle, waves, pushes, bossGoldPenalty, artifactGoldPercent, worldCurseGoldPercent), 0) - (state.sinCurioSpent ?? 0));
}

/** The well belongs to the town, not to its battle or random Curio pool. */
export const townWellId = (state: RunState) => state.area && state.phase.kind === 'area-camp' &&
  areaTerrain(state.area.site) === 'village' ? state.stop + ':' + state.area.site.name : undefined;

const WELL_RARITIES = ['uncommon', 'rare', 'epic', 'legendary'] as const;
const WELL_GEAR_TIERS = ['Uncommon', 'Rare', 'Epic', 'Legendary'] as const;
const WELL_GOLD = [0, 5, 20, 50, 110] as const;

/** A server-replayable throw spends only this run's Gold, once per town. */
export function makeTownWish(state: RunState, amount: WellOffering): RunState {
  const id = townWellId(state);
  if (!id || state.townWellVisits?.[id] || !isWellOffering(amount) || sinCurioGold(state) < amount) return state;
  const seed = stopSeed(rewardSeedKey(state), 'town-well:' + state.attempt + ':' + id, state.stop);
  const [qualityRoll, next] = nextInt(seed, 10000);
  const [outcomeRoll, lootSeed] = nextInt(next, 10000);
  const { quality, variant } = rollWishingWell(amount, qualityRoll / 10000, outcomeRoll / 10000);
  const resolved = { ...state, townWellVisits: { ...state.townWellVisits, [id]: { quality } },
    sinCurioSpent: (state.sinCurioSpent ?? 0) + amount };
  if (!quality) return resolved;
  const tier = quality - 1;
  if (variant === 0) {
    const rarity = WELL_RARITIES[tier]!;
    const excluded = legacyUtilityExclusions(state);
    const options = cardsOfRarity(rarity).filter(card => !excluded.includes(card) && getCard(card).type !== 'imbue' && !isUniqueInDeck(runOwnedCards(state), card));
    if (options.length > 0) return { ...resolved, deck: [...state.deck, pickOne(lootSeed, options)[0]] };
  }
  if (variant === 1) {
    const gear = implementedEquipment.filter(item => item.rarity === WELL_GEAR_TIERS[tier] &&
      !state.character.inventory.some(owned => owned.id === item.id));
    if (gear.length > 0) {
      const { id, name, slot } = pickOne(lootSeed, gear)[0];
      return { ...resolved, character: { ...state.character, inventory: [...state.character.inventory, { id, name, slot }] } };
    }
  }
  if (variant === 2) return { ...resolved, worldShopPurchases: [...(state.worldShopPurchases ?? []), RESPEC_ITEM] };
  if (variant === 4) return { ...resolved, hp: Math.min(state.maxHp, state.hp + healInStoryRun(state, 4 + quality * 3, state.character)) };
  return { ...resolved, townWellGold: (state.townWellGold ?? 0) + (WELL_GOLD[quality] ?? 0) };
}

export function canBuySinCurio(state: RunState, offer: SinCurioOffer): boolean {
  const smith = state.phase.kind === 'sin-curio' ? state.phase.blacksmith : undefined;
  if (smith && (state.conquestVersion ?? 0) >= BLACKSMITH_EVENT_CONQUEST_VERSION &&
    (smith.path !== 'cards' || smith.fulfilled || (offer.kind === 'card' && offer.mystery))) return false;
  if (state.phase.kind === 'sin-curio' && state.phase.blacksmith?.revealed) return false;
  if (offer.kind === 'world') return sinCurioGold(state) >= offer.price && (offer.id !== HEX_BOX || !state.foundHexBox);
  return sinCurioGold(state) >= offer.price && (offer.kind === 'card'
    ? offer.mystery ? imbueBoxTargets(state, offer.id).length > 0 : !isUniqueInDeck(runOwnedCards(state), offer.id)
    : !state.character.inventory.some(item => item.id === offer.id));
}

/** Imbue fit rules for this run's issued version (older runs keep Magic-only Channel waxes). */
const imbueFitOf = (state: Pick<RunState, 'conquestVersion'>): ImbueFitRules =>
  ({ anyCardChannel: (state.conquestVersion ?? 0) >= ANY_CARD_CHANNEL_CONQUEST_VERSION });

/** Uses the same restrictions as hand Imbues, against exact copies in the run deck. */
export function imbueBoxTargets(state: Pick<RunState, 'deck' | 'deckImbues' | 'conquestVersion'>, imbueCard: CardId): number[] {
  const bundle = imbueEffectsOf(imbueCard).map(({ gift }) => ({ gift }));
  if (!bundle.length) return [];
  return state.deck.flatMap((target, index) => {
    const installed = state.deckImbues?.[index] ?? [];
    return bundle.every(({ gift }, offset) => canImbueOnto(gift, target, [...installed, ...bundle.slice(0, offset)], imbueFitOf(state))) ? [index] : [];
  });
}

/** A target is offered only when an available Imbue fits that exact copy. */
function forgeOptions(state: RunState, index: number): CardId[] {
  const card = state.deck[index];
  if (!card) return [];
  const applied = state.deckImbues?.[index] ?? [];
  return BLACKSMITH_IMBUES.filter(id => {
    const bundle = imbueEffectsOf(id).map(({ gift }) => ({ gift }));
    return bundle.length > 0 && bundle.every(({ gift }, i) => canImbueOnto(gift, card, [...applied, ...bundle.slice(0, i)], imbueFitOf(state)));
  });
}

export function blacksmithForgeTargets(state: RunState) {
  return state.deck.flatMap((_, index) => forgeOptions(state, index).length ? [index] : []);
}

/** Lock this visit to one of the two screens; leaving is always allowed. */
function chooseBlacksmithPath(state: RunState, path: BlacksmithPath, currentPrice?: true): RunState {
  const { phase } = state;
  if ((state.conquestVersion ?? 0) < BLACKSMITH_EVENT_CONQUEST_VERSION || phase.kind !== 'sin-curio' ||
      !phase.blacksmith || phase.blacksmith.path) return state;
  const forgePrice = currentPrice ? CHAOS_SMITH_PRICE : BLACKSMITH_BOX_PRICE;
  if (path === 'forge' && (sinCurioGold(state) < forgePrice || !blacksmithForgeTargets(state).length)) return state;
  return { ...state, phase: { ...phase, blacksmith: { ...phase.blacksmith, path, ...(path === 'forge' && currentPrice && { forgePrice: CHAOS_SMITH_PRICE }) } } };
}

/** Leave a screen with nothing bought or forged: back to the Blacksmith's menu (Sam, 2026-12-08), not the map. */
function backToBlacksmithMenu(state: RunState): RunState {
  const { phase } = state;
  if (phase.kind !== 'sin-curio' || !phase.blacksmith?.path || phase.blacksmith.fulfilled) return state;
  const { path: _path, forgePrice: _price, ...menu } = phase.blacksmith;
  return { ...state, phase: { ...phase, blacksmith: menu } };
}

/** Spend only on a valid drop and roll against that copy's compatible Imbues. */
function forgeBlacksmithCard(state: RunState, index: number): RunState {
  const { phase } = state;
  if ((state.conquestVersion ?? 0) < BLACKSMITH_EVENT_CONQUEST_VERSION || phase.kind !== 'sin-curio' ||
      phase.blacksmith?.path !== 'forge' || phase.blacksmith.fulfilled || !isIndex(index) ||
      sinCurioGold(state) < (phase.blacksmith.forgePrice ?? BLACKSMITH_BOX_PRICE)) return state;
  const target = state.deck[index];
  const pool = forgeOptions(state, index);
  if (!target || !pool.length) return state;
  const seed = stopSeed(rewardSeedKey(state), 'forge:' + state.attempt + ':' + state.area?.site.name + ':' + phase.visited?.at(-1), state.stop);
  const forged = pickOne(seed, pool)[0];
  const imbues = imbueEffectsOf(forged).map(({ gift }) => ({ gift }));
  return { ...state, sinCurioSpent: (state.sinCurioSpent ?? 0) + (phase.blacksmith.forgePrice ?? BLACKSMITH_BOX_PRICE),
    deckImbues: { ...state.deckImbues, [index]: [...(state.deckImbues?.[index] ?? []), ...imbues] },
    phase: { ...phase, blacksmith: { ...phase.blacksmith, fulfilled: true, applied: target, appliedIndex: index, forged } } };
}

/** Resolve a purchased box once, without adding the imbue card to the deck. */
function applyImbueBox(state: RunState, index: number): RunState {
  const { phase } = state;
  if (phase.kind !== 'sin-curio' || !phase.blacksmith?.revealed || !isIndex(index) ||
      !imbueBoxTargets(state, phase.blacksmith.revealed).includes(index)) return state;
  const { revealed, ...blacksmith } = phase.blacksmith;
  const gifts = imbueEffectsOf(revealed).map(({ gift }) => ({ gift }));
  return { ...state, deckImbues: { ...state.deckImbues, [index]: [...(state.deckImbues?.[index] ?? []), ...gifts] },
    phase: { ...phase, blacksmith: { ...blacksmith, applied: state.deck[index]! } } };
}

function buySinCurio(state: RunState, index: number): RunState {
  const { phase } = state;
  if (phase.kind !== 'sin-curio' || !isIndex(index)) return state;
  const offer = phase.offers[index];
  if (!offer || !canBuySinCurio(state, offer)) return state;
  const item = offer.kind === 'item' ? equipmentItem(offer.id) : undefined;
  if (offer.kind === 'item' && !item?.implemented) return state;
  return {
    ...state,
    sinCurioSpent: (state.sinCurioSpent ?? 0) + offer.price,
    ...(offer.kind === 'world' && (offer.id === HEX_BOX ? { foundHexBox: true as const }
      : { worldShopPurchases: [...(state.worldShopPurchases ?? []), offer.id] })),
    ...(offer.kind === 'card' && !offer.mystery && { deck: [...state.deck, offer.id] }),
    ...(item && { character: { ...state.character, inventory: [...state.character.inventory,
      { id: item.id, name: item.name, slot: item.slot }] } }),
    phase: { ...phase, ...(offer.kind === 'world' && { worldPurchase: offer.id }), offers: phase.offers.map((value, i) => i === index ? null : value),
      ...(phase.blacksmith?.path === 'cards' && { blacksmith: { ...phase.blacksmith, fulfilled: true } }),
      ...(phase.blacksmith && offer.kind === 'card' && offer.mystery &&
        { blacksmith: { ...phase.blacksmith, revealed: offer.id } }) },
  };
}

// --- SIN SHOP SERVICES ---
/** Whether this visit's Sin still offers the service, with uses left and the Gold for it. */
export function canUseSinService(state: RunState, service: SinServiceId): boolean {
  const { phase } = state;
  if (phase.kind !== 'sin-curio' || phase.blacksmith) return false;
  const offered = sinServicesFor(phase.sin, state.conquestVersion ?? 0).find(entry => entry.id === service);
  if (!offered) return false;
  const uses = (phase.servicesUsed ?? []).filter(id => id === service).length;
  return uses < offered.usesPerVisit && sinCurioGold(state) >= offered.price;
}

/** Deck copies a card service can work on right now. */
export function sinServiceCardTargets(state: RunState, service: SinServiceId): number[] {
  if (!canUseSinService(state, service)) return [];
  return state.deck.flatMap((card, index) => {
    if (service === 'devour' || service === 'feast' || service === 'banquet') {
      const bites = gluttonyBites(service, state.conquestVersion ?? 0);
      if (bites === 'every') {
        const copies = feastCopies(state, card).length;
        return copies && state.deck.length > copies ? [index] : [];
      }
      return curioCanDestroyCopy(state, card, index, 'eligible') && state.deck.length > bites! ? [index] : [];
    }
    if (service === 'tradeSame' || service === 'tradeUp') return greedTradePool(state, card, service).length && curioCanDestroyCopy(state, card, index, 'eligible') && state.deck.length > 1 ? [index] : [];
    if (service === 'imbue') return forgeOptions(state, index).length ? [index] : [];
    if (service === 'unimbue') return state.deckImbues?.[index]?.length ? [index] : [];
    return [];
  });
}

/** Class cards Greed could deal back for a traded card: the right rarity, in play, not a Unique already owned. */
function greedTradePool(state: RunState, given: CardId, service: 'tradeSame' | 'tradeUp'): CardId[] {
  const rarity = greedTradeRarity(getCard(given).rarity, service);
  if (!rarity) return [];
  const owned = runOwnedCards(state);
  return ALL_CARD_IDS.filter(id => {
    const card = getCard(id);
    return (hasRunGuardExpansion(state) || !isGuardExpansionCard(id)) && id !== given && card.rarity === rarity && isCardInPlay(id) && !card.trainingOnly && !card.questOnly &&
      (!state.rewardStarter || matchesStoryRewardClass(id, state.rewardStarter)) && !isUniqueInDeck(owned, id);
  });
}

/** Gluttony eats exactly `bites` distinct copies the player chose, all of them edible. */
function eatCourse(state: RunState, service: SinServiceId, bites: number, indices?: readonly number[]): RunState | undefined {
  const targets = sinServiceCardTargets(state, service);
  const chosen = [...new Set(indices ?? [])];
  if (chosen.length !== bites || indices?.length !== bites || !chosen.every(index => targets.includes(index))) return undefined;
  const destruction = prepareCurioDeckDestruction(state, chosen.map(index => ({ index, card: state.deck[index]! })), bites);
  return destruction && { ...state, ...destruction };
}

/** Every copy of a card Gluttony can eat in one Full Feast. */
function feastCopies(state: RunState, card: CardId): CurioDeckCopy[] {
  return state.deck.flatMap((owned, index) => owned === card && curioCanDestroyCopy(state, owned, index, 'eligible') ? [{ index, card }] : []);
}

/** Equipment Pride will buy: anything found this run, equipped or in the bag. */
export function sinServiceGearTargets(state: RunState): string[] {
  if (!canUseSinService(state, 'sellGear')) return [];
  return state.character.inventory.filter(item => !state.startingGearIds?.includes(item.id) && equipmentItem(item.id)).map(item => item.id);
}

/** One paid Sin service. Every check runs before anything changes, so a bad request is a no-op. */
function applySinService(state: RunState, service: SinServiceId, index?: number, itemId?: string, indices?: readonly number[]): RunState {
  const { phase } = state;
  if (phase.kind !== 'sin-curio' || !canUseSinService(state, service)) return state;
  const changed = sinServiceChange(state, service, index, itemId, indices);
  if (!changed) return state;
  const price = sinServiceFor(service, state.conquestVersion ?? 0).price;
  const visit = changed.phase.kind === 'sin-curio' ? changed.phase : phase;
  return { ...changed, ...(price && { sinCurioSpent: (changed.sinCurioSpent ?? 0) + price }),
    phase: { ...visit, servicesUsed: [...(phase.servicesUsed ?? []), service] } };
}

/** The service's own effect, or undefined when it has nothing to act on. */
function sinServiceChange(state: RunState, service: SinServiceId, index?: number, itemId?: string, indices?: readonly number[]): RunState | undefined {
  const bites = gluttonyBites(service, state.conquestVersion ?? 0);
  // Multi-card plates name every copy in `indices`; the rest name one copy in `index`.
  if (typeof bites === 'number' && bites > 1) return eatCourse(state, service, bites, indices);
  const targetsCard = SIN_SERVICES[service].target === 'card';
  if (targetsCard && (index === undefined || !sinServiceCardTargets(state, service).includes(index))) return undefined;
  const seed = stopSeed(rewardSeedKey(state), 'sin-service:' + service + ':' + state.attempt + ':' + (state.phase.kind === 'sin-curio' ? state.phase.explored : 0), state.stop);
  switch (service) {
    case 'devour': {
      const destruction = prepareCurioDeckDestruction(state, [{ index: index!, card: state.deck[index!]! }], 1);
      return destruction && { ...state, ...destruction };
    }
    case 'feast': {
      const copies = feastCopies(state, state.deck[index!]!);
      const destruction = prepareCurioDeckDestruction(state, copies, copies.length);
      return destruction && { ...state, ...destruction };
    }
    case 'tradeSame':
    case 'tradeUp': {
      const given = state.deck[index!]!;
      const dealt = pickOne(seed, greedTradePool(state, given, service))[0];
      const destruction = prepareCurioDeckDestruction(state, [{ index: index!, card: given }], 1);
      if (!destruction || state.phase.kind !== 'sin-curio') return undefined;
      const traded = { ...state, ...destruction };
      return { ...traded, deck: [...traded.deck, dealt], phase: { ...state.phase, serviceCard: dealt } };
    }
    case 'bladeRare':
    case 'bladeEpic': {
      const owned = runOwnedCards(state);
      const pool = prideBladePool(prideBladeRarity(service, state.conquestVersion ?? 0)).filter(id => !isUniqueInDeck(owned, id) && (hasRunGuardExpansion(state) || !isGuardExpansionCard(id)));
      if (!pool.length || state.phase.kind !== 'sin-curio') return undefined;
      const card = pickOne(seed, pool)[0];
      return { ...state, deck: [...state.deck, card], phase: { ...state.phase, serviceCard: card } };
    }
    case 'imbue': {
      const forged = pickOne(seed, forgeOptions(state, index!))[0];
      const gifts = imbueEffectsOf(forged).map(({ gift }) => ({ gift }));
      // The forge screen reveals which Imbue landed on which copy, like the Chaos Smith.
      return { ...state, deckImbues: { ...state.deckImbues, [index!]: [...(state.deckImbues?.[index!] ?? []), ...gifts] },
        ...(state.phase.kind === 'sin-curio' && { phase: { ...state.phase, serviceImbue: { index: index!, forged } } }) };
    }
    case 'unimbue':
      return { ...state, deckImbues: { ...state.deckImbues, [index!]: (state.deckImbues?.[index!] ?? []).slice(0, -1) } };
    case 'cleanse':
      return liftCurse(state, seed);
    case 'curse': {
      const pool = buyableCurses(state);
      if (!pool.length) return undefined;
      const curse = pickOne(seed, pool)[0];
      const oldBase = state.baseMaxHp ?? PLAYER_MAX_HP;
      const baseMaxHp = Math.max(1, Math.round(oldBase * (100 + (worldCurseRules(curse)?.maxHpPercent ?? 0)) / 100));
      const runMaxHpPercent = state.storyCurioMaxHp?.percent;
      const maxHp = maxHpAfterCurioCosts(state, scaleRunMaxHp(Math.max(1, unscaleRunMaxHp(maxHpBeforeCurioCosts(state), runMaxHpPercent) + baseMaxHp - oldBase), runMaxHpPercent));
      return { ...state, baseMaxHp, maxHp, hp: Math.max(1, Math.min(state.hp, maxHp)), storyCurioCurses: [...(state.storyCurioCurses ?? []), curse] };
    }
    case 'sellGear': {
      const item = itemId && sinServiceGearTargets(state).includes(itemId) ? equipmentItem(itemId) : undefined;
      if (!item) return undefined;
      const sold = runReducer(state, { type: 'discardItem', itemId: itemId! });
      if (sold.character.inventory.some(owned => owned.id === itemId)) return undefined;
      return { ...sold, storyCurioGold: (sold.storyCurioGold ?? 0) + gearSalePrice(item.rarity) };
    }
    case 'healLight':
    case 'healMid':
    case 'heal': {
      if (state.hp >= state.maxHp) return undefined;
      const healed = healInStoryRun(state, Math.ceil(state.maxHp * LUST_HEAL_FRACTIONS[service]), state.character);
      return { ...state, hp: Math.min(state.maxHp, state.hp + healed) };
    }
  }
}

/** Envy takes one random Curse; its max HP penalty goes with it. */
function liftCurse(state: RunState, seed: RngState): RunState | undefined {
  const curses = liftableCurses(state);
  if (!curses.length) return undefined;
  const curse = pickOne(seed, curses)[0];
  const oldBase = state.baseMaxHp ?? PLAYER_MAX_HP;
  const baseMaxHp = baseMaxHpWithout(oldBase, curse);
  const runMaxHpPercent = state.storyCurioMaxHp?.percent;
  const maxHp = maxHpAfterCurioCosts(state, scaleRunMaxHp(Math.max(1, unscaleRunMaxHp(maxHpBeforeCurioCosts(state), runMaxHpPercent) + baseMaxHp - oldBase), runMaxHpPercent));
  const stories = state.storyCurioCurses ?? [];
  const storyIndex = stories.indexOf(curse);
  const lifted: RunState = { ...state, baseMaxHp, maxHp, hp: Math.min(state.hp, maxHp) };
  if (storyIndex >= 0) return { ...lifted, storyCurioCurses: stories.filter((_, i) => i !== storyIndex) };
  if (curse === state.matchGirlCurse) {
    const { matchGirlCurse: _lifted, ...rest } = lifted;
    return rest;
  }
  const { blackNoteCurse: _lifted, ...rest } = lifted;
  return rest;
}

/** Applies the grave choice: heal now, or grow stronger for later. */
const visitGrave = (state: RunState, choice: GraveChoice): RunState => {
  if (choice === 'mourn') {
    const healed = healInStoryRun(state, Math.round(state.maxHp * GRAVE_HEAL_FRACTION), state.character);
    return advanceToNextStop({
      ...state,
      hp: Math.min(state.maxHp, state.hp + healed),
    });
  }
  const runMaxHpPercent = state.storyCurioMaxHp?.percent;
  const normalMaxHp = unscaleRunMaxHp(maxHpBeforeCurioCosts(state), runMaxHpPercent);
  return advanceToNextStop({
    ...state,
    baseMaxHp: (state.baseMaxHp ?? normalMaxHp - buildStats(state.character).maxHp + PLAYER_MAX_HP)
      + Math.min(playerHpCap(state.character.legacyVigor, state.character.balancedTraitBoard) - normalMaxHp, GRAVE_VOW_MAX_HP),
    maxHp: maxHpAfterCurioCosts(state, scaleRunMaxHp(Math.min(playerHpCap(state.character.legacyVigor, state.character.balancedTraitBoard), normalMaxHp + GRAVE_VOW_MAX_HP), runMaxHpPercent)),
    hp: state.hp + Math.min(playerHpCap(state.character.legacyVigor, state.character.balancedTraitBoard) - normalMaxHp, GRAVE_VOW_MAX_HP),
  });
};

/** Compact the deck positions after a card leaves the run. */
function remapGiftedCopies(state: RunState, kept: readonly number[]): Pick<RunState, 'giftedRunCopies' | 'albumUtilitySlots' | 'curioDrawOrder'> {
  return {
    ...(state.curioDrawOrder && { curioDrawOrder: remapCurioDrawOrder(state.curioDrawOrder, kept) }),
    ...(state.giftedRunCopies && { giftedRunCopies: kept.flatMap((old, next) => state.giftedRunCopies!.includes(old) ? [next] : []) }),
    ...(state.albumUtilitySlots && { albumUtilitySlots: Object.fromEntries(kept.flatMap((old, next) => {
      const slot = state.albumUtilitySlots?.[old];
      return slot === undefined ? [] : [[next, slot]];
    })) }),
  };
}

/** Older opening card gifts retain their existing ID-wide restriction. */
export function isRunOnlyGiftCopy(state: Pick<RunState, 'deck' | 'artifacts' | 'giftedRunCopies' | 'conquestVersion'>, index: number): boolean {
  return state.giftedRunCopies?.includes(index) === true ||
    hellGiftCards(state.artifacts, (state.conquestVersion ?? 0) >= HELL_RELICS_CONQUEST_VERSION).some(card => card === state.deck[index]);
}

function remapImbues(imbues: CopyImbues, kept: readonly number[]): CopyImbues {
  return Object.fromEntries(kept.flatMap((old, next) => imbues[old] ? [[next, imbues[old]]] : []));
}

/** This bargain cannot be used to preserve a card carried into the run. */
export function greedCanTake(state: RunState, index: number): boolean {
  const card = state.deck[index];
  return state.phase.kind === 'greed-bargain' && !state.promisedToGreed && !!card &&
    state.deck.length > 1 && !state.carriedCards?.includes(card) && !isRunOnlyGiftCopy(state, index);
}

// --- GREED TOLL ---
/** Run gold Greed charges to hold a card in Hell (v78 runs). */
export const GREED_TOLL = 100;
/** The toll this run pays; older runs keep the free bargain so their logs verify. */
export const greedToll = (state: RunState) => (state.conquestVersion ?? 0) >= GREED_TOLL_CONQUEST_VERSION ? GREED_TOLL : 0;

// --- GREED OFFER ---
/** How many deck copies Greed lays out to choose from. */
export const GREED_OFFER_SIZE = 6;

/**
 * The deck copies Greed offers this visit: up to six takeable copies, drawn from a seed
 * fixed per attempt, stop and deck, so reopening the event shows the same six.
 */
export function greedOfferIndices(state: RunState): number[] {
  const takeable = state.deck.flatMap((_, index) => greedCanTake(state, index) ? [index] : []);
  const seed = stopSeed(rewardSeedKey(state), 'greed-offer:' + state.attempt + ':' + state.deck.join(','), state.stop);
  return pickDistinct(seed, takeable, GREED_OFFER_SIZE)[0].sort((a, b) => a - b);
}

/** Keep the deck playable and only seal cards outside combat. */
export function canOpenHexBox(state: RunState, index?: number): boolean {
  const canSeal = (card: CardId, i: number) => !getCard(card).questOnly && !isRunOnlyGiftCopy(state, i);
  const card = index === undefined ? undefined : state.deck[index];
  return state.deck.length > 1 && (state.phase.kind === 'route' || state.phase.kind === 'area-camp') &&
    (index === undefined ? state.deck.some(canSeal) : !!card && canSeal(card, index));
}

// --- REDUCER ---

/** Apply the same character edits in a story run and in Illusion Training. */
export const applyCharacterAction = (
  character: CharacterState,
  action: Extract<RunAction, { type: 'setTraitNode' | 'setTraitPathRank' | 'setTraitRank' | 'allocateTrait' | 'buySkill' | 'skillPath' | 'equipItem' | 'discardItem' | 'saveTraits' }>
): CharacterState => {
  switch (action.type) {
    case 'setTraitNode': return setTraitNode(character, action.trait, action.node, action.owned);
    case 'setTraitPathRank': return setTraitPathRank(character, action.trait, action.path, action.rank);
    case 'setTraitRank': return setTraitRank(character, action.trait, action.rank);
    case 'skillPath': return planSkillPath(character, action.pick).character;
    case 'buySkill': return buySkill(character, action.pick);
    case 'allocateTrait': return allocateTrait(character, action.trait);
    case 'equipItem': return equipItem(character, action.slot, action.itemId, action.ringIndex);
    case 'discardItem': return discardItem(character, action.itemId);
    case 'saveTraits': return saveTraits(character);
  }
};

/**
 * Adds starting gear to the bag and wears it: the amulet in the amulet slot,
 * rings from slot 1 on (slot 0 keeps the Iron Ring). Used by the Daily Run's
 * equipment pick; HP follows any max HP the gear grants.
 */
export function equipStartingGear(state: RunState, ids: readonly string[]): RunState {
  let character = state.character;
  let ringIndex = 1;
  for (const id of ids) {
    const item = equipmentItem(id);
    if (!item || (item.slot !== 'ring' && item.slot !== 'amulet')) continue;
    character = { ...character, inventory: [...character.inventory, { id: item.id, name: item.name, slot: item.slot }] };
    character = item.slot === 'amulet' ? equipItem(character, 'amulet', item.id) : equipItem(character, 'ring', item.id, ringIndex++);
  }
  return withTraitCharacter(state, character);
}

/**
 * Swaps in a character whose traits or equipment changed, then keeps HP
 * and any live fight in step with the new max HP.
 */
function withTraitCharacter(state: RunState, character: CharacterState): RunState {
  const { phase } = state;
  const credited = state.character.highestVigor ?? state.character.traits.vigor;
  const baseHp = state.baseMaxHp ?? Math.round(unscaleRunMaxHp(maxHpBeforeCurioCosts(state), state.storyCurioMaxHp?.percent) * 100 / (100 - gearMaxHpTradePercent(state.character.equipment))) - (state.borrowedHp ?? 0) - buildStats(state.character).maxHp + PLAYER_MAX_HP;
  const health = traitHealth(state.hp, state.maxHp, state.character.traits, character, credited, baseHp, state.character.traitNodes, state.character.highestVigorHp, state.borrowedHp, state.character.highestEquipmentHpBonus ?? 0, equipmentValue(state.character.equipment, 'maxHp'), gearMaxHpTradePercent(state.character.equipment), state.storyCurioMaxHp?.percent, state.storyCurioMaxHpLost);
  return { ...state, character, baseMaxHp: baseHp, ...health,
    phase: phase.kind === 'combat' ? { ...phase, combat: syncCharacterCombat(phase.combat, character, credited, baseHp, state.character.highestVigorHp, state.borrowedHp, state.storyCurioMaxHp?.percent, state.storyCurioMaxHpLost) } : phase };
}

/** Apply the standalone rule without adding equipment or consuming a slot. */
function bindHellRelic(state: RunState, rule: NonNullable<ReturnType<typeof hellRelicRule>>): RunState {
  const { kind, value } = rule;
  const previous = state.character;
  const equipment = { ...previous.equipment, artifactRule: { kind, value } };
  const character = { ...previous, equipment };
  if (kind !== 'maxHp') return { ...state, character };
  const health = traitHealth(state.hp, state.maxHp, previous.traits, character,
    previous.highestVigor ?? previous.traits.vigor, state.baseMaxHp, previous.traitNodes, previous.highestVigorHp,
    state.borrowedHp, previous.highestEquipmentHpBonus, equipmentValue(previous.equipment, 'maxHp'),
    gearMaxHpTradePercent(previous.equipment), state.storyCurioMaxHp?.percent, state.storyCurioMaxHpLost);
  character.highestEquipmentHpBonus = Math.max(previous.highestEquipmentHpBonus ?? 0, equipmentValue(equipment, 'maxHp'));
  return { ...state, character, ...health };
}

/** Treat the selected starter gift as a seeded, run-only reward. */
function bringHellArtifact(state: RunState, id: HellArtifactId): RunState {
  if (!isHellArtifact(id) || state.artifacts?.length) return state;
  const standalone = (state.conquestVersion ?? 0) >= HELL_RELICS_CONQUEST_VERSION;
  const artifact = getRunArtifact(id, standalone);
  const artifacts = [...(state.artifacts ?? []), id];
  if ('effect' in artifact) {
    if (artifact.effect === 'runCards') return {
      ...state, artifacts, deck: [...state.deck, ...artifact.grantedCards],
      giftedRunCopies: artifact.grantedCards.map((_, offset) => state.deck.length + offset),
    };
    if (artifact.effect === 'card') return payLegendaryToll({ ...state, artifacts, deck: [...state.deck, ...artifact.cards] });
    if (artifact.effect === 'item') {
      const relic = hellRelicRule(id);
      if (relic && standalone) return bindHellRelic({ ...state, artifacts }, relic);
      return { ...state, artifacts, character: { ...state.character,
        inventory: [...state.character.inventory, ...ringInventory([artifact.item])] } };
    }
    if (artifact.effect === 'gold') return { ...state, artifacts, hellGiftGold: artifact.amount };
    if (artifact.effect === 'buff' || artifact.effect === 'spoils' || artifact.effect === 'runRush') return { ...state, artifacts };
  }
  if ('card' in artifact) return { ...state, artifacts, deck: [...state.deck, artifact.card] };

  const amount = 'effect' in artifact ? artifact.amount : 10;
  const runMaxHpPercent = state.storyCurioMaxHp?.percent;
  const normalMaxHp = unscaleRunMaxHp(maxHpBeforeCurioCosts(state), runMaxHpPercent);
  const bonus = Math.max(0, Math.min(amount, playerHpCap(state.character.legacyVigor, state.character.balancedTraitBoard) - normalMaxHp));
  const baseMaxHp = state.baseMaxHp ??
    normalMaxHp - buildStats(state.character).maxHp + PLAYER_MAX_HP;
  return { ...state, artifacts, baseMaxHp: baseMaxHp + bonus, hp: state.hp + bonus, maxHp: maxHpAfterCurioCosts(state, scaleRunMaxHp(normalMaxHp + bonus, runMaxHpPercent)) };
}

/**
 * The prelude records its accepted gift with the first destination action so
 * signed replays grant it only once. Show its health effect before travel too.
 */
export function runVitals(state: RunState, acceptedGift?: HellArtifactId) {
  if (state.phase.kind === 'combat') {
    const { hp, maxHp } = state.phase.combat.player;
    return { hp, maxHp };
  }
  const visible = isAtRunStart(state) && state.phase.kind === 'route' && acceptedGift
    ? bringHellArtifact(state, acceptedGift) : state;
  return { hp: visible.hp, maxHp: visible.maxHp };
}

/** Remember a cancelled turn opening when an affliction ends the wave during End Turn. */
function settleEndTurn(state: RunState, phase: Extract<RunPhase, { kind: 'combat' }>): RunState {
  const combat = endTurn(phase.combat);
  const next = settleCombat(state, phase.stop, combat);
  const area = next.area;
  if (combat === phase.combat || combat.turn !== phase.combat.turn || next.phase.kind !== 'combat' || !area) return next;
  const battle = area.battles[area.battle];
  const willContinue = area.wavePending || (area.respite && battle &&
    (battle.finish === 'endless-boss' || area.wave + 1 < battle.waves.length));
  return willContinue ? { ...next, area: { ...area, waveRefillPending: true } } : next;
}

/** Applies one action. Actions that don't fit the current phase are ignored. */
const reduceRunAction = (state: RunState, action: RunAction): RunState => {
  if (action.type === 'shortBattleTrials') return adoptShortBattleTrials(state);
  if (action.type === 'lastingRecycle') return adoptLastingRecycle(state);
  if (action.type === 'firstWaveHome') return adoptFirstWaveHome(state);
  if (action.type === 'runWideUses') return usesLastAllRun(state) ? state : { ...state, runWideUses: true };
  const { phase } = state;
  if (phase.kind === 'conquered') return state;
  if (action.type === 'mindStoneChoice') return resolveMindStone(state, action.choice);
  if (phase.kind === 'sealing') return action.type === 'finishSealing'
    ? { ...state, area: undefined, phase: { kind: 'conquered' } } : state;
  if (phase.kind === 'reward' && phase.sealsKingdom && action.type === 'abandon') return state;
  if (phase.kind === 'combat' && state.area?.respite && action.type !== 'abandon')
    return resolveRespite(state, state.area, phase, action);
  switch (action.type) {
    case 'shrineChoice':
      return resolveShrine(state, action.choice);
    case 'shrineOffering':
      return resolveShrineOffering(state, action.blessing, action.tier, sinCurioGold(state));
    case 'townWish': return makeTownWish(state, action.amount);
    case 'capacityQuest':
      return resolveCapacityQuest(state, action.accept);
    case 'envyQuestVisit':
      return resolveEnvyQuest(state, action.accept);
    case 'redTrailVisit':
      return resolveRedTrail(state, action.accept);
    case 'finishSealing':
      return state;
    case 'starterDeck':
      return isAtRunStart(state) && phase.kind === 'route' && !state.sealedHexCards?.length && !state.giftedRunCopies && (state.rankedDaily ? isRankedDailyDeck(state.rankedDaily, action.cards) : validStarter(action.name, action.cards, (state.conquestVersion ?? 0) >= STORY_POLISH_CONQUEST_VERSION, (state.conquestVersion ?? 0) >= TEN_CARD_STARTERS_CONQUEST_VERSION, state.conquestVersion ?? 0))
        ? { ...state, ...((action.favorStarter || (state.conquestVersion ?? 0) >= CLASS_SPOILS_CONQUEST_VERSION) && { rewardStarter: action.name }), deck: appendCarriedCards(action.cards, state.carriedCards ?? []), ...(state.carriedCards?.length && { albumUtilitySlots: albumUtilitySlotsFor(action.cards, state.carriedCards, (state.conquestVersion ?? 0) >= HELL_RETURN_CONQUEST_VERSION) }) } : state;
    case 'syncLevel': {
      // Level changes only between fights, the same as a normal level-up.
      // A ranked Daily run starts from scratch, so the profile level never applies.
      if (phase.kind === 'fallen' || phase.kind === 'combat' || state.rankedDaily) return state;
      const character = syncProfileLevel(state.character, action);
      return character === state.character ? state : { ...state, character };
    }
    case 'skillPath':
    case 'buySkill':
    case 'saveTraits': {
      if (phase.kind === 'fallen') return state;
      const character = applyCharacterAction(state.character, action);
      return character === state.character ? state : { ...state, character };
    }
    case 'respec': {
      // Paid from the run's own Tome count, so the replayed log proves every respec.
      if (phase.kind === 'fallen' || runTomesLeft(state) < 1) return state;
      const isTraits = action.target === 'traits';
      const hasPoints = isTraits ? TRAITS.some(id => state.character.traits[id] > 0) : !!state.character.skillPicks?.length;
      if (!hasPoints) return state;
      const paid = { ...state, respecs: [...(state.respecs ?? []), action.target] };
      return isTraits ? withTraitCharacter(paid, respecTraits(state.character)) : { ...paid, character: respecSkills(state.character) };
    }
    case 'setTraitNode':
    case 'setTraitPathRank':
    case 'setTraitRank':
    case 'allocateTrait':
    case 'equipItem':
    case 'discardItem': {
      if (phase.kind === 'fallen') return state;
      const character = applyCharacterAction(state.character, action);
      if (character === state.character) return state;
      return withTraitCharacter(state, character);
    }
    case 'chooseRegion': {
      if (!isRegionChoice(action.option) || !canChooseRegion(state)) return state;
      const heal = (state.conquestVersion ?? 0) >= REGION_ARRIVAL_HEAL_CONQUEST_VERSION;
      const next = { ...state, ...(heal && { hp: state.maxHp }), regionPath: { ...state.regionPath, [regionIndexOf(state.stop)]: action.option } };
      return { ...next, phase: { kind: 'route', options: optionsFor(next, next.stop) } };
    }
    case 'chooseStop': {
      if (state.conquestVersion && canChooseRegion(state)) return state;
      const chosen =
        phase.kind === 'route' ? phase.options[action.option] : undefined;
      if (!chosen || chosen.site?.secretLocked || (action.approach !== undefined &&
        ((state.conquestVersion ?? 0) < 3 || !isAreaApproach(action.approach) || !chosen.site || !hasAreaApproaches(chosen.site)))) return state;
      if (action.hellArtifact) {
        const themed = (state.conquestVersion ?? 0) >= HELL_GIFTS_CONQUEST_VERSION;
        // The gift must come from the offers the player saw: the original roll, or the one-time reroll.
        if (themed && (!isAtRunStart(state) || !runHellGiftOffers(state, action.hellReroll)
          .some(gift => gift.id === action.hellArtifact))) return state;
        if (!themed && isAtRunStart(state) && !HELL_ARTIFACTS.some(gift => gift.id === action.hellArtifact)) return state;
      }
      const prepared = isAtRunStart(state) && action.hellArtifact ? bringHellArtifact(state, action.hellArtifact) : state;
      const entered = { ...enterStop(prepared, { ...chosen, optionIndex: action.option }, action.approach),
        mapLocation: { stop: state.stop, option: action.option }, mapHistory: { ...state.mapHistory, [state.stop]: action.option } };
      if (!action.localBranches || !state.localMaps || !entered.area) return entered;
      const version = (state.conquestVersion ?? 0) >= STORY_POLISH_CONQUEST_VERSION ? STORY_POLISH_CONQUEST_VERSION
        : (state.conquestVersion ?? 0) >= HELL_GIFTS_CONQUEST_VERSION ? MAP_VISITS_CONQUEST_VERSION : state.conquestVersion;
      const branchRules = version === STORY_POLISH_CONQUEST_VERSION || version === MAP_VISITS_CONQUEST_VERSION || version === ELEMENTAL_HIT_CONQUEST_VERSION || version === OUTDOOR_ROUTE_CONQUEST_VERSION || version === VAULT_CACHE_CONQUEST_VERSION ||
        version === LOCAL_VILLAGE_CONQUEST_VERSION || version === LOCAL_TACTICS_CONQUEST_VERSION ? version : LOCAL_ROUTE_CONQUEST_VERSION;
      return { ...entered, localRouteStops: [...new Set([...(state.localRouteStops ?? []), state.stop])], area: { ...entered.area, branchRules } };
    }
    case 'nextBattleWave':
      return acceptNextWave(state);
    case 'battleRespite':
    case 'takeBorrowedPower':
    case 'acceptDailyPandora':
    case 'closeBorrowedPowers':
    case 'dailyEventChoice':
      return state;
    case 'areaCamp':
      return visitAreaCamp(state, action);
    case 'restSite':
      return visitRestSite(state, action);
    case 'matchGirlChoice':
      return resolveMatchGirl(state, action.choice);
    case 'curioAlbumTransfer':
      return applyCurioAlbumTransfer(state, action);
    case 'storyCurioChoice':
      return resolveStoryCurio(state, action.choice, undefined, action.deckCopies, action.offeredCard, action.curioEquipmentOfferIndex, action.curioRewardClass, action.curioImbueIndex, action.curioEquipmentCopy, action.confirmRetreat, action.confirmSkillReshape);
    case 'shinigamiChoice':
      return resolveShinigami(state, action.choice);
    case 'roomReward': {
      if (phase.kind !== 'area-camp' || !phase.event?.cardOffer) return state;
      const { cardOffer, ...event } = phase.event;
      const take = action.take && !runOwnsUnique(state, state.deck, cardOffer);
      return { ...state, deck: take ? [...state.deck,cardOffer] : state.deck,
        phase: { ...phase, event: { ...event, result: take ? 'Found: ' + getCard(cardOffer).name : 'Left behind.' } } };
    }
    case 'playCard': {
      if (phase.kind !== 'combat') return state;
      const card = phase.combat.hand[action.handIndex];
      const combat = playCard(phase.combat, action.handIndex, action.targetUid, action.targetUids, action.imbueIndex);
      return settleCombat(state, phase.stop, combat, false, card !== undefined && getCard(card).type === 'utility');
    }
    case 'golemIntercept': {
      if (phase.kind !== 'combat' || state.area?.wavePending) return state;
      const next = activateGolemIntercept(phase.combat, action.uid);
      return next === phase.combat ? state : settleCombat(state, phase.stop, next);
    }
    case 'disarmTrap': {
      if (phase.kind !== 'combat' || state.area?.wavePending) return state;
      const next = disarmTrap(phase.combat, action.uid);
      return next === phase.combat ? state : settleCombat(state, phase.stop, next);
    }
    case 'skipWait': {
      if (phase.kind !== 'combat' || state.area?.wavePending) return state;
      const next = skipWait(phase.combat, action.waitId, action.targetUid);
      return next === phase.combat ? state : settleCombat(state, phase.stop, next);
    }
    case 'endTurn':
      // A wave cleared mid-turn waits for End Turn before the next one marches in.
      if (phase.kind === 'combat' && state.area?.wavePending && freshWaveTurns(state)) return acceptNextWave(state);
      return phase.kind === 'combat'
        ? settleEndTurn(state, phase)
        : state;
    case 'move':
    case 'charge':
    case 'backStep':
      return phase.kind === 'combat'
        ? settleCombat(state, phase.stop, move(phase.combat, moveIdOf(action)))
        : state;
    case 'rerollReward': {
      if (phase.kind !== 'reward' || !rewardRerollsLeft(phase)) return state;
      const battle = state.area?.battles[state.area.battle];
      const rerollsUsed = phase.rerollsUsed ?? 0;
      const rerollKey = phase.trialReturn && state.area ? 'reward-reroll:trial:' + state.area.battle + ':' + (phase.trialReturn?.visit?.room ?? '')
        : state.area ? 'reward-reroll:area:' + state.area.battle : 'reward-reroll';
      const rewardSeed = stopSeed(rewardSeedKey(state), rerollsUsed ? rerollKey + ':' + rerollsUsed : rerollKey, state.stop);
      const excluded = [...(phase.previousOffers ?? []), ...phase.offers];
      const source = phase.source ?? 'horde';
      const spoils = hellGiftRewardBonuses(state.artifacts, (state.conquestVersion ?? 0) >= HELL_RELICS_CONQUEST_VERSION);
      const offerBonus = cardOfferBonus(state.character.equipment) + (spoils.cardChoices ?? 0) + (combineWorldCurseRules(state.pandoraEffect, state.matchGirlCurse, state.blackNoteCurse, ...(state.storyCurioCurses ?? []))?.cardChoices ?? 0);
      const classSpoils = (state.conquestVersion ?? 0) >= CLASS_SPOILS_CONQUEST_VERSION;
      const classMatch = classSpoils ? rewardClassMatch(state) : undefined;
      const freshBossOffers = phase.bossCardRarity
        ? freshBossRerollOffers(state, rewardSeed, phase.bossCardRarity, phase.offers.length, excluded) : undefined;
      if (freshBossOffers?.length === 0) return state;
      const storySpoils = !freshBossOffers && (state.conquestVersion ?? 0) >= 4 && battle?.finish !== 'endless-boss'
        ? rollStoryPreviewSpoils(rewardSeed, phase.trial ?? previewRewardSource(source, battle), regionIndexOf(state.stop), {
            exclude: [...excluded, ...legacyUtilityExclusions(state)], starter: classSpoils ? undefined : state.rewardStarter, classMatch, omitImbues: classSpoils, skillPicks: state.character.skillPicks,
            deck: runOwnedCards(state), specialImbues: !!state.deckImbues, ...(spoils.legendaryPoints && { legendaryPoints: spoils.legendaryPoints }),
            offerCount: (!classSpoils && state.spoilsFive ? 5 : OFFER_SIZE) + offerBonus,
            regionalRarity: (state.conquestVersion ?? 0) >= REGIONAL_SPOILS_CONQUEST_VERSION, guardExpansion: hasRunGuardExpansion(state),
            guaranteeDamage: (state.conquestVersion ?? 0) >= REGIONAL_SPOILS_CONQUEST_VERSION && rerollsUsed === 0 && !phase.rerolled,
            rareOffset: rareOffsetOf(state),
          })
        : undefined;
      const offers = freshBossOffers ? [...freshBossOffers, ...phase.offers.slice(freshBossOffers.length)]
        : storySpoils ? storySpoils.offers
        : rollOffers(rewardSeed, source, [...phase.offers, ...guardExpansionExclusions(state)], state.rewardStarter, state.character.skillPicks, state.deck, undefined,
            !!state.deckImbues, battle?.waves.length, state.area?.pushes, (state.conquestVersion ?? 0) >= 4 ? regionIndexOf(state.stop) : undefined, offerBonus, state.character.legacyTraitLayout, hasRunGuardExpansion(state));
      const bossRerollExhausted = phase.bossCardRarity && rewardRerollsLeft(phase) > 1 &&
        !freshBossRerollOffers(state, rewardSeed, phase.bossCardRarity, 1, [...excluded, ...offers]).length;
      const region = regionIndexOf(state.stop);
      const spendsRegional = combineWorldCurseRules(state.pandoraEffect, state.matchGirlCurse, state.blackNoteCurse, ...(state.storyCurioCurses ?? []))?.regionReroll && phase.rerollLimit === rerollsUsed + 1 && !state.worldCurseRerollRegions?.includes(region);
      return { ...state, ...(spendsRegional && { worldCurseRerollRegions: [...(state.worldCurseRerollRegions ?? []), region] }),
        ...(storySpoils?.rareOffset !== undefined && { rareOffset: storySpoils.rareOffset }),
        phase: { ...phase, offers, rerolled: true, ...(bossRerollExhausted && { bossRerollExhausted: true as const }),
        ...(phase.rerollLimit !== undefined && { rerollsUsed: rerollsUsed + 1, previousOffers: excluded }) } };
    }
    case 'pickCard':
      return phase.kind === 'reward' || phase.kind === 'altar'
        ? takeOffer(state, phase.offers, action.offerIndex)
        : state;
    case 'blacksmithPath':
      return chooseBlacksmithPath(state, action.path, action.currentPrice);
    case 'blacksmithBack':
      return backToBlacksmithMenu(state);
    case 'blacksmithForge':
      return forgeBlacksmithCard(state, action.index);
    case 'sinCurioBuy':
      return buySinCurio(state, action.index);
    case 'sinService':
      return applySinService(state, action.service, action.index, action.itemId, action.indices);
    case 'applyImbueBox':
      return applyImbueBox(state, action.index);
    case 'sinCurioExit':
      return phase.kind !== 'sin-curio' ? state : { ...state, phase: { kind: 'area-camp', explored: phase.explored,
        ...(phase.visited && { visited: phase.visited }) } };
    case 'sealHexBox': {
      const card = state.deck[action.index];
      if (!canOpenHexBox(state, action.index) || !card) return state;
      const kept = state.deck.map((_, index) => index).filter(index => index !== action.index);
      return { ...state, sealedHexCards: [...state.sealedHexCards ?? [], card], deck: kept.map(index => state.deck[index]!),
        ...remapGiftedCopies(state, kept),
        ...(state.deckImbues && { deckImbues: remapImbues(state.deckImbues, kept) }) };
    }
    case 'greedChoice': {
      if (phase.kind !== 'greed-bargain') return state;
      const exit = (next: RunState): RunState => phase.explored === undefined ? advanceToNextStop(next)
        : { ...next, phase: { kind: 'area-camp', explored: phase.explored,
          ...(phase.event && { event: phase.event }), ...(phase.visited && { visited: phase.visited }) } };
      if (action.cardIndex === null) return exit(state);
      const toll = greedToll(state);
      if (!greedCanTake(state, action.cardIndex) || sinCurioGold(state) < toll) return state;
      const kept = state.deck.map((_, index) => index).filter(index => index !== action.cardIndex);
      return exit({ ...state, promisedToGreed: state.deck[action.cardIndex]!,
        ...(toll && { sinCurioSpent: (state.sinCurioSpent ?? 0) + toll }),
        deck: kept.map(index => state.deck[index]!),
        ...remapGiftedCopies(state, kept),
        ...(state.deckImbues && { deckImbues: remapImbues(state.deckImbues, kept) }) });
    }
    case 'graveChoice':
      return phase.kind === 'grave' ? visitGrave(state, action.choice) : state;
    case 'abandon':
      return phase.kind === 'fallen'
        ? state
        : finishRun(state);
  }
};

/** Count gear found, not gear still owned; equipping or discarding does not undo progress. */
export const runReducer = (state: RunState, action: RunAction): RunState => {
  const next = addRunSpoilsJewelry(state, reduceRunAction(state, action));
  if ((state.conquestVersion ?? 0) < CAPACITY_GOALS_CONQUEST_VERSION || next.character.inventory === state.character.inventory)
    return next;
  const newlyFound = next.character.inventory.filter(item =>
    !state.startingGearIds?.includes(item.id) && !state.character.inventory.some(old => old.id === item.id));
  return newlyFound.length ? { ...next, capacityGearFound: [...new Set([...(state.capacityGearFound ?? []), ...newlyFound.map(item => item.id)])] } : next;
};

/** Existing local runs adopt only when no previously cast Lasting copy is active. */
export function canAdoptLastingRecycle(state: RunState): boolean {
  if ((!state.localMaps && !state.localUnsignedEndless) || defersLastingRecycle(state)) return false;
  const { phase } = state;
  // Don't guess the identity of a copy already cycling under the old rule.
  return phase.kind !== 'fallen' && phase.kind !== 'conquered' && phase.kind !== 'sealing' &&
    (phase.kind !== 'combat' || !phase.combat.lastingPlays?.length);
}

function adoptLastingRecycle(state: RunState): RunState {
  if (!canAdoptLastingRecycle(state)) return state;
  const next: RunState = { ...state, lastingRecycleAdopted: true };
  const { phase } = state;
  return phase.kind !== 'combat' ? next : {
    ...next, phase: { ...phase, combat: {
      ...phase.combat, player: { ...phase.combat.player, deferLastingRecycle: true },
    } },
  };
}

/** Existing unranked runs adopt shorter trials after replaying their original actions. */
export function canAdoptShortBattleTrials(state: RunState): boolean {
  const phase = state.phase.kind;
  return !state.rankedDaily && !state.shortBattleTrials && (state.conquestVersion ?? 0) < SIEGE_BALLISTA_FINALE_CONQUEST_VERSION
    && phase !== 'fallen' && phase !== 'conquered' && phase !== 'sealing';
}

function withShortBattleTrials(state: RunState, area: AreaProgress, keep = 0): AreaProgress {
  return { ...area, battles: area.battles.map((battle, index) => index < area.battle ? battle
    : shortenBattleTrial(battle, state.stop, stopSeed(state.dailyKey, 'short-trial-adoption:' + area.site.name + ':' + index + ':' + (area.approach ?? -1), state.stop),
      area.site.kind === 'city' || area.site.kind === 'capital', index === area.battle ? keep : 0)) };
}

function adoptShortBattleTrials(state: RunState): RunState {
  if (!canAdoptShortBattleTrials(state)) return state;
  const next: RunState = { ...state, shortBattleTrials: true };
  if (!state.area) return next;
  const { phase } = state;
  const active = phase.kind === 'combat';
  const completed = phase.kind === 'reward' || phase.kind === 'area-camp';
  const keep = completed ? state.area.battles[state.area.battle]?.waves.length ?? 0 : active ? state.area.wave + 1 : 0;
  const area = withShortBattleTrials(next, state.area, keep);
  if (phase.kind !== 'combat' || !area.wavePending || area.wave + 1 < area.battles[area.battle]!.waves.length) return { ...next, area };
  // The last permitted wave has already been cleared while waiting for Next Wave.
  // Settle once as a victory without counting its completed work again.
  const { wavePending: _pending, waveRefillPending: _refill, ...progress } = area;
  return settleCombat({ ...next, area: progress }, phase.stop, { ...phase.combat }, true, false, true);
}

/** Fights started after this action open in their best lines with no Arriving turn; a no-op once adopted. */
function adoptFirstWaveHome(state: RunState): RunState {
  return startsFirstWaveHome(state) ? state : { ...state, firstWaveHome: true };
}

/** True when a run's first waves skip the Arriving turn: issued at v84+, or adopted later. */
export const startsFirstWaveHome = (state: Pick<RunState, 'conquestVersion' | 'firstWaveHome'>): boolean =>
  (state.conquestVersion ?? 0) >= FIRST_WAVE_HOME_CONQUEST_VERSION || state.firstWaveHome === true;

/** True when Uses count across the whole run: issued at v91+, or adopted with the logged 'runWideUses' action. */
export const usesLastAllRun = (state: Pick<RunState, 'conquestVersion' | 'runWideUses'>): boolean =>
  (state.conquestVersion ?? 0) >= RUN_WIDE_USES_CONQUEST_VERSION || state.runWideUses === true;

// --- REPLAY AND SCORE ---

/** Rebuilds a run from its action log (how the server verifies scores). */
export const replayRun = (
  dailyKey: string,
  actions: readonly RunAction[],
  ringProgress?: RingProgress,
  attempt = 0, wins = 0, shopRings: readonly ShopRingId[] = [], pandoraEffect?: PandoraRunEffect, cardRules?: 1, carried?: CardId | readonly CardId[], legacyProgression = false, conquestVersion?: ConquestVersion, xpStartWins?: number, legacyVigor = false, bonusXp = 0, defeatedSins: readonly SinId[] = [], localMaps = false, spoilsFive = false, hellGiftKey?: string, startingTomes?: number, startingCapacity?: CapacityTiers
): RunState => actions.reduce(runReducer, createRun(dailyKey, ringProgress, attempt, wins, shopRings, pandoraEffect, cardRules, carried, legacyProgression, conquestVersion, xpStartWins, legacyVigor, bonusXp, defeatedSins, localMaps, spoilsFive, hellGiftKey, startingTomes, startingCapacity));

/** True once the heroes have stopped the villain. */
export const isRunOver = (state: RunState): boolean =>
  state.phase.kind === 'fallen' || state.phase.kind === 'conquered';

/** The leaderboard score: how deep into the kingdom the villain pushed. */
export const computeScore = (stats: RunStats): number =>
  stats.wavesCleared * SCORE_PER_WAVE +
  stats.heroesSlain * SCORE_PER_HERO_SLAIN +
  stats.regionsConquered * SCORE_PER_REGION;

// --- INPUT VALIDATION ---

/** True for a non-negative whole number (hand slots, offers, uids). */
/** A Mile Marker pick is one of its three drafted slots. */
const isDraftPick = (value: unknown): value is DraftPick => value === 0 || value === 1 || value === 2;
const isIndex = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0;

/** Most picks one action may carry (no card needs more; caps junk input). */
const MAX_TARGET_PICKS = 10;

/** True for a missing pick list, or a short list of uids. */
const isPickList = (value: unknown): boolean =>
  value === undefined ||
  (Array.isArray(value) &&
    value.length <= MAX_TARGET_PICKS &&
    value.every(isIndex));

/** Type guard for one logged action arriving from the network. */
/** The level sync to log when the profile is ahead of this run, or nothing. */
export function profileLevelSync(state: RunState, totals: ProfileLevelTotals): RunAction | undefined {
  const action: RunAction = { type: 'syncLevel', wins: totals.wins, xpStartWins: totals.xpStartWins, bonusXp: totals.bonusXp };
  return runReducer(state, action) === state ? undefined : action;
}

export const isRunAction = (value: unknown): value is RunAction => {
  if (typeof value !== 'object' || value === null || !('type' in value))
    return false;
  switch (value.type) {
    case 'townWish': return 'amount' in value && isWellOffering(value.amount);
    case 'shrineChoice': return 'choice' in value && (value.choice === 'explore' || value.choice === 'bless');
    case 'shrineOffering': return 'blessing' in value && !!shrineOfferingBlessing(value.blessing) && 'tier' in value && !!shrineOfferingTier(value.tier);
    case 'capacityQuest':
    case 'envyQuestVisit':
    case 'redTrailVisit': return 'accept' in value && typeof value.accept === 'boolean';
    case 'starterDeck': return (!('favorStarter' in value) || value.favorStarter === true) && 'name' in value && isStarterName(value.name) && 'cards' in value && (knownStarter(value.name,value.cards) || isRankedDailyDeckShape(value.cards));
    case 'setTraitNode':
      return 'trait' in value && isTrait(value.trait) && 'node' in value &&
        isTraitNode(value.node) && 'owned' in value && typeof value.owned === 'boolean';
    case 'setTraitPathRank': return 'trait' in value && isTrait(value.trait) && 'path' in value && isTraitPath(value.path) && 'rank' in value && isTraitRank(value.rank) && value.rank <= traitPathCap(value.trait, value.path);
    case 'setTraitRank': return 'trait' in value && isTrait(value.trait) && 'rank' in value && isTraitRank(value.rank);
    case 'skillPath': return 'pick' in value && isSkillPick(value.pick);
    case 'buySkill': return 'pick' in value && isSkillPick(value.pick) &&
      (!('currentProfilePrice' in value) || value.currentProfilePrice === true);
    case 'allocateTrait': return 'trait' in value && isTrait(value.trait);
    case 'equipItem': return 'slot' in value && (value.slot === 'ring' || value.slot === 'amulet') && (!('ringIndex' in value) || (value.slot === 'ring' && isRingIndex(value.ringIndex))) && 'itemId' in value && (typeof value.itemId === 'string' || value.itemId === null);
    case 'discardItem': return 'itemId' in value && typeof value.itemId === 'string';
    case 'saveTraits': return true;
    case 'respec': return 'target' in value && (value.target === 'traits' || value.target === 'skills');
    case 'firstWaveHome': return Object.keys(value).length === 1;
    case 'shortBattleTrials':
    case 'lastingRecycle':
    case 'runWideUses': return Object.keys(value).length === 1;
    case 'syncLevel': return 'wins' in value && isIndex(value.wins) && 'xpStartWins' in value && isIndex(value.xpStartWins) &&
      'bonusXp' in value && Number.isSafeInteger(value.bonusXp);
    case 'chooseRegion':
      return 'option' in value && isRegionChoice(value.option);
    case 'chooseStop':
      return 'option' in value && isIndex(value.option) &&
        (!('localBranches' in value) || value.localBranches === true) &&
        (!('approach' in value) || isAreaApproach(value.approach)) &&
        (!('hellArtifact' in value) || value.hellArtifact === undefined || isHellArtifact(value.hellArtifact)) &&
        (!('hellReroll' in value) || value.hellReroll === true);
    case 'golemIntercept':
    case 'disarmTrap':
      return 'uid' in value && isIndex(value.uid);
    case 'skipWait':
      return 'waitId' in value && typeof value.waitId === 'string' && /^\d{1,6}:\d{1,6}$/.test(value.waitId) &&
        (!('targetUid' in value) || value.targetUid === undefined || isIndex(value.targetUid));
    case 'playCard':
      return (
        'handIndex' in value &&
        'targetUid' in value &&
        isIndex(value.handIndex) &&
        (value.targetUid === SELF_TARGET_UID || isIndex(value.targetUid)) &&
        (value.targetUid === SELF_TARGET_UID
          ? (!('targetUids' in value) || value.targetUids === undefined ||
            (Array.isArray(value.targetUids) && value.targetUids.length === 1 && value.targetUids[0] === SELF_TARGET_UID))
          : isPickList('targetUids' in value ? value.targetUids : undefined)) &&
        (!('imbueIndex' in value) ||
          value.imbueIndex === undefined ||
          isIndex(value.imbueIndex))
      );
    case 'areaCamp':
        return 'choice' in value && (value.choice === 'explore' || value.choice === 'rest' || value.choice === 'continue') &&
            (!('room' in value) || (value.choice === 'explore' && isIndex(value.room))) &&
            (!('chooseReward' in value) || (value.choice === 'explore' && value.chooseReward === true)) &&
            (!('eventLibrary' in value) || (value.choice === 'explore' && value.eventLibrary === true &&
                'chooseReward' in value && value.chooseReward === true && 'room' in value && isIndex(value.room))) &&
            (!('shopMap' in value) || (value.shopMap === true && (value.choice === 'continue' || (value.choice === 'explore' && 'eventLibrary' in value && value.eventLibrary === true)))) &&
            (!('manualCurio' in value) || (value.manualCurio === true && value.choice === 'explore' && 'eventLibrary' in value && value.eventLibrary === true)) &&
            (!('manualShop' in value) || (value.manualShop === true && 'manualCurio' in value && value.manualCurio === true)) &&
            (!('currentShopStock' in value) || (value.currentShopStock === true && value.choice === 'explore' && 'shopMap' in value && value.shopMap === true)) &&
            (!('discountLimitedUses' in value) || (value.discountLimitedUses === true && 'currentShopStock' in value && value.currentShopStock === true)) &&
            (!('worldStock' in value) || (value.worldStock === true && value.choice === 'explore' && 'shopMap' in value && value.shopMap === true)) &&
            (!('curatedEvents' in value) || (value.curatedEvents === true && value.choice === 'explore' && 'eventLibrary' in value && value.eventLibrary === true)) &&
            (!('eventDraft' in value) || (value.eventDraft === true && 'curatedEvents' in value && value.curatedEvents === true)) &&
            (!('draftPick' in value) || (isDraftPick(value.draftPick) && 'eventDraft' in value && value.eventDraft === true));
    case 'restSite':
        return 'choice' in value && (!('finishVisit' in value) || (value.choice === 'stash' && value.finishVisit === true)) && (!('curatedEvents' in value) || (value.curatedEvents === true && value.choice === 'explore')) && (value.choice === 'stash'
            ? 'indices' in value && Array.isArray(value.indices) && value.indices.length > 0 && value.indices.length <= MAX_STASH_CAPACITY * 2 && value.indices.every(isIndex)
            : value.choice === 'rest' || value.choice === 'explore' || value.choice === 'continue' || value.choice === 'drink' || value.choice === 'takeCard' || value.choice === 'leaveCard' || value.choice === 'takeItem' || value.choice === 'leaveItem');
    case 'curioAlbumTransfer': return isCurioAlbumTransferAction(value);
    case 'storyCurioChoice':
      return 'choice' in value && (value.choice === 0 || value.choice === 1 || value.choice === 2 || value.choice === 'leave' || value.choice === 'continue' || value.choice === 'takeRiskCard' || value.choice === 'startCups') &&
        (!('confirmSkillReshape' in value) || (typeof value.choice === 'number' && isIndex(value.confirmSkillReshape) &&
          value.confirmSkillReshape > 0 && !('confirmRetreat' in value) && !('deckCopies' in value) &&
          !('offeredCard' in value) && !('curioEquipmentCopy' in value) && !('curioEquipmentOfferIndex' in value) &&
          !('curioRewardClass' in value) && !('curioImbueIndex' in value))) &&
        (!('confirmRetreat' in value) || (typeof value.choice === 'number' && value.confirmRetreat === true &&
          !('deckCopies' in value) && !('curioImbueIndex' in value) && !('curioEquipmentCopy' in value) &&
          !('offeredCard' in value) && !('curioRewardClass' in value) && !('curioEquipmentOfferIndex' in value))) &&
        (!('curioImbueIndex' in value) || (typeof value.choice === 'number' && isIndex(value.curioImbueIndex) &&
          'deckCopies' in value && Array.isArray(value.deckCopies) && value.deckCopies.length === 2 &&
          !('curioEquipmentCopy' in value) && !('offeredCard' in value) && !('curioRewardClass' in value) && !('curioEquipmentOfferIndex' in value))) &&
        (!('curioEquipmentCopy' in value) || (typeof value.choice === 'number' && typeof value.curioEquipmentCopy === 'string' && value.curioEquipmentCopy.length > 0 && value.curioEquipmentCopy.length <= 100 && !('deckCopies' in value) && !('offeredCard' in value) && !('curioEquipmentOfferIndex' in value) && !('curioRewardClass' in value))) &&
        (!('curioRewardClass' in value) || (typeof value.choice === 'number' && isStarterName(value.curioRewardClass) &&
          !('deckCopies' in value) && !('offeredCard' in value) && !('curioEquipmentOfferIndex' in value))) &&
        (!('offeredCard' in value) || (typeof value.choice === 'number' && isCardId(value.offeredCard))) &&
        (!('curioEquipmentOfferIndex' in value) || (typeof value.choice === 'number' &&
          (value.curioEquipmentOfferIndex === 0 || value.curioEquipmentOfferIndex === 1 || value.curioEquipmentOfferIndex === 2) && !('deckCopies' in value) && !('offeredCard' in value))) &&
        (!('deckCopies' in value) || (typeof value.choice === 'number' && Array.isArray(value.deckCopies) &&
          value.deckCopies.length > 0 && value.deckCopies.length <= 5 && value.deckCopies.every(copy =>
            copy && typeof copy === 'object' && isIndex(copy.index) && isCardId(copy.card))));
    case 'shinigamiChoice':
      return 'choice' in value && (value.choice === 'handApple' || value.choice === 'steal' || value.choice === 'leave' || value.choice === 'continue');
    case 'matchGirlChoice':
      return 'choice' in value && (value.choice === 'follow' || value.choice === 'stop' || value.choice === 'hold' || value.choice === 'steal' || value.choice === 'take' || value.choice === 'seal' || value.choice === 'dismiss');
    case 'roomReward':
      return 'take' in value && typeof value.take === 'boolean';
    case 'mindStoneChoice':
      return 'choice' in value && isMindStoneChoice(value.choice);
    case 'nextBattleWave':
    case 'finishSealing':
      return true;
    case 'battleRespite':
      return 'choice' in value && (value.choice === 'rest' || value.choice === 'explore' || value.choice === 'fight' || value.choice === 'borrow' || value.choice === 'pandora');
    case 'acceptDailyPandora':
      return true;
    case 'takeBorrowedPower':
      return 'index' in value && isIndex(value.index) && value.index < 3 &&
        (!('targets' in value) || (Array.isArray(value.targets) && value.targets.length <= 3 && value.targets.every(isIndex)));
    case 'closeBorrowedPowers':
      return true;
    case 'dailyEventChoice':
      return 'choice' in value && (value.choice === 'leave' || value.choice === 'continue' || (isIndex(value.choice) && value.choice < 3));
    case 'move':
      return 'move' in value && isMovementId(value.move);
    case 'endTurn':
    case 'charge':
    case 'backStep':
    case 'rerollReward':
    case 'abandon':
      return true;
    case 'pickCard':
      return (
        'offerIndex' in value &&
        (value.offerIndex === null || isIndex(value.offerIndex))
      );
    case 'blacksmithBack':
      return true;
    case 'blacksmithPath':
      return 'path' in value && (value.path === 'cards' || value.path === 'forge') &&
        (!('currentPrice' in value) || (value.path === 'forge' && value.currentPrice === true));
    case 'blacksmithForge':
    case 'applyImbueBox':
      // The reducer validates the exact deck copy and is not limited by shop shelf size.
      return 'index' in value && Number.isSafeInteger(value.index) && isIndex(value.index);
    case 'sinCurioBuy':
      return 'index' in value && isIndex(value.index) && value.index < ENVY_SHOP_SLOTS;
    case 'sinService':
      return 'service' in value && isSinServiceId(value.service) &&
        (!('index' in value) || value.index === undefined || isIndex(value.index)) &&
        (!('itemId' in value) || value.itemId === undefined || typeof value.itemId === 'string') &&
        (!('indices' in value) || value.indices === undefined || (Array.isArray(value.indices) && value.indices.length <= GLUTTONY_BITES.banquet && value.indices.every(isIndex)));
    case 'sinCurioExit':
      return true;
    case 'sealHexBox': return 'index' in value && isIndex(value.index);
    case 'greedChoice':
      return 'cardIndex' in value && (value.cardIndex === null || isIndex(value.cardIndex));
    case 'graveChoice':
      return (
        'choice' in value &&
        (value.choice === 'mourn' || value.choice === 'vow')
      );
    default:
      return false;
  }
};
