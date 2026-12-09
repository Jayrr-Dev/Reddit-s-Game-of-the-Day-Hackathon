import { TYRELL_SWORDSMAN_CONQUEST_VERSION } from './tyrell.ts';
import { ARTUS_LEO_WARDS_CONQUEST_VERSION, ARTUS_EARLY_LEO_CONQUEST_VERSION, ARTUS_MIDLINE_CONQUEST_VERSION, ARTUS_SUPPORT_CONQUEST_VERSION } from './artusSupport.ts';
import { REDUCED_RIO_DIVE_CONQUEST_VERSION } from './rioDive.ts';
import { RIO_TWIN_SKIES_SEALS_CONQUEST_VERSION, RIO_MIDLINE_PHASE_CONQUEST_VERSION, RIO_WATCHTOWER_CONQUEST_VERSION } from './rioAir.ts';
import { UNIFIED_ALOFT_CONQUEST_VERSION } from './unifiedAloft.ts';
import { RIO_THUNDERCRY_CONQUEST_VERSION } from './rioThundercry.ts';
import { LIGHTNING_ASPECT_CONQUEST_VERSION } from './lightningAspect.ts';
import { RIO_DIVE_CONQUEST_VERSION } from './rioDive.ts';
import { RIO_AIR_CONQUEST_VERSION, RIO_LINGERING_LIGHTNING_CONQUEST_VERSION } from './rioAir.ts';
import { RIO_CHARGE_APPROACH_CONQUEST_VERSION, RIO_DISTANT_OPENING_CONQUEST_VERSION, RIO_FRONTLINE_OPENING_CONQUEST_VERSION, RIO_MIDLINE_AIR_OPENING_CONQUEST_VERSION, RIO_GROUNDED_MIDLINE_FLIGHT_CONQUEST_VERSION } from './rioOpening.ts';
import { ARTURUS_ROYAL_GUARD, REVERED_SOVEREIGN_CONQUEST_VERSION } from './reveredSovereign.ts';
import { GUARD_EXPANSION_CONQUEST_VERSION } from './guardExpansionAvailability.ts';
import { SLOW_OFFICER_GROWTH_CONQUEST_VERSION, SLOW_TIER_GROWTH_CONQUEST_VERSION, STEADY_GROWTH_178_CONQUEST_VERSION } from '../constants/tierGrowth.ts';
import { VITAL_BOONS_CONQUEST_VERSION } from '../constants/vitalBoons.ts';
import { NEW_SIN_REROLL_CONQUEST_VERSION } from '../constants/hellReroll.ts';
import { NO_SIEGE_PULL_CONQUEST_VERSION } from './siegePullRules.ts';
export { NO_SIEGE_PULL_CONQUEST_VERSION } from './siegePullRules.ts';
import { GATE_SIEGE_CONQUEST_VERSION } from '../constants/cityObstacles.ts';
import { YULAEL_BOSS_ID, YULAEL_BLEED_CONQUEST_VERSION, YULAEL_CONCENTRATE_CONQUEST_VERSION, YULAEL_STRIKE_TUNING_CONQUEST_VERSION, YULAEL_LAST_STAND_CONQUEST_VERSION, YULAEL_SITE, YULAEL_CONQUEST_VERSION } from './angelknightYulael.ts';
import { WINTERFALL_BOSS_ID, WINTERFALL_SITE_KEY, WINTERFALL_STAG_CONQUEST_VERSION } from './winterfallStag.ts';
export { WINTERFALL_STAG_CONQUEST_VERSION } from './winterfallStag.ts';
import type { CardId } from './cards.ts';
import { isChampionStop, regionIndexOf, routeOptions, stopSeed, type Stop } from './kingdom.ts';
import { regionChoices, type RegionChoice } from './regionRoutes.ts';
import { campaignFieldLocation, stopLocation } from './routeLocation.ts';
import { nextInt, pickDistinct, pickOne } from './rng.ts';
import { APPROVED_ROSTER_CONQUEST_VERSION } from './approvedRosterVersion.ts';
import { pickRegionalScenario } from './regionalScenarios.ts';
import { CONQUEST_SCENARIOS } from './conquestScenarios.ts';
import { CHAMPION_IDS, LEGACY_REGIONAL_UNIT_IDS, type HeroId } from './heroes.ts';
import { STOPS_PER_REGION } from './rules.ts';
import { BATTLE_WAVES } from './battleTiers.ts';
import { MAP_VISITS_CONQUEST_VERSION, storyFightWaves } from './mapVisits.ts';
import { UNKNOWN_STOPS_CONQUEST_VERSION } from './unknownStops.ts';
import { BATTLE_TRIALS_CONQUEST_VERSION, CITY_TRIALS_CONQUEST_VERSION, SIEGE_COMMAND_CONQUEST_VERSION, SIEGE_ENGINE_CONQUEST_VERSION, type BattleTrial } from '../constants/battleTrials.ts';
import { approachTrialBattle, approachTrialOf, capitalEliteOf } from './battleTrials.ts';
import { CAPITAL_ELITES_CONQUEST_VERSION, CAPITAL_EXTRA_ELITES, CAPITAL_MAX_WAVE_UNITS } from '../constants/capitalElites.ts';
import { CITY_OBSTACLES_CONQUEST_VERSION } from '../constants/cityObstacles.ts';
import { withCityObstacles } from './obstacles.ts';
import { cityStreetBattle, cityStreetKinds, grassBuildingsOf, isExpandedBossCity, withGateBuildings } from './bossCity.ts';
import { CITY_GATE_BUILDINGS_CONQUEST_VERSION } from '../constants/bossCity.ts';
import { GODLY_CITY_CONQUEST_VERSION } from '../constants/godlyCity.ts';
import { WALL_BREACH_GARRISON_CONQUEST_VERSION } from '../constants/bossCity.ts';
export { WALL_BREACH_GARRISON_CONQUEST_VERSION };
import { HALF_SKILL_POINTS_CONQUEST_VERSION, regionBalanceOf, SLOW_LEVELING_CONQUEST_VERSION } from './regionBalance.ts';
import { buildSecretBattles, makeSecretSite } from './secretEncounters.ts';
import { GILDED_BOSS_MIGHT } from './gildedBossMight.ts';
import { GLACIER_MARCH_BALANCE_VERSION } from './glacierMarchBalance.ts';
import { VEILED_WILDS_BALANCE_VERSION } from './veiledWildsBalance.ts';
import { tunedBossMight, tunedRegionFor } from './regionalEncounterBalance.ts';
import { isLaterBalanceVersion, type LaterBalanceVersion } from './laterRegionBalance.ts';
export { LATEST_REGION_BALANCE_VERSION } from './laterRegionBalance.ts';
export { VEILED_WILDS_BALANCE_VERSION } from './veiledWildsBalance.ts';
export { GLACIER_MARCH_BALANCE_VERSION } from './glacierMarchBalance.ts';
export { BATTLE_WAVES, battleTierName } from './battleTiers.ts';

export const CONQUEST_VERSION = 4;
export const LOCAL_CURIO_CONQUEST_VERSION = 5;
export const LOCAL_BRANCH_CONQUEST_VERSION = 6;
export const LOCAL_ROUTE_CONQUEST_VERSION = 7;
export const LOCAL_TACTICS_CONQUEST_VERSION = 8;
export const LOCAL_VILLAGE_CONQUEST_VERSION = 9;
export const VAULT_CACHE_CONQUEST_VERSION = 10;
export const OUTDOOR_ROUTE_CONQUEST_VERSION = 11;
export const ELEMENTAL_HIT_CONQUEST_VERSION = 12;
export { MAP_VISITS_CONQUEST_VERSION } from './mapVisits.ts';
export const HELL_GIFTS_CONQUEST_VERSION = 14;
export const GREED_REWARDS_CONQUEST_VERSION = 15;
export const HELL_RELICS_CONQUEST_VERSION = 16;
export const HELL_DOUBLE_POOL_CONQUEST_VERSION = 17;
export const CLASS_SPOILS_CONQUEST_VERSION = 18;
export const CRIMSON_BLEED_CONQUEST_VERSION = 19;
export const HYBRID_FORMATION_CONQUEST_VERSION = 20;
export const MOMENTUM_STACK_CONQUEST_VERSION = 21;
export const REGIONAL_MOVES_CONQUEST_VERSION = 22;
export const LEGENDARY_GIFT_DRAW_CONQUEST_VERSION = REGIONAL_MOVES_CONQUEST_VERSION;
export const ENERGY_ACCURACY_CONQUEST_VERSION = 23;
export const BASE_UNIT_STATS_CONQUEST_VERSION = 24;
export const EVENT_RARITY_CONQUEST_VERSION = 25;
export const EMBER_HEART_CONQUEST_VERSION = 26;
export const RED_TRAIL_CONQUEST_VERSION = 27;
export const DAWNFIRE_PRIDE_CONQUEST_VERSION = 28;
export const GILTGATE_GRIFFON_CONQUEST_VERSION = 29;
export const VACANT_CITY_BOSSES_CONQUEST_VERSION = 30;
export const PRIDE_RUSH_CONQUEST_VERSION = 31;
export const ROAMING_SLOTH_CONQUEST_VERSION = 32;
export const TOME_SHOPS_CONQUEST_VERSION = 33;
export const HELL_RETURN_CONQUEST_VERSION = 34;
export const WORLD_CAPACITY_CONQUEST_VERSION = 35;
export const CAPACITY_GOALS_CONQUEST_VERSION = 36;
export const RUN_GEAR_QUEST_CONQUEST_VERSION = 37;
export const INN_DRINK_CONQUEST_VERSION = 38;
/** Drinks deliver a quest or a consolation reward in newly issued Story runs. */
export const GUARANTEED_INN_DRINK_CONQUEST_VERSION = 114;
export const BLACKSMITH_EVENT_CONQUEST_VERSION = 39;
export const HOLLOW_WATCH_CONQUEST_VERSION = 40;
export const MATCH_GIRL_CONQUEST_VERSION = 41;
export const BLACK_NOTE_CONQUEST_VERSION = 42;
export const CURIO_COOLDOWN_CONQUEST_VERSION = 43;
export const STORY_CURIOS_CONQUEST_VERSION = 44;
export const STORY_CURIO_PACT_CONQUEST_VERSION = 45;
export const GLACIER_MATCH_GIRL_CONQUEST_VERSION = 46;
export const MORAL_CURIOS_CONQUEST_VERSION = 47;
/** Curio fights and rising Curio odds (fight, roaming Sloth, event rarity). */
export const CURIO_AMBUSH_CONQUEST_VERSION = 48;
export const REGIONAL_SLATE_CONQUEST_VERSION = 49;
export const NEXT_REGIONAL_CURIOS_CONQUEST_VERSION = 50;
export const CURIO_DECK_WAGERS_CONQUEST_VERSION = 53;
export const PR_BATCH_CONQUEST_VERSION = 51;
/** Gilded Lowlands units and bosses raised to their power bands; older runs keep the old stats. */
export const GILDED_BANDS_CONQUEST_VERSION = 52;
export const STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION = 53;
export const STORY_POLISH_CONQUEST_VERSION = 53;
export const RANGE_DAMAGE_CONQUEST_VERSION = 54;
export const BOLT_RELOAD_CONQUEST_VERSION = 55;
export const SIX_CARD_DRAW_CONQUEST_VERSION = 56;
export const ENDURANCE_DRAW_CONQUEST_VERSION = 57;
export const ATTACK_BLEED_CONQUEST_VERSION = 58;
export const FROST_VULNERABILITY_CONQUEST_VERSION = 59;
export const FROST_SUMMONS_CONQUEST_VERSION = 60;
export const MAGIC_ICE_SUMMONS_CONQUEST_VERSION = 61;
export const ICE_SUMMON_HP_CONQUEST_VERSION = 62;
export const ENDURANCE_HAND_CONQUEST_VERSION = 63;
export const BALANCED_TRAITS_CONQUEST_VERSION = 64;
/** Arcane Charge, the reworked Magic set's big spells and Intelligence's flat Magic bonus. */
export const ARCANE_CHARGE_CONQUEST_VERSION = 65;
export const FILTERED_CURIO_REWARDS_CONQUEST_VERSION = STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION;
export const SIN_CARD_POOL_CONQUEST_VERSION = PR_BATCH_CONQUEST_VERSION;
export const RARE_PITY_CONQUEST_VERSION = PR_BATCH_CONQUEST_VERSION;
export const BATTLE_DROPS_CONQUEST_VERSION = PR_BATCH_CONQUEST_VERSION;
export const REGIONAL_SPOILS_CONQUEST_VERSION = ROAMING_SLOTH_CONQUEST_VERSION;
/** New runs inherit the full regional curve and receive the updated Kuromori event. */
export const COLOSSUS_CURIO_CONQUEST_VERSION = 74;
/** Every new wave opens on a fresh player turn, waits for End Turn after a mid-turn clear, and keeps sealed spells counting. */
export const WAVE_TURN_CONQUEST_VERSION = 75;
/** Strength's arms split into Blunt (left) and Sharp (right); Dexterity's into Arrow and Bolt. */
export const EDGE_ARMS_CONQUEST_VERSION = 76;
/** The main-path Curio near an area's end rolls a normal event instead of a fixed Card Cache; visits still count toward the Vault Key. */
export const ROLLED_MAIN_CURIO_CONQUEST_VERSION = 77;
/** Greed charges a toll to hold a card in Hell, and his door is a rare room event. */
export const GREED_TOLL_CONQUEST_VERSION = 78;
/** Every damage trait's arms are specific: Arrow/Bolt, Blunt/Sharp, Magic/Elemental, Status/Curse. */
export const SPECIFIC_ARMS_CONQUEST_VERSION = 79;
/** Legendary Sin card gifts roll a random drawback instead of always −1 Draw, and the Sins offer more Legendary cards. */
export const LEGENDARY_TOLL_CONQUEST_VERSION = 80;
export const KEMOR_QUEST_CONQUEST_VERSION = 81;
export const FIERY_CORRUPTION_CONQUEST_VERSION = 82;
/** Rest Site Explore never comes up empty: an ambush, an event, or a card or piece of equipment to take or leave. */
export const REST_FINDS_CONQUEST_VERSION = 83;
/** A fight's first wave starts in its best lines with no Arriving turn (Sam, 2026-12-06); later waves still arrive. */
export const FIRST_WAVE_HOME_CONQUEST_VERSION = 84;
/** Every side lane of a one-way outdoor map has a guard Skirmish, so each map row has a stop on every lane (Sam, 2026-12-06). */
export const EVEN_LANES_CONQUEST_VERSION = 85;
/** The straight middle path into the Rest Site (or the shared Curio) has its own guard Skirmish too (Sam, 2026-12-06). Unknown stops took 86, battle trials 87. */
export const DIRECT_LANE_CONQUEST_VERSION = 88;
/** Event boosts: big whole-run ones become named Curio Artifacts with art, modest ones last for the region (Sam, 2026-12-06). */
export const CURIO_ARTIFACTS_CONQUEST_VERSION = 89;
/** Rare Global Sin events: Gluttony eats a card for jewelry, Greed buys a card for Gold (Sam, 2026-12-06). */
export const SIN_CARD_TRADES_CONQUEST_VERSION = 90;
/** Uses count across the whole run and the last use destroys the copy for the run, not just the fight (Sam, 2026-12-06). */
export const RUN_WIDE_USES_CONQUEST_VERSION = 91;
/** Envy takes a card and lays a Curse: Death for a poor card, kinder families for finer ones (Sam, 2026-12-06). */
export const ENVY_CURSE_TRADE_CONQUEST_VERSION = 92;
/** Lust's shop adds a second shelf of status amulets (Sam, 2026-12-06). */
export const STATUS_AMULETS_CONQUEST_VERSION = 95;
export { UNKNOWN_STOPS_CONQUEST_VERSION } from './unknownStops.ts';
import { ROADSIDE_SINS_CONQUEST_VERSION } from './curioOdds.ts';
export { ROADSIDE_SINS_CONQUEST_VERSION };
export { GLUTTONY_COURSES_CONQUEST_VERSION, SIN_SERVICES_CONQUEST_VERSION } from '../constants/sinServices.ts';
import { GLUTTONY_COURSES_CONQUEST_VERSION, SIN_SERVICES_CONQUEST_VERSION } from '../constants/sinServices.ts';
export { RUN_LONG_TOLLS_CONQUEST_VERSION } from '../constants/runLongTolls.ts';
import { RUN_LONG_TOLLS_CONQUEST_VERSION } from '../constants/runLongTolls.ts';
export { PANDORA_DROPS_CONQUEST_VERSION } from '../constants/pandoraDrops.ts';
import { PANDORA_DROPS_CONQUEST_VERSION } from '../constants/pandoraDrops.ts';
import { FIRST_AREA_TRIALS_CONQUEST_VERSION, SHORT_GAUNTLET_CONQUEST_VERSION, SHORT_SIEGE_CONQUEST_VERSION, SIEGE_BALLISTA_FINALE_CONQUEST_VERSION } from '../constants/battleTrials.ts';
export { PAID_MOVES_CONQUEST_VERSION } from '../constants/paidMoves.ts';
import { PAID_MOVES_CONQUEST_VERSION } from '../constants/paidMoves.ts';
import { BOSS_CITY_CONQUEST_VERSION, type CityStreetKind } from '../constants/bossCity.ts';
export { BOSS_CITY_CONQUEST_VERSION };
export { CITY_OBSTACLES_CONQUEST_VERSION } from '../constants/cityObstacles.ts';
export { HALF_SKILL_POINTS_CONQUEST_VERSION, SLOW_LEVELING_CONQUEST_VERSION } from './regionBalance.ts';
import { HALF_DESTROY_QUESTS_CONQUEST_VERSION } from '../constants/halfDestroyQuests.ts';
import { SKIRMISH_SPOILS_CONQUEST_VERSION } from '../constants/skirmishSpoils.ts';
import { RANGER_REWORK_CONQUEST_VERSION, RANGER_SINGLE_ACTION_CONQUEST_VERSION, RANGER_SWIFT_RETURN_CONQUEST_VERSION } from '../constants/rangerRework.ts';
import { SIN_DECKSET_LEGENDARIES_CONQUEST_VERSION } from '../constants/sinDecksetLegendaries.ts';
import { RUN_REWARD_SEEDS_CONQUEST_VERSION } from '../constants/runRewardSeeds.ts';
import { REGION_MATCH_TOLL_CONQUEST_VERSION } from '../constants/regionMatchToll.ts';
export { REGION_MATCH_TOLL_CONQUEST_VERSION };
/** Full health at region arrival and tier-preserving boss card rerolls for new runs. */
export const REGION_ARRIVAL_HEAL_CONQUEST_VERSION = 130;
export const BOSS_CARD_REROLLS_CONQUEST_VERSION = REGION_ARRIVAL_HEAL_CONQUEST_VERSION;
import { TEN_CARD_STARTERS_CONQUEST_VERSION } from '../constants/tenCardStarters.ts';
export { TEN_CARD_STARTERS_CONQUEST_VERSION };
import { SLOW_RECOVERY_MAGE_CONQUEST_VERSION } from '../constants/slowRecoveryMage.ts';
export { SLOW_RECOVERY_MAGE_CONQUEST_VERSION };
import { VOLLEY_ARCHER_CONQUEST_VERSION } from '../constants/volleyArcher.ts';
export { VOLLEY_ARCHER_CONQUEST_VERSION };
import { DUELIST_FOOTWORK_CONQUEST_VERSION } from '../constants/duelistFootwork.ts';
export { DUELIST_FOOTWORK_CONQUEST_VERSION };
import { FORCE_PUSH_HEXER_CONQUEST_VERSION } from '../constants/forcePushHexer.ts';
export { FORCE_PUSH_HEXER_CONQUEST_VERSION };
import { DOUBLE_DAMAGE_CONQUEST_VERSION } from '../constants/doubleDamageMomentum.ts';
export { DOUBLE_DAMAGE_CONQUEST_VERSION };
import { KEEPSAKE_ALL_CONQUEST_VERSION } from '../constants/keepsakeAllCards.ts';
export { KEEPSAKE_ALL_CONQUEST_VERSION };
import { HELD_CONSUMABLES_CONQUEST_VERSION } from '../constants/heldConsumables.ts';
export { HELD_CONSUMABLES_CONQUEST_VERSION };
import { ANY_CARD_CHANNEL_CONQUEST_VERSION } from '../constants/anyCardChannel.ts';
export { ANY_CARD_CHANNEL_CONQUEST_VERSION };
import { SINGLE_CELL_UNITS_CONQUEST_VERSION } from '../constants/singleCellUnits.ts';
import { PALADIN_OFFICER_CONQUEST_VERSION } from '../constants/paladinOfficer.ts';
import { OFFICER_CURVE_CONQUEST_VERSION } from '../constants/officerCurve.ts';
export { OFFICER_CURVE_CONQUEST_VERSION, PALADIN_OFFICER_CONQUEST_VERSION, SINGLE_CELL_UNITS_CONQUEST_VERSION };
export { RUN_REWARD_SEEDS_CONQUEST_VERSION, SIN_DECKSET_LEGENDARIES_CONQUEST_VERSION };
export { HALF_DESTROY_QUESTS_CONQUEST_VERSION, RANGER_REWORK_CONQUEST_VERSION, SKIRMISH_SPOILS_CONQUEST_VERSION };
export { BATTLE_TRIALS_CONQUEST_VERSION, FIRST_AREA_TRIALS_CONQUEST_VERSION, CITY_TRIALS_CONQUEST_VERSION, SIEGE_COMMAND_CONQUEST_VERSION, SIEGE_ENGINE_CONQUEST_VERSION } from '../constants/battleTrials.ts';
/** Some siege attacks shove at Frontline. Older signed runs keep their original rotation effects. */
export const SIEGE_CLOSE_KNOCKBACK_CONQUEST_VERSION = 98;
/** v110 opts into the updated Armor and Iron Stag rules. */
export const ARMOR_BREAK_CONQUEST_VERSION = 110;
export const STAG_ARMOR_BREAK_CONQUEST_VERSION = 111;
export const ARMOR_THREE_QUARTERS_CONQUEST_VERSION = 112;
/** Keep rolled Curios unchanged in already-issued campaigns. */
export const CARD_COPY_CURIOS_CONQUEST_VERSION = 160;
/** Lasting Curio sacrifices are only applied on newly issued runs. */
export const CURIO_MAX_HP_COST_CONQUEST_VERSION = 161;
export const CURIO_LUCK_CONQUEST_VERSION = 162;
/** Sam (2026-12-08): every Sin shop shows at most 5 wares. */
export const FEWER_SIN_WARES_CONQUEST_VERSION = 163;
/** Sam (2026-12-08): the Dodge Roll skill gives Parry per Back Step instead of Invincible. */
export const PARRY_ROLL_CONQUEST_VERSION = 164;
/** Versioned balance tuning for five cards, including Chaos Barrage and Fang First. */
export const CARD_TUNING_CONQUEST_VERSION = 165;
export const SCYTHE_EBB_CONQUEST_VERSION = 166;
export const ANGEL_HEART_TUNING_CONQUEST_VERSION = 167;
export const WHISPERBLADE_TUNING_CONQUEST_VERSION = 168;
export const FOLLOW_UP_TUNING_CONQUEST_VERSION = 169;
export const BASH_LEVELS_CONQUEST_VERSION = 170;
export const THIN_CUT_TUNING_CONQUEST_VERSION = 171;
export const RUSH_NIGHTSHADE_CONQUEST_VERSION = 172;
export const VEILBREAKER_CONQUEST_VERSION = 173;
export const FORTIFY_CONQUEST_VERSION = 174;
export const LARGER_BACKPACK_CONQUEST_VERSION = 175;
export const OVERBURDEN_CONQUEST_VERSION = 176;
export const CAPSTONE_COST_CONQUEST_VERSION = 177;
export { GUARD_EXPANSION_CONQUEST_VERSION };
export { APPROVED_ROSTER_CONQUEST_VERSION };
import { ATTACK_SHOCK_CONQUEST_VERSION } from './movementShock.ts';
import { PARRY_DECAY_CONQUEST_VERSION } from './parryDecay.ts';

export type ConquestVersion = typeof SIEGE_BALLISTA_FINALE_CONQUEST_VERSION | typeof PARRY_DECAY_CONQUEST_VERSION | typeof ATTACK_SHOCK_CONQUEST_VERSION | typeof SHORT_SIEGE_CONQUEST_VERSION | typeof SHORT_GAUNTLET_CONQUEST_VERSION | typeof ARTUS_LEO_WARDS_CONQUEST_VERSION | typeof ARTUS_EARLY_LEO_CONQUEST_VERSION | typeof ARTUS_MIDLINE_CONQUEST_VERSION | typeof TYRELL_SWORDSMAN_CONQUEST_VERSION | typeof ARTUS_SUPPORT_CONQUEST_VERSION | typeof RIO_TWIN_SKIES_SEALS_CONQUEST_VERSION | typeof RIO_MIDLINE_PHASE_CONQUEST_VERSION | typeof REDUCED_RIO_DIVE_CONQUEST_VERSION | typeof RIO_WATCHTOWER_CONQUEST_VERSION | typeof UNIFIED_ALOFT_CONQUEST_VERSION | typeof RIO_LINGERING_LIGHTNING_CONQUEST_VERSION | typeof RIO_THUNDERCRY_CONQUEST_VERSION | typeof RIO_CHARGE_APPROACH_CONQUEST_VERSION | typeof LIGHTNING_ASPECT_CONQUEST_VERSION | typeof RIO_GROUNDED_MIDLINE_FLIGHT_CONQUEST_VERSION | typeof RIO_MIDLINE_AIR_OPENING_CONQUEST_VERSION | typeof REVERED_SOVEREIGN_CONQUEST_VERSION | typeof RIO_FRONTLINE_OPENING_CONQUEST_VERSION | typeof RIO_AIR_CONQUEST_VERSION | typeof RIO_DISTANT_OPENING_CONQUEST_VERSION | typeof RIO_DIVE_CONQUEST_VERSION | typeof GUARD_EXPANSION_CONQUEST_VERSION | typeof CAPSTONE_COST_CONQUEST_VERSION | typeof OVERBURDEN_CONQUEST_VERSION | typeof LARGER_BACKPACK_CONQUEST_VERSION | typeof FORTIFY_CONQUEST_VERSION | typeof VEILBREAKER_CONQUEST_VERSION | typeof RUSH_NIGHTSHADE_CONQUEST_VERSION | typeof THIN_CUT_TUNING_CONQUEST_VERSION | typeof BASH_LEVELS_CONQUEST_VERSION | typeof FOLLOW_UP_TUNING_CONQUEST_VERSION | typeof WHISPERBLADE_TUNING_CONQUEST_VERSION | typeof ANGEL_HEART_TUNING_CONQUEST_VERSION | typeof SCYTHE_EBB_CONQUEST_VERSION | typeof CARD_TUNING_CONQUEST_VERSION | typeof PARRY_ROLL_CONQUEST_VERSION | typeof FEWER_SIN_WARES_CONQUEST_VERSION | typeof CURIO_LUCK_CONQUEST_VERSION | typeof CURIO_MAX_HP_COST_CONQUEST_VERSION | typeof CARD_COPY_CURIOS_CONQUEST_VERSION | typeof CAPITAL_ELITES_CONQUEST_VERSION | typeof WALL_BREACH_GARRISON_CONQUEST_VERSION | typeof GODLY_CITY_CONQUEST_VERSION | typeof CITY_GATE_BUILDINGS_CONQUEST_VERSION | typeof RANGER_SWIFT_RETURN_CONQUEST_VERSION | typeof NEW_SIN_REROLL_CONQUEST_VERSION | typeof STEADY_GROWTH_178_CONQUEST_VERSION | typeof SLOW_OFFICER_GROWTH_CONQUEST_VERSION | typeof SLOW_TIER_GROWTH_CONQUEST_VERSION | typeof GATE_SIEGE_CONQUEST_VERSION | typeof VITAL_BOONS_CONQUEST_VERSION | typeof YULAEL_LAST_STAND_CONQUEST_VERSION | typeof YULAEL_STRIKE_TUNING_CONQUEST_VERSION | typeof YULAEL_CONCENTRATE_CONQUEST_VERSION | typeof YULAEL_BLEED_CONQUEST_VERSION | typeof OFFICER_CURVE_CONQUEST_VERSION | typeof PALADIN_OFFICER_CONQUEST_VERSION | typeof SINGLE_CELL_UNITS_CONQUEST_VERSION | typeof ANY_CARD_CHANNEL_CONQUEST_VERSION | typeof HELD_CONSUMABLES_CONQUEST_VERSION | typeof KEEPSAKE_ALL_CONQUEST_VERSION | typeof DOUBLE_DAMAGE_CONQUEST_VERSION | typeof FORCE_PUSH_HEXER_CONQUEST_VERSION | typeof DUELIST_FOOTWORK_CONQUEST_VERSION | typeof VOLLEY_ARCHER_CONQUEST_VERSION | typeof SLOW_RECOVERY_MAGE_CONQUEST_VERSION | typeof GLUTTONY_COURSES_CONQUEST_VERSION | typeof RANGER_SINGLE_ACTION_CONQUEST_VERSION | typeof TEN_CARD_STARTERS_CONQUEST_VERSION | typeof REGION_ARRIVAL_HEAL_CONQUEST_VERSION | typeof REGION_MATCH_TOLL_CONQUEST_VERSION | typeof RUN_REWARD_SEEDS_CONQUEST_VERSION | typeof SIN_DECKSET_LEGENDARIES_CONQUEST_VERSION | typeof RANGER_REWORK_CONQUEST_VERSION | typeof SKIRMISH_SPOILS_CONQUEST_VERSION | typeof HALF_DESTROY_QUESTS_CONQUEST_VERSION | typeof HALF_SKILL_POINTS_CONQUEST_VERSION | typeof PAID_MOVES_CONQUEST_VERSION | typeof BOSS_CITY_CONQUEST_VERSION | typeof SLOW_LEVELING_CONQUEST_VERSION | typeof FIRST_AREA_TRIALS_CONQUEST_VERSION | typeof RUN_LONG_TOLLS_CONQUEST_VERSION | typeof PANDORA_DROPS_CONQUEST_VERSION | typeof SIN_SERVICES_CONQUEST_VERSION | typeof ROADSIDE_SINS_CONQUEST_VERSION | typeof GUARANTEED_INN_DRINK_CONQUEST_VERSION | typeof YULAEL_CONQUEST_VERSION | typeof ARMOR_THREE_QUARTERS_CONQUEST_VERSION | typeof STAG_ARMOR_BREAK_CONQUEST_VERSION | typeof ARMOR_BREAK_CONQUEST_VERSION | typeof NO_SIEGE_PULL_CONQUEST_VERSION | typeof WINTERFALL_STAG_CONQUEST_VERSION | typeof APPROVED_ROSTER_CONQUEST_VERSION | typeof SIEGE_CLOSE_KNOCKBACK_CONQUEST_VERSION | typeof CITY_OBSTACLES_CONQUEST_VERSION | typeof CITY_TRIALS_CONQUEST_VERSION | typeof STATUS_AMULETS_CONQUEST_VERSION | typeof SIEGE_ENGINE_CONQUEST_VERSION | typeof SIEGE_COMMAND_CONQUEST_VERSION | typeof ENVY_CURSE_TRADE_CONQUEST_VERSION | typeof RUN_WIDE_USES_CONQUEST_VERSION | typeof SIN_CARD_TRADES_CONQUEST_VERSION | typeof CURIO_ARTIFACTS_CONQUEST_VERSION | typeof DIRECT_LANE_CONQUEST_VERSION | typeof BATTLE_TRIALS_CONQUEST_VERSION | typeof UNKNOWN_STOPS_CONQUEST_VERSION | typeof EVEN_LANES_CONQUEST_VERSION | typeof FIRST_WAVE_HOME_CONQUEST_VERSION | typeof REST_FINDS_CONQUEST_VERSION | typeof FIERY_CORRUPTION_CONQUEST_VERSION | typeof KEMOR_QUEST_CONQUEST_VERSION | typeof LEGENDARY_TOLL_CONQUEST_VERSION | typeof SPECIFIC_ARMS_CONQUEST_VERSION | typeof GREED_TOLL_CONQUEST_VERSION | typeof ROLLED_MAIN_CURIO_CONQUEST_VERSION | typeof EDGE_ARMS_CONQUEST_VERSION | typeof WAVE_TURN_CONQUEST_VERSION | typeof COLOSSUS_CURIO_CONQUEST_VERSION | LaterBalanceVersion | typeof VEILED_WILDS_BALANCE_VERSION | typeof GLACIER_MARCH_BALANCE_VERSION | typeof ARCANE_CHARGE_CONQUEST_VERSION | typeof BALANCED_TRAITS_CONQUEST_VERSION | typeof ENDURANCE_HAND_CONQUEST_VERSION | typeof GILDED_BANDS_CONQUEST_VERSION | typeof ICE_SUMMON_HP_CONQUEST_VERSION | typeof MAGIC_ICE_SUMMONS_CONQUEST_VERSION | typeof FROST_SUMMONS_CONQUEST_VERSION | typeof FROST_VULNERABILITY_CONQUEST_VERSION | typeof ATTACK_BLEED_CONQUEST_VERSION | typeof ENDURANCE_DRAW_CONQUEST_VERSION | typeof SIX_CARD_DRAW_CONQUEST_VERSION | typeof BOLT_RELOAD_CONQUEST_VERSION | typeof RANGE_DAMAGE_CONQUEST_VERSION | typeof STORY_POLISH_CONQUEST_VERSION | typeof STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION | typeof PR_BATCH_CONQUEST_VERSION | typeof NEXT_REGIONAL_CURIOS_CONQUEST_VERSION | typeof REGIONAL_SLATE_CONQUEST_VERSION | typeof CURIO_AMBUSH_CONQUEST_VERSION | typeof MORAL_CURIOS_CONQUEST_VERSION | typeof GLACIER_MATCH_GIRL_CONQUEST_VERSION | typeof STORY_CURIO_PACT_CONQUEST_VERSION | typeof STORY_CURIOS_CONQUEST_VERSION | typeof CURIO_COOLDOWN_CONQUEST_VERSION | typeof BLACK_NOTE_CONQUEST_VERSION | typeof MATCH_GIRL_CONQUEST_VERSION | typeof HOLLOW_WATCH_CONQUEST_VERSION | typeof BLACKSMITH_EVENT_CONQUEST_VERSION | typeof INN_DRINK_CONQUEST_VERSION | typeof RUN_GEAR_QUEST_CONQUEST_VERSION | typeof CAPACITY_GOALS_CONQUEST_VERSION | typeof WORLD_CAPACITY_CONQUEST_VERSION | typeof HELL_RETURN_CONQUEST_VERSION | typeof TOME_SHOPS_CONQUEST_VERSION | typeof ROAMING_SLOTH_CONQUEST_VERSION | typeof PRIDE_RUSH_CONQUEST_VERSION | typeof VACANT_CITY_BOSSES_CONQUEST_VERSION | typeof GILTGATE_GRIFFON_CONQUEST_VERSION | typeof DAWNFIRE_PRIDE_CONQUEST_VERSION | typeof RED_TRAIL_CONQUEST_VERSION | typeof EMBER_HEART_CONQUEST_VERSION | typeof EVENT_RARITY_CONQUEST_VERSION | typeof BASE_UNIT_STATS_CONQUEST_VERSION | typeof ENERGY_ACCURACY_CONQUEST_VERSION | typeof REGIONAL_MOVES_CONQUEST_VERSION | typeof MOMENTUM_STACK_CONQUEST_VERSION | typeof HYBRID_FORMATION_CONQUEST_VERSION | typeof CRIMSON_BLEED_CONQUEST_VERSION | typeof CLASS_SPOILS_CONQUEST_VERSION | 1 | 2 | 3 | typeof CONQUEST_VERSION | typeof LOCAL_CURIO_CONQUEST_VERSION | typeof LOCAL_BRANCH_CONQUEST_VERSION | typeof LOCAL_ROUTE_CONQUEST_VERSION | typeof LOCAL_TACTICS_CONQUEST_VERSION | typeof LOCAL_VILLAGE_CONQUEST_VERSION | typeof VAULT_CACHE_CONQUEST_VERSION | typeof OUTDOOR_ROUTE_CONQUEST_VERSION | typeof ELEMENTAL_HIT_CONQUEST_VERSION | typeof MAP_VISITS_CONQUEST_VERSION | typeof HELL_GIFTS_CONQUEST_VERSION | typeof GREED_REWARDS_CONQUEST_VERSION | typeof HELL_RELICS_CONQUEST_VERSION | typeof HELL_DOUBLE_POOL_CONQUEST_VERSION;

/** Old issued runs retain their original encounter generation. */
export function isConquestVersion(value: unknown): value is ConquestVersion {
  return value === SIEGE_BALLISTA_FINALE_CONQUEST_VERSION || value === PARRY_DECAY_CONQUEST_VERSION || value === ATTACK_SHOCK_CONQUEST_VERSION || value === SHORT_SIEGE_CONQUEST_VERSION || value === SHORT_GAUNTLET_CONQUEST_VERSION || value === ARTUS_LEO_WARDS_CONQUEST_VERSION || value === ARTUS_EARLY_LEO_CONQUEST_VERSION || value === ARTUS_MIDLINE_CONQUEST_VERSION || value === TYRELL_SWORDSMAN_CONQUEST_VERSION || value === ARTUS_SUPPORT_CONQUEST_VERSION || value === RIO_TWIN_SKIES_SEALS_CONQUEST_VERSION || value === RIO_MIDLINE_PHASE_CONQUEST_VERSION || value === REDUCED_RIO_DIVE_CONQUEST_VERSION || value === RIO_WATCHTOWER_CONQUEST_VERSION || value === UNIFIED_ALOFT_CONQUEST_VERSION || value === RIO_LINGERING_LIGHTNING_CONQUEST_VERSION || value === RIO_THUNDERCRY_CONQUEST_VERSION || value === RIO_CHARGE_APPROACH_CONQUEST_VERSION || value === LIGHTNING_ASPECT_CONQUEST_VERSION || value === RIO_GROUNDED_MIDLINE_FLIGHT_CONQUEST_VERSION || value === RIO_MIDLINE_AIR_OPENING_CONQUEST_VERSION || value === REVERED_SOVEREIGN_CONQUEST_VERSION || value === RIO_FRONTLINE_OPENING_CONQUEST_VERSION || value === RIO_AIR_CONQUEST_VERSION || value === RIO_DISTANT_OPENING_CONQUEST_VERSION || value === RIO_DIVE_CONQUEST_VERSION || value === GUARD_EXPANSION_CONQUEST_VERSION || value === CAPSTONE_COST_CONQUEST_VERSION || value === OVERBURDEN_CONQUEST_VERSION || value === LARGER_BACKPACK_CONQUEST_VERSION || value === FORTIFY_CONQUEST_VERSION || value === VEILBREAKER_CONQUEST_VERSION || value === RUSH_NIGHTSHADE_CONQUEST_VERSION || value === THIN_CUT_TUNING_CONQUEST_VERSION || value === BASH_LEVELS_CONQUEST_VERSION || value === FOLLOW_UP_TUNING_CONQUEST_VERSION || value === WHISPERBLADE_TUNING_CONQUEST_VERSION || value === ANGEL_HEART_TUNING_CONQUEST_VERSION || value === SCYTHE_EBB_CONQUEST_VERSION || value === CARD_TUNING_CONQUEST_VERSION || value === PARRY_ROLL_CONQUEST_VERSION || value === FEWER_SIN_WARES_CONQUEST_VERSION || value === CURIO_LUCK_CONQUEST_VERSION || value === CURIO_MAX_HP_COST_CONQUEST_VERSION || value === CARD_COPY_CURIOS_CONQUEST_VERSION || value === CAPITAL_ELITES_CONQUEST_VERSION || value === WALL_BREACH_GARRISON_CONQUEST_VERSION || value === GODLY_CITY_CONQUEST_VERSION || value === CITY_GATE_BUILDINGS_CONQUEST_VERSION || value === RANGER_SWIFT_RETURN_CONQUEST_VERSION || value === NEW_SIN_REROLL_CONQUEST_VERSION || value === STEADY_GROWTH_178_CONQUEST_VERSION || value === SLOW_OFFICER_GROWTH_CONQUEST_VERSION || value === SLOW_TIER_GROWTH_CONQUEST_VERSION || value === GATE_SIEGE_CONQUEST_VERSION || value === VITAL_BOONS_CONQUEST_VERSION || value === YULAEL_LAST_STAND_CONQUEST_VERSION || value === YULAEL_STRIKE_TUNING_CONQUEST_VERSION || value === YULAEL_CONCENTRATE_CONQUEST_VERSION || value === YULAEL_BLEED_CONQUEST_VERSION || value === OFFICER_CURVE_CONQUEST_VERSION || value === PALADIN_OFFICER_CONQUEST_VERSION || value === SINGLE_CELL_UNITS_CONQUEST_VERSION || value === ANY_CARD_CHANNEL_CONQUEST_VERSION || value === HELD_CONSUMABLES_CONQUEST_VERSION || value === KEEPSAKE_ALL_CONQUEST_VERSION || value === DOUBLE_DAMAGE_CONQUEST_VERSION || value === FORCE_PUSH_HEXER_CONQUEST_VERSION || value === DUELIST_FOOTWORK_CONQUEST_VERSION || value === VOLLEY_ARCHER_CONQUEST_VERSION || value === SLOW_RECOVERY_MAGE_CONQUEST_VERSION || value === GLUTTONY_COURSES_CONQUEST_VERSION || value === RANGER_SINGLE_ACTION_CONQUEST_VERSION || value === TEN_CARD_STARTERS_CONQUEST_VERSION || value === REGION_ARRIVAL_HEAL_CONQUEST_VERSION || value === REGION_MATCH_TOLL_CONQUEST_VERSION || value === RUN_REWARD_SEEDS_CONQUEST_VERSION || value === SIN_DECKSET_LEGENDARIES_CONQUEST_VERSION || value === RANGER_REWORK_CONQUEST_VERSION || value === SKIRMISH_SPOILS_CONQUEST_VERSION || value === HALF_DESTROY_QUESTS_CONQUEST_VERSION || value === HALF_SKILL_POINTS_CONQUEST_VERSION || value === PAID_MOVES_CONQUEST_VERSION || value === BOSS_CITY_CONQUEST_VERSION || value === SLOW_LEVELING_CONQUEST_VERSION || value === FIRST_AREA_TRIALS_CONQUEST_VERSION || value === RUN_LONG_TOLLS_CONQUEST_VERSION || value === PANDORA_DROPS_CONQUEST_VERSION || value === SIN_SERVICES_CONQUEST_VERSION || value === ROADSIDE_SINS_CONQUEST_VERSION || value === GUARANTEED_INN_DRINK_CONQUEST_VERSION || value === YULAEL_CONQUEST_VERSION || value === ARMOR_THREE_QUARTERS_CONQUEST_VERSION || value === STAG_ARMOR_BREAK_CONQUEST_VERSION || value === ARMOR_BREAK_CONQUEST_VERSION || value === NO_SIEGE_PULL_CONQUEST_VERSION || value === WINTERFALL_STAG_CONQUEST_VERSION || value === APPROVED_ROSTER_CONQUEST_VERSION || value === SIEGE_CLOSE_KNOCKBACK_CONQUEST_VERSION || value === CITY_OBSTACLES_CONQUEST_VERSION || value === CITY_TRIALS_CONQUEST_VERSION || value === STATUS_AMULETS_CONQUEST_VERSION || value === SIEGE_ENGINE_CONQUEST_VERSION || value === SIEGE_COMMAND_CONQUEST_VERSION || value === ENVY_CURSE_TRADE_CONQUEST_VERSION || value === RUN_WIDE_USES_CONQUEST_VERSION || value === SIN_CARD_TRADES_CONQUEST_VERSION || value === CURIO_ARTIFACTS_CONQUEST_VERSION || value === DIRECT_LANE_CONQUEST_VERSION || value === BATTLE_TRIALS_CONQUEST_VERSION || value === UNKNOWN_STOPS_CONQUEST_VERSION || value === EVEN_LANES_CONQUEST_VERSION || value === FIRST_WAVE_HOME_CONQUEST_VERSION || value === REST_FINDS_CONQUEST_VERSION || value === FIERY_CORRUPTION_CONQUEST_VERSION || value === KEMOR_QUEST_CONQUEST_VERSION || value === LEGENDARY_TOLL_CONQUEST_VERSION || value === SPECIFIC_ARMS_CONQUEST_VERSION || value === GREED_TOLL_CONQUEST_VERSION || value === ROLLED_MAIN_CURIO_CONQUEST_VERSION || value === EDGE_ARMS_CONQUEST_VERSION || value === WAVE_TURN_CONQUEST_VERSION || value === COLOSSUS_CURIO_CONQUEST_VERSION || isLaterBalanceVersion(value) || value === VEILED_WILDS_BALANCE_VERSION || value === GLACIER_MARCH_BALANCE_VERSION || value === ARCANE_CHARGE_CONQUEST_VERSION || value === BALANCED_TRAITS_CONQUEST_VERSION || value === ENDURANCE_HAND_CONQUEST_VERSION || value === GILDED_BANDS_CONQUEST_VERSION || value === ICE_SUMMON_HP_CONQUEST_VERSION || value === MAGIC_ICE_SUMMONS_CONQUEST_VERSION || value === FROST_SUMMONS_CONQUEST_VERSION || value === FROST_VULNERABILITY_CONQUEST_VERSION || value === ATTACK_BLEED_CONQUEST_VERSION || value === ENDURANCE_DRAW_CONQUEST_VERSION || value === SIX_CARD_DRAW_CONQUEST_VERSION || value === BOLT_RELOAD_CONQUEST_VERSION || value === RANGE_DAMAGE_CONQUEST_VERSION || value === STORY_POLISH_CONQUEST_VERSION || value === STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION || value === PR_BATCH_CONQUEST_VERSION || value === NEXT_REGIONAL_CURIOS_CONQUEST_VERSION || value === REGIONAL_SLATE_CONQUEST_VERSION || value === CURIO_AMBUSH_CONQUEST_VERSION || value === MORAL_CURIOS_CONQUEST_VERSION || value === GLACIER_MATCH_GIRL_CONQUEST_VERSION || value === STORY_CURIO_PACT_CONQUEST_VERSION || value === STORY_CURIOS_CONQUEST_VERSION || value === CURIO_COOLDOWN_CONQUEST_VERSION || value === BLACK_NOTE_CONQUEST_VERSION || value === MATCH_GIRL_CONQUEST_VERSION || value === HOLLOW_WATCH_CONQUEST_VERSION || value === BLACKSMITH_EVENT_CONQUEST_VERSION || value === INN_DRINK_CONQUEST_VERSION || value === RUN_GEAR_QUEST_CONQUEST_VERSION || value === CAPACITY_GOALS_CONQUEST_VERSION || value === WORLD_CAPACITY_CONQUEST_VERSION || value === HELL_RETURN_CONQUEST_VERSION || value === TOME_SHOPS_CONQUEST_VERSION || value === ROAMING_SLOTH_CONQUEST_VERSION || value === PRIDE_RUSH_CONQUEST_VERSION || value === VACANT_CITY_BOSSES_CONQUEST_VERSION || value === GILTGATE_GRIFFON_CONQUEST_VERSION || value === DAWNFIRE_PRIDE_CONQUEST_VERSION || value === RED_TRAIL_CONQUEST_VERSION || value === EMBER_HEART_CONQUEST_VERSION || value === EVENT_RARITY_CONQUEST_VERSION || value === BASE_UNIT_STATS_CONQUEST_VERSION || value === ENERGY_ACCURACY_CONQUEST_VERSION || value === REGIONAL_MOVES_CONQUEST_VERSION || value === MOMENTUM_STACK_CONQUEST_VERSION || value === HYBRID_FORMATION_CONQUEST_VERSION || value === CRIMSON_BLEED_CONQUEST_VERSION || value === CLASS_SPOILS_CONQUEST_VERSION || value === 1 || value === 2 || value === 3 || value === CONQUEST_VERSION || value === LOCAL_CURIO_CONQUEST_VERSION || value === LOCAL_BRANCH_CONQUEST_VERSION || value === LOCAL_ROUTE_CONQUEST_VERSION || value === LOCAL_TACTICS_CONQUEST_VERSION || value === LOCAL_VILLAGE_CONQUEST_VERSION || value === VAULT_CACHE_CONQUEST_VERSION || value === OUTDOOR_ROUTE_CONQUEST_VERSION || value === ELEMENTAL_HIT_CONQUEST_VERSION || value === MAP_VISITS_CONQUEST_VERSION || value === HELL_GIFTS_CONQUEST_VERSION || value === GREED_REWARDS_CONQUEST_VERSION || value === HELL_RELICS_CONQUEST_VERSION || value === HELL_DOUBLE_POOL_CONQUEST_VERSION;
}
// --- LATEST ISSUED RULES ---
/** One source of truth for the rules a new Story run gets, on Reddit and in the local preview. Bump it with each new version. */
export const LATEST_CONQUEST_VERSION = SIEGE_BALLISTA_FINALE_CONQUEST_VERSION;
export { VITAL_BOONS_CONQUEST_VERSION };
const LOCAL_RUN_PREFIX = 'local-tactics-v';
/** Local preview run ids carry the version they were issued, so a restart replays them under the same rules. */
export const localRunId = (version: ConquestVersion, uuid: string): string => LOCAL_RUN_PREFIX + version + ':' + uuid;
/** The issued version of a local run from v74 on; older ids return undefined and use the preview's prefix list. */
export function issuedLocalRunVersion(runId: string): ConquestVersion | undefined {
  const version = Number(new RegExp('^' + LOCAL_RUN_PREFIX + '(\\d+):').exec(runId)?.[1]);
  return isConquestVersion(version) && version >= COLOSSUS_CURIO_CONQUEST_VERSION ? version : undefined;
}
export const PURGATORY_ARENA_TITLE = 'The End of the World';
export const PURGATORY_ARENA_LORE = 'Ash lies undisturbed beyond the gate. The road is still visible beneath it.';
export const MAX_WAVE_SIZE = 6;
export const REST_FRACTION = 0.25;

/** Campaign wave packs scale more gently than the old endless-run hordes. */
export const conquestMightAt = (stop: number) =>
  1 + regionIndexOf(stop) * 0.13 + ((stop - 1) % STOPS_PER_REGION) * 0.025;

export const GRANDANGEL_BOSSES = [
  'grandangelCambiel', 'grandangelGeonosis', 'grandangelRaziel',
  'cervielSword', 'zadkielOfDominations', 'grandangelCherubiel',
] as const satisfies readonly HeroId[];

export const ARCHANGEL_BOSSES = [
  'archangelUriel', 'archangelZeruel', 'archangelMikhael',
] as const satisfies readonly HeroId[];

export const LOCATION_BOSSES = ['grandGriffon', 'holyKing', 'twinAxeKnight', 'holyDragon', 'mageBorneAstra', 'mageBorneAzula', 'lightLordMori'] as const satisfies readonly HeroId[];
export const AREA_BOSSES = ['tempestWyrm', 'fulgurDragonknight'] as const satisfies readonly HeroId[];

export const CAMPAIGN_LENGTH = GRANDANGEL_BOSSES.length + ARCHANGEL_BOSSES.length;
export const STORY_GRANDANGELS = [...GRANDANGEL_BOSSES, 'lightLordMori', 'grandangelSariel', 'grandangelApollyon'] as const;
export const STORY_ARCHANGELS = ['archangelUriel', 'archangelMikhael'] as const;
export const campaignRegionBoss = (index: number, version: ConquestVersion = CONQUEST_VERSION): HeroId =>
  version >= STORY_POLISH_CONQUEST_VERSION && index === 7 ? 'lightLordMori'
    : [...GRANDANGEL_BOSSES, ...ARCHANGEL_BOSSES][index] ?? ARCHANGEL_BOSSES.at(-1)!;
export const isCampaignArchangelRegion = (index: number, version: ConquestVersion = CONQUEST_VERSION): boolean =>
  ARCHANGEL_BOSSES.some(boss => boss === campaignRegionBoss(index, version));
export const isLastRegion = (stop: number) => regionIndexOf(stop) === CAMPAIGN_LENGTH - 1;

export type AreaSite = { name: string; map: string; flavour: string; kind: 'field' | 'depths' | 'city' | 'capital' | 'dragon' | 'secret'; dragon?: HeroId; cityBoss?: HeroId; guardianMight?: number; secretBoss?: HeroId; secretLocked?: boolean };
/** homeRows (parallel to heroIds) pins a unit's home line: 'back' = Midline, 'horizon' = Backline. */
export type Wave = { name: string; heroIds: readonly HeroId[]; might?: number; homeRows?: readonly (HomeRow | undefined)[] };
/** A line a wave can pin a defender to (the Frontline needs no pin). */
export type HomeRow = 'back' | 'horizon';
export type AreaBattle = { waves: readonly Wave[]; finish: 'elite' | 'location-boss' | 'region-boss' | 'dragon-boss' | 'endless-boss' | 'secret-boss'; rooms: number; secrets: number; villageStage?: 'approach' | 'patrol'; trial?: BattleTrial; street?: CityStreetKind; /** An open-field fight before a long city's gates. */ grassland?: true;
  /** Service room numbers (Inn, Blacksmith, Shop) that stand in for this fight's Curio rooms, in lane order. */
  buildings?: readonly number[] };

/** The two routes at each tier each lead to their own capital city. */
const CAPITAL_NAMES = [
  ['Crowncross', 'Crowncross'],
  ['Crownwatch', 'Floodspire'],
  ['Vesperhold', 'Briar Crown'],
  ['Ironseat', 'Hollow Crown'],
  ['The Argent Seat', 'Cinderwall'],
  ['High Crown', 'Ashkeep'],
  ['Dawnspire', 'Sunfall'],
  ['Eclipse Court', 'Moonspire'],
  ['Heaven\'s Gate', 'The Last Citadel'],
] as const;
const CAMPAIGN_CAPITAL_MAPS = [
  'City Square', 'Castle Gates', 'Elven Forest', 'Royal Court', 'Throne Hall',
  'Ancient Ruins', 'Desert Palace', 'Dragon Roost', 'Fallen City',
] as const;
const CAPITAL_MAPS = ['City Square', 'Castle Gates', 'Royal Court', 'Throne Hall', 'Fallen City'] as const;
const CITY_MAPS = new Set<string>(['City Square', 'Fallen City', 'Castle Gates', 'Royal Court', 'Throne Hall']);
const DEPTH_MAPS = new Set<string>(['Dungeon', 'Mines', 'Cave', 'Ancient Ruins', 'Ice Cave', 'Dwarf Forge Hall']);

type AreaLayout = readonly { rooms: number; secrets: number }[];
const LAYOUTS = {
  field: [{ rooms: 1, secrets: 0 }],
  depths: [{ rooms: 2, secrets: 1 }, { rooms: 2, secrets: 1 }],
  city: [{ rooms: 2, secrets: 0 }, { rooms: 3, secrets: 1 }],
  capital: [{ rooms: 2, secrets: 1 }, { rooms: 2, secrets: 0 }],
  dragon: [{ rooms: 2, secrets: 1 }],
  secret: [{ rooms: 0, secrets: 0 }, { rooms: 0, secrets: 0 }],
} as const satisfies Record<AreaSite['kind'], AreaLayout>;

/** Reveals the fixed size of a site, not the contents of its secrets. */
export function areaCounts(site: AreaSite) {
  const layout = LAYOUTS[site.kind];
  return { battles: layout.length, rooms: layout.reduce((count, battle) => count + battle.rooms, 0) };
}

/** The Daily city's final boss region (any campaign region), the same for every player on the post. */
export const dailyBossRegion = (dailyKey: string): number => nextInt(stopSeed(dailyKey, 'ranked-daily-boss-v1', 0), CAMPAIGN_LENGTH)[0];

/** The region whose boss this is, or undefined for any other unit (Daily scaling uses the boss's home region). */
export function campaignBossHome(id: HeroId, version: ConquestVersion = CONQUEST_VERSION): number | undefined {
  const home = Array.from({ length: CAMPAIGN_LENGTH }, (_, index) => index).find(index => campaignRegionBoss(index, version) === id);
  return home;
}

/** A city's guardian is different from the region boss in the capital. */
function regionBossWave(index: number, version: ConquestVersion): Wave {
  const boss = campaignRegionBoss(index, version);
  const polishedMori = index === 7 && version >= STORY_POLISH_CONQUEST_VERSION;
  return {
    name: isCampaignArchangelRegion(index, version) ? 'Final Boss' : 'Region Boss',
    heroIds: polishedMori ? [boss, 'wingedLancer', 'wingedArcher'] : [boss],
    might: polishedMori ? 5.65 : version >= 4 ? (index === 0 && version < GILDED_BANDS_CONQUEST_VERSION ? GILDED_BOSS_MIGHT.grandangelCambiel.issued : regionBalanceOf(index).bossMight) : index < GRANDANGEL_BOSSES.length ? 0.42 + index * 0.11 : 1,
  };
}

const DRAGON_SITES = [
  { name: 'Eye of the Tempest', map: 'Mountain Pass', dragon: 'tempestWyrm' },
  { name: 'The Thunder Eyrie', map: 'Volcanic Pass', dragon: 'fulgurDragonknight' },
] as const;

/** Rare side routes never replace the capital or its region boss. */
function dragonSite(key: string, stop: number): AreaSite | undefined {
  const region = regionIndexOf(stop);
  if (region < 3 || (stop - 1) % STOPS_PER_REGION !== 2) return undefined;
  const [roll, next] = nextInt(stopSeed(key, 'dragon-site', stop), 100);
  if (roll >= 35) return undefined;
  return { ...pickOne(next, DRAGON_SITES)[0], kind: 'dragon', flavour: 'An optional battle against a dragon. The road to the capital remains open.' };
}

type GuardedCity = { name: string; map: string; cityBoss: HeroId; might?: number };

/** Both roads meet a city guardian before the capital; the original right-hand cities stay in place. */
const BOSS_LOCATIONS = [
  [{ name: 'Giltgate', map: 'Castle Gates', cityBoss: 'twinAxeKnight' },
    { name: 'Basilica Ward', map: 'City Square', cityBoss: 'holyKing' }],
  [{ name: 'Frostwatch', map: 'Mountain Pass', cityBoss: 'mageBorneAstra' },
    { name: "Griffon's Watch", map: 'Deep Forest', cityBoss: 'grandGriffon' }],
  [{ name: 'Veilcross', map: 'Elven Forest', cityBoss: 'grandGriffon' },
    { name: 'The Sable Vault', map: 'Dungeon', cityBoss: 'mageBorneAzula' }],
  [{ name: 'Threebell Keep', map: 'Castle Gates', cityBoss: 'holyKing' },
    { name: "Khan's Bastion", map: 'Fallen City', cityBoss: 'twinAxeKnight' }],
  [{ name: 'Redstone Gate', map: 'Volcanic Pass', cityBoss: 'twinAxeKnight' },
    { name: 'The Astral Sanctum', map: 'Ancient Ruins', cityBoss: 'mageBorneAstra' }],
  [{ name: 'Starvault', map: 'Ancient Ruins', cityBoss: 'mageBorneAzula' },
    { name: 'Sunward City', map: 'City Square', cityBoss: 'holyDragon' }],
  [{ name: 'Embercrest', map: 'Dune Sea', cityBoss: 'holyDragon' },
    { name: 'Penitent Court', map: 'Royal Court', cityBoss: 'lightLordMori' }],
  [{ name: 'Vesper Gate', map: 'Fallen City', cityBoss: 'mageBorneAzula' },
    { name: 'Two-Sun Keep', map: 'Mountain Pass', cityBoss: 'holyDragon' }],
  [{ name: "Pilgrim's Crown", map: 'Mountain Pass', cityBoss: 'lightLordMori' },
    { name: 'High Vigil', map: 'Castle Gates', cityBoss: 'holyKing' }],
] as const satisfies readonly (readonly [GuardedCity, GuardedCity])[];

// Give players a lower-pressure city guardian before the early capital gauntlet.
const CAMPAIGN_GUARDED_CITIES = [
  [{ ...BOSS_LOCATIONS[0][0], might: 0.59 }, { ...BOSS_LOCATIONS[0][1], might: GILDED_BOSS_MIGHT.holyKing.issued }],
  [{ name: 'Frostwatch', map: 'Castle Gates', cityBoss: 'heroOfTheNorth', might: 1.34 },
    { ...BOSS_LOCATIONS[1][1], map: 'Mountain Pass', might: 0.77 }],
  [{ name: 'Veilcross', map: 'Elven Forest', cityBoss: 'elfQueen', might: 2.76 },
    { ...BOSS_LOCATIONS[2][1], might: 1.26 }],
  [{ name: 'The Reliquary', map: 'Cathedral Nave', cityBoss: 'abbess', might: 4.50 },
    { name: "Khan's Bastion", map: 'Royal Court', cityBoss: 'twinAxeKnight' }],
  [{ name: 'Redstone Gate', map: 'Dwarf Forge Hall', cityBoss: 'dwarfKing', might: 5.15 },
    { name: 'The Ashkeep', map: 'Volcanic Pass', cityBoss: 'mageBorneAstra' }],
  [{ ...BOSS_LOCATIONS[5][0], might: 4.42 },
    { name: 'The High Observatory', map: 'Starfall Plateau', cityBoss: 'lightLordMori', might: 2.45 }],
  [{ name: 'Embercrest', map: 'Dune Sea', cityBoss: 'heroOfTheSouth', might: 9.85 },
    { name: 'The Sun Court', map: 'Desert Palace', cityBoss: 'desertPrince', might: 8.50 }],
  [{ name: 'Vesper Gate', map: 'Dragon Roost', cityBoss: 'dragonRiderCaptain', might: 6.59 },
    { name: 'Two-Sun Keep', map: 'Mountain Pass', cityBoss: 'mageBorneAzula', might: 5.65 }],
  [{ ...BOSS_LOCATIONS[8][0], might: 3.95 }, BOSS_LOCATIONS[8][1]],
] as const satisfies readonly (readonly [GuardedCity, GuardedCity])[];

const STORY_SIDE_GUARDIANS = new Map<string, { id: HeroId; might: number }>([
  ['Two-Sun Keep', { id: 'archangelZeruel', might: .9 }],
  ["Pilgrim's Crown", { id: 'grandangelSariel', might: 4.2 }],
  ['High Vigil', { id: 'grandangelApollyon', might: 3.6 }],
]);
const VACANT_CITY_BOSS_SLOTS = new Set([WINTERFALL_SITE_KEY, 'Starvault', 'Two-Sun Keep', "Pilgrim's Crown", 'High Vigil']);

/** New routes converge at the capital. Legacy runs retain the old route roll. */
export function conquestStops(key: string, stop: number, region?: RegionChoice, version: ConquestVersion = CONQUEST_VERSION, includeSecret = false, secretCompleted = false): Stop[] {
  const index = regionIndexOf(stop);
  const dayStop = stop % STOPS_PER_REGION;
  const secret = version >= 4 && !secretCompleted && (dayStop === 3 || (includeSecret && (dayStop === 4 || dayStop === 0)))
    ? makeSecretSite(index, includeSecret, version >= DAWNFIRE_PRIDE_CONQUEST_VERSION) : undefined;
  const secretStop: Stop | undefined = secret && { kind: 'horde', heroIds: [], site: secret };
  if (isChampionStop(stop)) {
    const name = CAPITAL_NAMES[index]?.[region ?? 0] ?? 'The Last Citadel';
    const map = (version >= 4 ? CAMPAIGN_CAPITAL_MAPS[index] : undefined) ?? CAPITAL_MAPS[(index + (region ?? 0) * 2) % CAPITAL_MAPS.length]!;
    const capital: Stop = { kind: 'champion', heroIds: [...regionBossWave(index, version).heroIds],
      site: { name, map, flavour: 'Every road in this region ends at these gates.', kind: 'capital' } };
    return secretStop ? [capital, secretStop] : [capital];
  }
  const dragon = version < 4 ? dragonSite(key, stop) : undefined;
  const choices = routeOptions(key, stop).map((_, option): Stop => {
    if (option === 1 && dragon) return { kind: 'horde', heroIds: [], site: dragon };
    const location = version >= 4 ? campaignFieldLocation(stop, option, region) : stopLocation(stop, option, 'horde', region);
    const extraMaps = ['River Bridge', 'Castle Gates', 'City Square', 'Fallen City', 'Royal Court'];
    const lateMap = version < 4 && index >= 6 ? regionChoices(index, true)[region ?? 0].map : undefined;
    const hasGuardedCity = version >= 2 || (index < 7 && option === 1);
    const guardedCities: readonly (readonly [GuardedCity, GuardedCity])[] = version >= 4 ? CAMPAIGN_GUARDED_CITIES : BOSS_LOCATIONS;
    const bossSite = hasGuardedCity && dayStop === STOPS_PER_REGION - 1 ? guardedCities[index]?.[option] : undefined;
    if (bossSite) {
            const { might: issuedMight, cityBoss: scheduledBoss, ...place } = bossSite;
      const might = version >= GILDED_BANDS_CONQUEST_VERSION && scheduledBoss === 'holyKing' && index === 0
        ? GILDED_BOSS_MIGHT.holyKing.banded : issuedMight;
      const polished = version >= STORY_POLISH_CONQUEST_VERSION;
      const isWinterfall = version >= WINTERFALL_STAG_CONQUEST_VERSION && place.name === WINTERFALL_SITE_KEY;
      const isYulael = version >= YULAEL_CONQUEST_VERSION && place.name === YULAEL_SITE;
      const addedBoss: { id: HeroId; might: number } | undefined = isYulael ? { id: YULAEL_BOSS_ID, might: 1.6 } : isWinterfall ? { id: WINTERFALL_BOSS_ID, might: 1 } : polished ? STORY_SIDE_GUARDIANS.get(place.name) : undefined;
      const vacant = !addedBoss && ((version >= VACANT_CITY_BOSSES_CONQUEST_VERSION && VACANT_CITY_BOSS_SLOTS.has(place.name)) ||
        (polished && place.name === 'Penitent Court'));
      if (vacant) return { kind: 'horde', heroIds: [], site: { ...place, kind: 'city', flavour: 'The road runs through its gates.' } };
      const cityBoss = addedBoss?.id ?? (version >= GILTGATE_GRIFFON_CONQUEST_VERSION && index === 0 && option === 0
        ? 'grandGriffon' : scheduledBoss);
      const guardianMight = addedBoss?.might ?? might;
      return { kind: 'horde', heroIds: [], site: { ...place, cityBoss, kind: 'city',
        ...(guardianMight !== undefined && { guardianMight }), flavour: isWinterfall
          ? 'The Iron Stag holds the gates of Winterfall.' : isYulael ? 'The last oath of Starvault stands watch beneath the stars.' : 'A named guardian holds this location.' } };
    }
    const map = lateMap
      ? (option === 0 ? lateMap : extraMaps[(stop - 1) % extraMaps.length]!) : location.name;
    const kind = CITY_MAPS.has(map) ? 'city' : DEPTH_MAPS.has(map) ? 'depths' : 'field';
    return { kind: 'horde', heroIds: [], site: {
      name: map, map, kind, flavour: lateMap ? 'The capital lies beyond this road.' : location.flavour,
    } };
  });
  return secretStop ? [...choices, secretStop] : choices;
}

const AREA_APPROACHES = [CONQUEST_SCENARIOS.sideStreetAmbush, CONQUEST_SCENARIOS.tollWatch] as const;
export type AreaApproach = 0 | 1;
export const isAreaApproach = (value: unknown): value is AreaApproach => value === 0 || value === 1;
export const hasAreaApproaches = (site: AreaSite) => site.kind === 'capital' || (site.kind === 'city' && !!site.cityBoss);
export const areaApproaches = (site: AreaSite) => hasAreaApproaches(site) ? AREA_APPROACHES : [];

/** Use base stats in ordinary Story waves, retaining bespoke boss finales and legacy replays. */
export function storyWaveMight(battle: AreaBattle, wave: number, stop: number, version?: ConquestVersion): number {
  if ((version ?? 0) >= BASE_UNIT_STATS_CONQUEST_VERSION && battle.finish !== 'endless-boss'
      && (battle.finish === 'elite' || wave < battle.waves.length - 1)) return 1;
  return battle.waves[wave]?.might ?? conquestMightAt(stop);
}

function tunedBossWaves(region: number, version: ConquestVersion, battles: AreaBattle[]): AreaBattle[] {
  const tuning = tunedRegionFor(region, version);
  if (tuning === undefined) return battles;
  return battles.map(battle => {
    if (battle.finish !== 'region-boss' && battle.finish !== 'location-boss' && battle.finish !== 'secret-boss' && battle.finish !== 'dragon-boss') return battle;
    return { ...battle, waves: battle.waves.map((wave, index) => {
      const id = wave.heroIds[0];
      const might = id && index === battle.waves.length - 1 ? tunedBossMight(tuning, id) : undefined;
      return might === undefined ? wave : { ...wave, might };
    }) };
  });
}

/** Builds a site's ordered sequence once; all its battles use the same map. */
export function buildAreaBattles(site: AreaSite, dailyKey: string, stop: number, option: number, version: ConquestVersion = CONQUEST_VERSION, approach?: AreaApproach, playerLevel?: number, dailyCity = false): AreaBattle[] {
  const index = regionIndexOf(stop);
  if (dailyCity && site.kind === 'capital' && version >= STORY_POLISH_CONQUEST_VERSION) return buildDailyCityBattles(site, dailyKey, stop, option, version, approach);
  if (version >= 4 && site.kind === 'secret') return tunedBossWaves(index, version, buildSecretBattles(index, version >= DAWNFIRE_PRIDE_CONQUEST_VERSION, version < GILDED_BANDS_CONQUEST_VERSION));
  if (version >= 4) {
    if (version >= STORY_POLISH_CONQUEST_VERSION) {
      // BOSS CITIES (v121): grassy approach, City Gate, two street fights, then the boss.
      if (isExpandedBossCity(site, stop, version)) return buildBossCityBattles(site, dailyKey, stop, option, version, approach);
      const battles = tunedBossWaves(index, version, buildShortStoryBattles(site, dailyKey, stop, option, version, approach));
      // CITY OBSTACLES (v97): Walls, Gates and Blockages stand only in city fights.
      return site.kind === 'city' && version >= CITY_OBSTACLES_CONQUEST_VERSION
        ? battles.map((battle, battleIndex) => withCityObstacles(battle, stopSeed(dailyKey, 'city-obstacles:' + site.name + ':' + option + ':' + battleIndex + ':' + (approach ?? -1), stop), index))
        : battles;
    }
    const battles = buildRegionalBattles(site, dailyKey, stop, option, version, approach, playerLevel);
    const opening = battles[0];
    if (version >= LOCAL_VILLAGE_CONQUEST_VERSION && site.kind === 'field' && /village|hamlet/i.test(site.map)
      && !site.dragon && battles.length === 1 && opening && opening.waves.length >= 2) {
      // Make the existing groups separate encounters without adding extra waves to an early area.
      const split = Math.max(1, Math.floor(opening.waves.length / 2));
      return [
        { ...opening, villageStage: 'approach', waves: opening.waves.slice(0, split) },
        { ...opening, villageStage: 'patrol', waves: opening.waves.slice(split), rooms: 0, secrets: 0 },
      ];
    }
    return battles;
  }
  const seed = stopSeed(dailyKey, 'area:' + option + ':' + site.name, stop);
  const opening = site.kind === 'capital' ? CONQUEST_SCENARIOS.cityGarrison
    : site.kind === 'city' ? CONQUEST_SCENARIOS.gateWatch
    : site.kind === 'depths' ? CONQUEST_SCENARIOS.cryptWardens
    : stop <= 2 ? CONQUEST_SCENARIOS.roadPatrol
    : pickOne(seed, [CONQUEST_SCENARIOS.tollWatch, CONQUEST_SCENARIOS.sideStreetAmbush, CONQUEST_SCENARIOS.woodlineSkirmish])[0];
  return LAYOUTS[site.kind].map((layout, battle) => {
    if (battle === 0 && approach !== undefined && hasAreaApproaches(site)) {
      const wave = AREA_APPROACHES[approach];
      return { ...layout, finish: 'elite', waves: [{ ...wave, might: conquestMightAt(stop) * .68 }] };
    }
    const cityBoss = site.kind === 'city' && battle === 1;
    const regionBoss = site.kind === 'capital' && battle === 1;
    const target = site.dragon || regionBoss ? BATTLE_WAVES.grand
      : site.kind === 'capital' || (cityBoss && site.cityBoss) ? BATTLE_WAVES.regimental : BATTLE_WAVES.skirmish;
    const reinforce = (waves: Wave[]) => version >= 3
      ? fillBattleWaves(waves, stopSeed(dailyKey, 'reinforcements:' + option + ':' + site.name + ':' + battle, stop), stop, target)
      : waves;
    if (site.dragon) return { ...layout, finish: 'dragon-boss', waves: reinforce([{ name: 'Area Boss', heroIds: [site.dragon], might: 0.7 + index * 0.06 }]) };
    const elite = CHAMPION_IDS[(index + battle + (site.kind === 'depths' ? 2 : 0) + option) % CHAMPION_IDS.length]!;
    const finale: Wave = regionBoss ? regionBossWave(index, version)
      : cityBoss && site.cityBoss ? { name: 'City Boss', heroIds: site.cityBoss === 'lightLordMori' ? [site.cityBoss, 'paladin', 'hornedSentinel'] : [site.cityBoss], might: site.cityBoss === 'grandGriffon' ? 0.55 : 0.8 + index * 0.04 }
      : { name: 'Officer', heroIds: [elite], might: (stop <= 2 ? 0.52 : 0.82) + index * 0.12 };
    const reinforcement = site.kind === 'capital' ? (index >= 2 ? CONQUEST_SCENARIOS.capitalVanguard : CONQUEST_SCENARIOS.cityGarrison)
      : site.kind === 'depths' ? CONQUEST_SCENARIOS.undercroftGuard : CONQUEST_SCENARIOS.bridgeRetinue;
    const waves: Wave[] = [battle === 0 ? opening : reinforcement];
    if (regionBoss && index >= 3) waves.push(index === 4 ? CONQUEST_SCENARIOS.siegeLine : index % 2 ? CONQUEST_SCENARIOS.assassinPatrol : CONQUEST_SCENARIOS.veteranEscort);
    if (index >= 2 && battle === 0 && site.kind !== 'field') waves.push(CONQUEST_SCENARIOS.veteranEscort);
    waves.push(finale);
    return { ...layout, waves: reinforce(waves), finish: regionBoss ? 'region-boss' : cityBoss && site.cityBoss ? 'location-boss' : 'elite' };
  });
}

/** Use varied reinforcement rotations before the authored finale, not after the boss. */
function fillBattleWaves(waves: Wave[], seed: number, stop: number, target: number): Wave[] {
  const missing = target - waves.length;
  if (missing <= 0) return waves;
  const small = [CONQUEST_SCENARIOS.roadPatrol, CONQUEST_SCENARIOS.tollWatch,
    CONQUEST_SCENARIOS.sideStreetAmbush, CONQUEST_SCENARIOS.woodlineSkirmish, CONQUEST_SCENARIOS.gateWatch];
  const pool = stop <= 5 ? small : [...small, CONQUEST_SCENARIOS.cryptWardens,
    CONQUEST_SCENARIOS.bridgeRetinue, CONQUEST_SCENARIOS.cityGarrison,
    CONQUEST_SCENARIOS.undercroftGuard, CONQUEST_SCENARIOS.veteranEscort,
    CONQUEST_SCENARIOS.assassinPatrol, CONQUEST_SCENARIOS.capitalVanguard, CONQUEST_SCENARIOS.siegeLine];
  const candidates = pool.filter(wave => !waves.some(existing => existing.name === wave.name));
  const rotated = pickDistinct(seed, candidates, candidates.length)[0];
  const extras = Array.from({ length: missing }, (_, index): Wave => {
    const wave = rotated[index % rotated.length]!;
    const progress = (index + 1) / missing;
    // Reinforcements wear the player down without outscaling the authored boss.
    const might = stop <= 5 ? 0.38 + 0.16 * progress : conquestMightAt(stop) * (0.46 + 0.30 * progress);
    return { ...wave, might };
  });
  return [...waves.slice(0, -1), ...extras, waves.at(-1)!];
}


type RegionalRole = 'tank' | 'fighter' | 'assassin' | 'ranged' | 'mage' | 'support';
type WaveLineup = { name: string; roles: readonly RegionalRole[] };

const EARLY_LINEUPS: readonly WaveLineup[] = [
  { name: 'Road Patrol', roles: ['fighter'] },
  { name: 'Guard Detail', roles: ['tank'] },
  { name: 'Renegade', roles: ['assassin'] },
  { name: 'Lookout', roles: ['ranged'] },
  { name: 'First Watch', roles: ['fighter', 'tank'] },
];

export const REGIONAL_LINEUPS: readonly WaveLineup[] = [
  { name: 'Shield Line', roles: ['tank', 'tank', 'fighter'] },
  { name: 'Side Street Ambush', roles: ['fighter', 'assassin'] },
  { name: 'Toll Watch', roles: ['tank', 'ranged'] },
  { name: 'Spellguard', roles: ['tank', 'mage'] },
  { name: 'Rearguard', roles: ['fighter', 'ranged', 'support'] },
  { name: 'Crypt Wardens', roles: ['tank', 'assassin', 'mage'] },
  { name: 'Ranged Retinue', roles: ['tank', 'ranged', 'ranged'] },
  { name: 'Vanguard', roles: ['fighter', 'tank', 'mage', 'support'] },
  { name: 'Assassin Patrol', roles: ['assassin', 'assassin', 'ranged'] },
  { name: 'Company Guard', roles: ['tank', 'fighter', 'ranged', 'mage'] },
  { name: 'City Garrison', roles: ['tank', 'fighter', 'support', 'ranged', 'mage'] },
  { name: 'Bridge Retinue', roles: ['tank', 'fighter', 'assassin', 'ranged'] },
  { name: 'Captain’s Retinue', roles: ['fighter', 'tank', 'assassin', 'ranged', 'mage', 'support'] },
];

const FALLBACK_UNITS: Readonly<Record<RegionalRole, HeroId>> = {
  tank: 'shieldmaiden', fighter: 'squire', assassin: 'rogue', ranged: 'archer', mage: 'priest', support: 'bard',
};

const REGIONAL_HEAVY_UNITS = new Set<HeroId>([
  'mammothRider', 'ivoryWerewolf', 'wolfCentaur', 'templar', 'inquisitor', 'runesmith',
  'griffonKnight', 'archmage', 'sandStriderRider', 'wyvernRider',
]);

/** Draw each role from the region's own roster; keep classic grunts as a safety fallback. */
export function regionalWave(lineup: WaveLineup, index: number, seed: number, might: number): Wave {
  const roster: Readonly<Partial<Record<RegionalRole, readonly HeroId[]>>> | undefined = LEGACY_REGIONAL_UNIT_IDS[index];
  let rng = seed;
  const heroIds: HeroId[] = [];
  for (const role of lineup.roles) {
    const pool = roster?.[role]?.filter(id => id !== 'dwarfCannon' || !heroIds.includes(id));
    const [hero, next] = pickOne(rng, pool?.length ? pool : [FALLBACK_UNITS[role]]);
    rng = next;
    heroIds.push(hero);
  }
  return tunedRegionalWave(lineup.name, heroIds, might);
}

export function tunedRegionalWave(name: string, heroIds: readonly HeroId[], might: number): Wave {
  // Wider packs multiply effective HP and actions together. Keep the crowd, not the spike.
  const crowd = [1, 1, 1, .96, .86, .74, .62][heroIds.length] ?? .62;
  const heavy = heroIds.reduce((count, id) => count + Number(REGIONAL_HEAVY_UNITS.has(id)), 0);
  const composition = heroIds.includes('dwarfCannon') || heroIds.includes('apollyonSeraph') ? .73
    : heavy > 1 ? .78 : heavy === 1 ? .91 : 1;
  return { name, heroIds, might: Math.round(might * crowd * composition * 1000) / 1000 };
}

/** A side route contains one real scenario from its region's existing unit roster. */
export function buildBranchSkirmish(seed: number, stop: number, branch: number, tactics = false, cache = false): AreaBattle {
  const index = regionIndexOf(stop);
  const lateCache = tactics && cache && stop > 2 && (stop - 1) % STOPS_PER_REGION >= Math.floor(STOPS_PER_REGION / 2);
  const count = lateCache ? 3 : 2;
  const pool = REGIONAL_LINEUPS.filter(lineup => lineup.roles.length === count);
  const lineup = pool[(nextInt(seed, pool.length)[0] + branch) % pool.length]!;
  const authored = nextInt(seed + branch, 2)[0] ? pickRegionalScenario(index, seed + branch, lateCache ? 'standard' : 'skirmish', tactics) : undefined;
  const power = regionBalanceOf(index).scale * (lateCache ? .34 : .3);
  if (tactics && authored) return { finish: 'elite', rooms: 0, secrets: 0, waves: [tunedRegionalWave('Skirmish', authored.heroIds, power)] };
  const procedural = regionalWave(lineup, index, seed + branch, power);
  return { finish: 'elite', rooms: 0, secrets: 0,
    waves: [{ ...procedural, ...(authored && { heroIds: authored.heroIds }), name: 'Skirmish' }] };
}

/** V4 uses local lineups, retains one-way approaches, and preserves legacy plans above. */
function buildRegionalBattles(site: AreaSite, dailyKey: string, stop: number, option: number, version: ConquestVersion, approach?: AreaApproach, playerLevel?: number): AreaBattle[] {
  const index = regionIndexOf(stop);
  const { scale, arrival, challenge } = regionBalanceOf(index);
  const step = (stop - 1) % STOPS_PER_REGION;
  const warmup = stop <= 2;
  const progress = 0.4 + (0.6 * step) / (STOPS_PER_REGION - 1);
  const expectedLevel = arrival + Math.round((challenge - arrival) * step / (STOPS_PER_REGION - 1));
  // Keep historical formations for replay, but no longer adapt new runs to player level.
  const levelGap = version >= BASE_UNIT_STATS_CONQUEST_VERSION || playerLevel === undefined ? 0 : playerLevel - expectedLevel;
  const tactics = version >= LOCAL_TACTICS_CONQUEST_VERSION && !warmup
    && !site.cityBoss && !site.dragon && ['field', 'depths', 'city'].includes(site.kind);
  return LAYOUTS[site.kind].map((layout, battle) => {
    const seed = stopSeed(dailyKey, 'regional:' + option + ':' + site.name + ':' + battle, stop);
    if (battle === 0 && approach !== undefined && hasAreaApproaches(site)) {
      const lineup = REGIONAL_LINEUPS[approach + 1]!;
      return { ...layout, finish: 'elite', waves: [regionalWave(lineup, index, seed, scale * progress * .72)] };
    }
    const cityBoss = site.kind === 'city' && battle === 1 ? site.cityBoss : undefined;
    const regionBoss = site.kind === 'capital' && battle === 1;
    const target = site.dragon || regionBoss ? BATTLE_WAVES.grand
      : site.kind === 'capital' || cityBoss ? BATTLE_WAVES.regimental
      : version >= MAP_VISITS_CONQUEST_VERSION
        ? Math.max(/village|hamlet/i.test(site.map) ? 2 : 1,
          storyFightWaves(seed, site.kind === 'depths' && battle > 0 && index > 0 ? 'long'
            : (site.kind === 'depths' && battle > 0) || site.kind === 'city' ? 'medium' : 'short', warmup))
        : BATTLE_WAVES.skirmish;
    const pool = warmup ? EARLY_LINEUPS : REGIONAL_LINEUPS;
    const opening = warmup ? EARLY_LINEUPS[0]! : REGIONAL_LINEUPS[(site.kind === 'capital' ? 10 : site.kind === 'city' ? 0 : site.kind === 'depths' ? 5 : 2)]!;
    const [rotated] = pickDistinct(seed, pool.filter(row => row !== opening), pool.length - 1);
    const usedPresets = new Set<string>();
    const waves = Array.from({ length: target - 1 }, (_, i) => {
      const lineup = i === 0 ? opening : rotated[(i - 1) % rotated.length]!;
      const intensity = warmup ? 0.83 + i * 0.08 : 0.67 + 0.30 * i / Math.max(1, target - 2);
      const waveSeed = seed + i + 1;
      const power = scale * progress * intensity * (index === 2 ? .86 : 1);
      if (tactics && i > 0) {
        // A harder wave changes the formation, not the raw stats. Cap early or under-level waves
        // and save the extra attacker for the last reinforcement of stronger runs.
        const veteran = i === target - 2 && levelGap >= 4;
        const headcount = veteran ? 4 : Math.min(i === 1 || levelGap <= -4 ? 3 : 4, lineup.roles.length);
        const tier = headcount <= 2 ? 'skirmish' : headcount === 3 ? 'standard' : 'elite';
        const budget = power * (levelGap <= -4 ? .93 : 1);
        if (headcount >= 2 && nextInt(waveSeed + 52791, 100)[0] < 45) {
          const preset = pickRegionalScenario(index, waveSeed, tier, true, usedPresets);
          if (preset) {
            usedPresets.add(preset.id);
            return tunedRegionalWave(lineup.name, preset.heroIds, budget);
          }
        }
        const alternatives = REGIONAL_LINEUPS.filter(candidate => candidate.roles.length === headcount);
        const adjusted = headcount === lineup.roles.length ? lineup
          : { ...lineup, roles: pickOne(waveSeed, alternatives)[0].roles };
        return regionalWave(adjusted, index, waveSeed, budget);
      }
      const ordinary = !site.cityBoss && !site.dragon && ['field', 'depths', 'city'].includes(site.kind);
      // Keep the original arrival wave, and mix authored squads into later ordinary waves on new local runs.
      if (version >= LOCAL_ROUTE_CONQUEST_VERSION && ordinary && i > 0 && lineup.roles.length >= 2 && nextInt(waveSeed + 52791, 100)[0] < 45) {
        const preset = pickRegionalScenario(index, waveSeed, lineup.roles.length <= 2 ? 'skirmish' : lineup.roles.length === 3 ? 'standard' : 'elite');
        if (preset) return tunedRegionalWave(lineup.name, preset.heroIds, power);
      }
      return regionalWave(lineup, index, waveSeed, power);
    });
    const finale = regionBoss ? regionBossWave(index, version)
      : cityBoss ? {
        name: 'City Boss',
        heroIds: cityBoss === 'lightLordMori' ? [cityBoss, 'paladin', 'hornedSentinel'] : [cityBoss],
        might: site.guardianMight ?? scale * .9,
      } satisfies Wave
      : site.dragon ? { name: 'Area Boss', heroIds: [site.dragon], might: scale } satisfies Wave
      : warmup ? { name: 'Officer', heroIds: [CHAMPION_IDS[(option + battle) % CHAMPION_IDS.length]!], might: .52 }
      : regionalWave({ name: 'Officer’s Guard', roles: ['tank', 'fighter', 'support'] }, index, seed, scale * progress);
    return { ...layout, waves: [...waves, finale],
      finish: regionBoss ? 'region-boss' : cityBoss ? 'location-boss' : site.dragon ? 'dragon-boss' : 'elite' };
  });
}

/**
 * A v121 boss city: the usual entry route and boss from the short Story plan,
 * with the City Gate and two street fights (Wall Breach, Barricade) between them.
 * The approach is open grass outside the walls, so it never has city obstacles.
 */
function buildBossCityBattles(site: AreaSite, dailyKey: string, stop: number, option: number, version: ConquestVersion, approach?: AreaApproach): AreaBattle[] {
  const [opening, boss] = buildShortStoryBattles(site, dailyKey, stop, option, version, approach);
  const region = regionIndexOf(stop);
  const step = (stop - 1) % STOPS_PER_REGION;
  const power = regionBalanceOf(region).scale * (.55 + .35 * step / (STOPS_PER_REGION - 1));
  const used = new Set<string>();
  const streets = cityStreetKinds(dailyKey, stop, site.name).map((kind, index) => {
    const seed = stopSeed(dailyKey, 'boss-city-street:' + site.name + ':' + option + ':' + index, stop);
    const preset = pickRegionalScenario(region, seed, 'standard', true, used);
    if (preset) used.add(preset.id);
    const wave = preset ? tunedRegionalWave(preset.name, preset.heroIds, power) : regionalWave(REGIONAL_LINEUPS[index + 1]!, region, seed, power);
    const street = cityStreetBattle(kind, wave, region, version, seed + 7717);
    return kind === 'gate' ? withGateBuildings(street, dailyKey, stop, site.name, version) : street;
  });
  const capital = site.kind === 'capital' && version >= CAPITAL_ELITES_CONQUEST_VERSION;
  const fights = [opening!, ...streets].map((battle, index) => capital
    ? withCapitalElites(battle, region, version, stopSeed(dailyKey, 'capital-elites:' + site.name + ':' + option + ':' + index, stop))
    : battle);
  return tunedBossWaves(region, version, [...fights, boss!]);
}

// --- DAILY CITY (Sam, 2026-12-08) ---
/** Open-field fights between the approach and the gates of the Daily city. */
const DAILY_CITY_GRASS_FIGHTS = 2;
/** Street-plan copies: the Daily city is twice as long as a boss city. */
const DAILY_CITY_STREET_SETS = 2;

/**
 * The Daily Run's one expanded city, twice a boss city's length: the approach,
 * open grasslands, the guarded city's boss holding the gates, the City Gate,
 * two sets of streets, then the Region Boss. Enemy power is shrunk to
 * Region 1 when units spawn (rankedDailyRules.ts).
 */
function buildDailyCityBattles(site: AreaSite, dailyKey: string, stop: number, option: number, version: ConquestVersion, approach?: AreaApproach): AreaBattle[] {
  const city = buildBossCityBattles(site, dailyKey, stop, option, version, approach);
  const [opening, gate] = city;
  const regionBoss = city[city.length - 1]!;
  // Each street set reseeds the plan (a new option) so its fights differ.
  const inner = Array.from({ length: DAILY_CITY_STREET_SETS }, (_, set) =>
    (set === 0 ? city : buildBossCityBattles(site, dailyKey, stop, option + 1000 * set, version, approach))
      .filter(battle => battle.street !== undefined && battle.street !== 'gate')).flat();
  const grassBuildings = grassBuildingsOf(dailyKey, stop, site.name);
  const grass = Array.from({ length: DAILY_CITY_GRASS_FIGHTS }, (_, index): AreaBattle => {
    const field = buildShortStoryBattles(site, dailyKey, stop, option + 2000 + index, version, approach)[0]!;
    // Sam (2026-12-08): each grassland's first lane is a town building, open with no guard fight.
    return { ...field, finish: 'elite', grassland: true, rooms: 2, buildings: [grassBuildings[index % grassBuildings.length]!] };
  });
  const guarded = conquestStops(dailyKey, stop - 1, undefined, version).map(entry => entry.site).find(entry => entry?.cityBoss);
  const cityBoss = guarded && buildAreaBattles(guarded, dailyKey, stop - 1, 0, version).at(-1);
  // Sam (2026-12-08): the final boss can come from any region "to mix it up"; its wave keeps its home region's might.
  const finalBoss = { ...regionBoss, waves: [...regionBoss.waves.slice(0, -1), regionBossWave(dailyBossRegion(dailyKey), version)] };
  return [opening!, ...grass, ...(cityBoss ? [cityBoss] : []), gate!, ...inner, finalBoss];
}

/** v159 capitals (Sam): each non-boss fight's first wave gains Elites, up to the 6-unit cap. */
function withCapitalElites(battle: AreaBattle, region: number, version: ConquestVersion, seed: number): AreaBattle {
  const [first, ...rest] = battle.waves;
  if (!first) return battle;
  const room = Math.max(0, Math.min(CAPITAL_EXTRA_ELITES, CAPITAL_MAX_WAVE_UNITS - first.heroIds.length));
  if (!room) return battle;
  const elites = Array.from({ length: room }, (_, index) => capitalEliteOf(region, seed + 6151 * index, version >= APPROVED_ROSTER_CONQUEST_VERSION));
  // Pinned rows (Wall Breach) stay parallel to heroIds: new Elites take their natural row.
  const homeRows = first.homeRows && [...first.homeRows, ...elites.map(() => undefined)];
  return { ...battle, waves: [{ ...first, heroIds: [...first.heroIds, ...elites], ...(homeRows && { homeRows }) }, ...rest] };
}

/** Short, individually rewarded Story battles replace long reinforcement strings for new runs. */
function buildShortStoryBattles(site: AreaSite, dailyKey: string, stop: number, option: number, version: ConquestVersion, approach?: AreaApproach): AreaBattle[] {
  const region = regionIndexOf(stop);
  const step = (stop - 1) % STOPS_PER_REGION;
  const { scale } = regionBalanceOf(region);
  const power = scale * (.55 + .35 * step / (STOPS_PER_REGION - 1));
  const village = site.kind === 'field' && /village|hamlet/i.test(site.map);
  const original = LAYOUTS[site.kind];
  const extra = site.kind === 'field' && (village || stop > 2);
  const layouts = extra ? [original[0]!, { rooms: 0, secrets: 0 }] : original;
  const used = new Set<string>();
  return layouts.map((layout, index): AreaBattle => {
    if (site.kind === 'capital' && index === layouts.length - 1)
      return { ...layout, finish: 'region-boss', waves: [regionBossWave(region, version)] };
    if (site.cityBoss && index === layouts.length - 1) return { ...layout, finish: 'location-boss', waves: [{
      name: 'City Boss', heroIds: site.cityBoss === 'lightLordMori' ? [site.cityBoss, 'paladin', 'hornedSentinel']
        : site.cityBoss === 'holyKing' && version >= REVERED_SOVEREIGN_CONQUEST_VERSION && version < ARTUS_SUPPORT_CONQUEST_VERSION ? [...ARTURUS_ROYAL_GUARD] : [site.cityBoss],
      might: site.guardianMight ?? scale * .9,
    }] };
    if (site.dragon) return { ...layout, finish: 'dragon-boss', waves: [{ name: 'Area Boss', heroIds: [site.dragon], might: scale }] };
    const seed = stopSeed(dailyKey, 'short-story:' + site.name + ':' + option + ':' + index, stop);
    // CITY TRIALS (v96): a city entry route is a stronger Challenge, Gauntlet or Siege.
    const approachTrial = index === 0 && approach !== undefined && hasAreaApproaches(site) ? approachTrialOf(dailyKey, stop, site.name, approach, version) : undefined;
    if (approachTrial && approach !== undefined) return approachTrialBattle(approachTrial, dailyKey, stop, site.name, approach, version, layout);
    if (index === 0 && approach !== undefined && hasAreaApproaches(site))
      return { ...layout, finish: 'elite', waves: [regionalWave(REGIONAL_LINEUPS[approach + 1]!, region, seed, power * .75)] };
    const tier = stop <= 2 || (index === 0 && site.kind === 'field') ? 'skirmish'
      : (site.kind === 'capital' || (site.kind === 'depths' && index > 0 && step >= 2)) ? 'elite' : 'standard';
    const preset = pickRegionalScenario(region, seed, tier, true, used);
    if (preset) used.add(preset.id);
    const wave = preset ? tunedRegionalWave(preset.name, preset.heroIds, power)
      : regionalWave(REGIONAL_LINEUPS[index + 1]!, region, seed, power);
    // Later depths may have one reinforcement; outdoor patrols and bosses stay single-wave.
    const follow = site.kind === 'depths' && index > 0 && region > 0 && nextInt(seed + 131, 100)[0] < 40
      ? pickRegionalScenario(region, seed + 193, 'standard', true, used) : undefined;
    if (follow) used.add(follow.id);
    return { ...layout, finish: 'elite', waves: [wave, ...(follow ? [tunedRegionalWave(follow.name, follow.heroIds, power)] : [])],
      ...(village && { villageStage: index === 0 ? 'approach' : 'patrol' }), };
  });
}

export type RoomEvent = { title: string; detail: string; heal?: number; reward?: 'horde' | 'elite'; fixedCard?: CardId; scene?: 'frostbound-benny' | 'benny-in-the-well' | 'hollow-watch' | 'little-match-girl'; secret?: true; greed?: true; vaultKey?: true };

export const ROOM_EVENTS: readonly RoomEvent[] = [
  { title: 'Abandoned Infirmary', detail: 'A sealed flask survived the looting.', heal: 0.12 },
  { title: 'Quartermaster’s Cache', detail: 'The bottom of an old crate sounds hollow.', reward: 'horde' },
  { title: 'Cold Hearth', detail: 'The last occupants left in a hurry. Nothing remains but ash.' },
  { title: 'Forgotten Shrine', detail: 'The candles are still warm, though no one is here.', heal: 0.08 },
  { title: 'Marked Door', detail: 'Six names have been scratched away. A seventh was never written.' },
];

export const ROOM_SECRET_EVENTS: readonly RoomEvent[] = [
  { title: 'Hidden Reliquary', detail: 'A loose stone shifts beneath your fingers.', reward: 'elite', secret: true },
  { title: 'The Buried Spring', detail: 'The water beneath the floor is still warm.', heal: 0.25, secret: true },
];

export const VILLAGE_EVENTS: readonly RoomEvent[] = [
  { title: 'Wayside Inn', detail: 'A kettle ticks softly beside the cold hearth.', heal: 0.08 },
  { title: 'Blacksmith', detail: 'Something catches the light beneath the forge bellows.', reward: 'horde' },
  { title: 'Village Shrine', detail: 'Every candle bears the same name. Someone has scratched it off the altar.' },
];

/** The daily seed fixes room outcomes; revisiting or reloading cannot reroll them. */
// --- GREED DOOR ODDS ---
/** Percent chance an ordinary room holds Greed's door; v78 runs make it a rare find. */
const GREED_DOOR_PERCENT = 9;
const RARE_GREED_DOOR_PERCENT = 3;
export const greedDoorPercent = (version?: number) =>
  (version ?? 0) >= GREED_TOLL_CONQUEST_VERSION ? RARE_GREED_DOOR_PERCENT : GREED_DOOR_PERCENT;

export function areaRoomEvent(dailyKey: string, stop: number, site: AreaSite, battle: number, layout: AreaBattle, room: number, allowGreed: boolean, village = false, version?: number): RoomEvent {
  const building = village ? VILLAGE_EVENTS[room] : undefined;
  if (building) return building;
  const seed = stopSeed(dailyKey, 'room:' + site.name + ':' + battle, stop);
  const [secretStart] = nextInt(seed, layout.rooms);
  const roomSeed = stopSeed(dailyKey, 'room-event:' + site.name + ':' + battle + ':' + room, stop);
  if ((room - secretStart + layout.rooms) % layout.rooms < layout.secrets) return pickOne(roomSeed, ROOM_SECRET_EVENTS)[0];
  if (allowGreed && stop >= 3 && nextInt(roomSeed, 100)[0] < greedDoorPercent(version)) {
    return { title: 'A door into gold', detail: 'Greed waits on the other side.', greed: true };
  }
  return ROOM_EVENTS[nextInt(roomSeed, ROOM_EVENTS.length)[0]]!;
}
