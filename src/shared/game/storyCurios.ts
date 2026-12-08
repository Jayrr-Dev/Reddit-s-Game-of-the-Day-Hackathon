import { KEMOR_GATE_PREVIEW } from './storyCurioKemor.ts';
import { SIN_CARD_TRADE_CURIOS } from './storyCurioSinTrades.ts';
import type { SinCurioScene } from './sinCurios.ts';
import { CORRUPTED_KEY_CURIO, FIERY_CORRUPTION_CURIOS } from './storyCurioFieryCorruption.ts';
import { ROAD_BACKWARD_CURIO } from './storyCurioRoadBackward.ts';
import { FOURTH_GLOVE_CURIO } from './storyCurioFourthGlove.ts';
import { STRUCK_ONCE_TOO_OFTEN_CURIO } from './storyCurioStruckTooOften.ts';
import { UNPAID_CROSSING_CURIO, LEDGER_UNDER_WEIR_CURIO } from './storyCurioPellaCrossing.ts';
import { ICE_AND_POISON_CURIOS } from './storyCuriosIceAndPoison.ts';
import { LEDGE_RARE_CURIOS } from './storyCuriosLedgeRare.ts';
import { TOLL_AND_TRAIL_CURIOS } from './storyCuriosTollAndTrail.ts';
import { WOLF_AT_THE_WINDOW_CURIO } from './storyCurioWolfAtTheWindow.ts';
import { SEALED_CURIOS } from './storyCuriosSealedNext.ts';
import { STORY_CURIO_DODGE_MELEE_REWARDS } from './storyCuriosDodgeMeleeRewards.ts';
import { EVENT_RECOVERY_UTILITY_CURIOS } from './storyCuriosEventRecoveryUtility.ts';
import { STORY_CURIO_BLEED_BLUNT_REWARDS } from './storyCuriosBleedBluntRewards.ts';
import { RESONANT_RARE_CURIOS } from './storyCuriosResonantRare.ts';
import { ROOT_THAT_BORROWED_BONES } from './storyCurioSedgeSaint.ts';
import { OPTIONAL_HEALING_CURIOS } from './storyCuriosOptionalHealing.ts';
import { EVENT_TARGETED_UTILITY_CURIOS } from './storyCuriosEventTargetedUtility.ts';
import { EXPANDED_CARD_REWARD_CURIOS } from './storyCuriosExpandedCardRewards.ts';
import { EVENT_COMMON_UTILITY_CURIOS } from './storyCuriosEventCommonUtility.ts';
import { REGIONAL_REVEALED_CARD_CURIOS } from './storyCuriosRevealedCardNext.ts';
import { COMMON_WARMTH_CURIOS } from './storyCuriosCommonWarmth.ts';
import { REGIONAL_FILTERED_CARD_CURIOS } from './storyCuriosFilteredCardNext.ts';
import { ADDITIONAL_DECK_WAGER_CURIOS } from './storyCuriosAdditionalDeckWagers.ts';
import { DEBT_BENEATH_TOLL_CURIO } from './storyCurioDebtBeneathToll.ts';
import { FAULTLINE_CROWN_CURIO } from './storyCurioFaultlineCrown.ts';
import type { StoryCurioRelicId } from './storyCurioRelics.ts';
import { BROKEN_HALO_CURIO } from './storyCurioBrokenHalo.ts';
import { UNMARKED_DOOR_CURIO } from './storyCurioUnmarkedDoor.ts';
import { BRIDGE_BETWEEN_SHADOWS_CURIO } from './storyCurioBridgeBetweenShadows.ts';
import { PYRE_CURIO } from './storyCurioPyre.ts';
import { BLACK_AUCTION_CURIO } from './storyCurioBlackAuction.ts';
import { FALLING_STAR_CURIO } from './storyCurioFallingStar.ts';
import { STORY_CURIO_GROUP_1 } from './storyCuriosData1.ts';
import { STORY_CURIO_GROUP_2 } from './storyCuriosData2.ts';
import { STORY_CURIO_GROUP_3 } from './storyCuriosData3.ts';
import { STORY_CURIO_GROUP_4 } from './storyCuriosData4.ts';
import { STORY_CURIO_GROUP_5 } from './storyCuriosData5.ts';
import { MORAL_CURIOS } from './storyCuriosMoral.ts';
import { REGIONAL_SLATE_CURIOS } from './storyCuriosRegionalRollout.ts';
import { REGIONAL_COMMON_NEXT_CURIOS } from './storyCuriosRegionalCommonNext.ts';
import { REGIONAL_UNCOMMON_NEXT_CURIOS } from './storyCuriosRegionalUncommonNext.ts';
import { FILTERED_LOWLANDS_CURIOS, SEDGE_UNDER_GLASS } from './storyCuriosFilteredLowlands.ts';
import { DECK_WAGER_CURIOS } from './storyCuriosDeckWagers.ts';
import { DRAW_ORDER_CURIOS } from './storyCuriosDrawOrder.ts';
import { COMPOUND_RISK_CURIOS } from './storyCuriosCompoundRisk.ts';
import type { CurioRisk } from './storyCurioRisk.ts';
import { RARE_BRANCH_CURIOS } from './storyCuriosRareBranches.ts';
import { VITAL_BOON_CURIOS } from './storyCurioVitalBoons.ts';
import { MULTI_DECK_WAGER_CURIOS } from './storyCuriosMultiDeckWagers.ts';
import { LOCKKEEPERS_COIN, PALE_DEALERS_WHEEL_ID, THREE_CUPS } from './storyCurioLuck.ts';
import { CURIO_LUCK_CONQUEST_VERSION, CURIO_MAX_HP_COST_CONQUEST_VERSION } from './conquestAreas.ts';
import { CARD_COPY_CURIOS } from './storyCurioCardCopies.ts';
import { RARE_DECK_WAGER_CURIOS } from './storyCurioRareDeckWagers.ts';
import { ALBUM_CURIOS } from './storyCurioAlbumData.ts';
import type { CardId } from './cards.ts';
import { storyCurioOptionFlavor } from './storyCurioChoiceFlavor.ts';
import type { StoryCurioFilteredCardGroup } from './storyCurioCardRewards.ts';
import { STORY_CURIO_OPENING_TURN } from './storyCuriosOpeningTurn.ts';
import { COLD_EGG_WARM_NEST } from './storyCurioColdEggWarmNest.ts';
import { GILL_ALTAR_CURIO } from './storyCurioGillAltar.ts';
import { STORY_CURIO_CHAIN_ENTRIES, storyCurioChainStageEvent } from './storyCurioChains.ts';
import { STORY_CURIO_TIMED_WAVE } from './storyCuriosTimedWave.ts';
import { STORY_CURIO_TIMED_REWARDS_NEXT } from './storyCuriosTimedRewardsNext.ts';
import { STORY_CURIO_RANGED_ACCURACY_REWARDS } from './storyCuriosRangedAccuracyRewards.ts';
import { STORY_CURIO_MOVEMENT_REWARDS } from './storyCuriosMovementRewards.ts';
import { STORY_CURIO_LAST_SEED } from './storyCuriosPoisonRewards.ts';
import { REGIONAL_SIMPLE_NEXT_CURIOS } from './storyCuriosRegionalSimpleNext.ts';
import { REGIONAL_SIMPLE_BATCH2_CURIOS } from './storyCuriosRegionalSimpleBatch2.ts';
import { REGIONAL_SIMPLE_BATCH3_CURIOS } from './storyCuriosRegionalSimpleBatch3.ts';
import { REGIONAL_SIMPLE_BATCH4_CURIOS } from './storyCuriosRegionalSimpleBatch4.ts';
import { REGIONAL_SIMPLE_BATCH5_CURIOS } from './storyCuriosRegionalSimpleBatch5.ts';
import { REGIONAL_SIMPLE_BATCH6_CURIOS } from './storyCuriosRegionalSimpleBatch6.ts';
import { REGIONAL_NPC_NEXT_CURIOS } from './storyCuriosRegionalNpcNext.ts';
import type { StoryCurioChoiceDuration, StoryCurioModifierStat } from './storyCurioTimedModifiers.ts';
import type { StoryCurioArtifactId } from './storyCurioArtifacts.ts';
import { COLOSSUS_CURIO_CONQUEST_VERSION, FIERY_CORRUPTION_CONQUEST_VERSION, STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION, STORY_CURIO_PACT_CONQUEST_VERSION, type ConquestVersion } from './conquestAreas.ts';
import type { CurioWorldItemGrant } from './storyCurioWorldItems.ts';
import type { WorldCurseType } from './worldCurses.ts';
import type { EventRarity } from './eventRarity.ts';
import type { CAMPAIGN_REGION_NAMES } from './regionBalance.ts';

type CurioArt = 'snow' | 'forest' | 'highlands' | 'roadside' | 'starfall' | 'summit' | 'cathedral' | 'ruins' | 'dunes' | 'bridge';
import type { CurioEquipmentStake, CurioEquipmentSalvage, FixedCurioEquipment } from './storyCurioEquipment.ts';

export type CurioCost = { kind: 'gold'; amount: number } | { kind: 'maxHp'; amount: number } | { kind: 'hp'; amount: number; lethal?: true };
export type StoryCurioChoice = { label: string; detail: string; pellaReceipt?: 'grant' | 'consume'; ivenBottle?: 'grant' | 'consume'; equipmentStake?: CurioEquipmentStake; effect: CurioEquipmentSalvage | { kind: 'skillReshape' } | { kind: 'curioArtifact'; artifact: StoryCurioArtifactId } | { kind: 'cupPick' } | { kind: 'copyDeckCard' } | { kind: 'keepFive' } | { kind: 'mirrorRebirth' } | { kind: 'retreatForStash' } | { kind: 'albumTransfer'; count?: 3 } | { kind: 'offeringCard'; cards: readonly [CardId, CardId, CardId] } | { kind: 'holyRelicChoice' } | { kind: 'imbueTransfer' } | { kind: 'classPreference' } | { kind: 'none' } | CurioRisk | { kind: 'drawOrder'; max: 1 | 2 | 3; offered?: 3; nonStarter?: true } | { kind: 'rareRingOffer' } | { kind: 'pellaRingOffer' } | { kind: 'legendaryEquipmentOffer' } | { kind: 'randomLegendaryEquipment' } | { kind: 'gluttonyFeast' } | { kind: 'greedBuyout' } | { kind: 'envyCurse' } | { kind: 'colossusDuel' } | { kind: 'kemorDuel' } | { kind: 'corruptedKey' } | { kind: 'fixedEquipment'; id: FixedCurioEquipment } | { kind: 'runRelic'; relic: StoryCurioRelicId } | { kind: 'goldWager'; chance: number; gross: number; miss: string; missCurse?: WorldCurseType } | { kind: 'openingRush'; amount: number; turns: number } | { kind: 'openingGuard'; amount: number; fights: number; revive?: true } | { kind: 'lethalRevive' } | { kind: 'healFull' } | ({ kind: 'worldItem' } & CurioWorldItemGrant) | { kind: 'timedModifier'; stat: StoryCurioModifierStat; percent: number; duration: StoryCurioChoiceDuration } | { kind: 'card'; card: CardId } | { kind: 'utilityCard'; rarity: 'common' | 'uncommon' } | { kind: 'filteredCard'; group: StoryCurioFilteredCardGroup; hideIfUnavailable?: true } | { kind: 'tieredCard'; primary: StoryCurioFilteredCardGroup; fallback: StoryCurioFilteredCardGroup; primaryChance: number } | { kind: 'revealedCard'; group: StoryCurioFilteredCardGroup; offerCount: 1 | 2 | 3; classCompatible?: true; excludeWageredCards?: true } | { kind: 'heal' | 'gold' | 'bless'; amount: number }; outcome: string; destroyCopies?: { count: 1 | 2 | 3; minimum?: 1; eligibility: 'rareWeaponAttack' | 'skillNonBound' | 'nonstarterAttack' | 'expendableUtility' | 'commonPlusNonBound' | 'nonstarter' | 'nonstarterNonJudgement' | 'eligible' | 'epicPlus' | 'runOnly' | 'attackRunOnly' }; cost?: CurioCost; curseFamily?: WorldCurseType; hideIfNoWorldItemRoom?: true; hideWithoutCurse?: true; randomWorldCurse?: true };
/** Center only the UI group on the selected horizontal guide. Omit for center. */
export type StoryCurioUiPosition = 'left' | 'center' | 'right';
export type StoryCurioSpeaker = { name: string; opening?: string };
export type StoryCurio = { triggered?: true; /** A Sin hosts this event: their figure stands on the road instead of a painted plate. */ sin?: SinCurioScene; lastRegionIndex?: number; firstRegionIndex?: number; minimumRegionBossWins?: number; siteName?: string; siteMap?: string; artLighting?: 'dusk'; requiresPellaReceipt?: true; approach?: { map: string; regionStep: number }; outsideFinale?: true; uiPosition?: StoryCurioUiPosition; speaker?: StoryCurioSpeaker; id: string; title: string; rarity: EventRarity; art: CurioArt; description: string; since?: ConquestVersion; region?: typeof CAMPAIGN_REGION_NAMES[number]; choices: readonly [StoryCurioChoice] | readonly [StoryCurioChoice, StoryCurioChoice] | readonly [StoryCurioChoice, StoryCurioChoice, StoryCurioChoice] };
const rows = new Map<string, StoryCurio>();

/** Known stakes are public; outcomes appear after commitment. */
export const storyCurioCostText = (cost: CurioCost): string => cost.kind === 'maxHp'
  ? 'Lose ' + cost.amount + '% Max HP for the rest of this run.'
  : 'Spend ' + cost.amount + (cost.kind === 'gold' ? ' Gold.' : '% of max HP.' + (cost.lethal ? ' This can kill you.' : ''));

export function storyCurioChoiceDetail(choice: StoryCurioChoice, eventId?: string, showGoldCost = true) {
  const cost = showGoldCost || choice.cost?.kind !== 'gold' ? choice.cost : undefined;
  return [eventId ? storyCurioOptionFlavor(eventId, choice) : choice.detail, cost ? storyCurioCostText(cost) : ''].filter(Boolean).join(' ');
}

export const STORY_CURIO_LEAVE_DETAIL = 'Leave it as you found it.';

const CURSED_CHOICES: Readonly<Partial<Record<string, StoryCurioChoice>>> = {
  'curio-the-icebound-oath': {
    label: 'Swear the oath', detail: 'The ice clears a place for your reflection.',
    outcome: 'Your shadow kneels. You do not.', curseFamily: 'War', effect: { kind: 'bless', amount: 25 },
  },
  'curio-grave-orchard': {
    label: 'Feed the deepest root', detail: 'It straightens before you touch it.',
    outcome: 'The orchard exhales. One branch folds itself into the shape of a paw.', curseFamily: 'Death', effect: { kind: 'card', card: 'brambleFamiliar' },
  },
  'curio-the-red-doors-witness': {
    label: 'Scratch out the wings', detail: 'Your nail catches at the first feather.',
    outcome: 'The stone blanches. A hot line follows your nail across the door.', curseFamily: 'War', effect: { kind: 'card', card: 'crimsonSever' },
  },
  'curio-a-crown-for-the-mud': {
    label: 'Wear the little crown', detail: 'Its rim is wide enough for your shadow.',
    outcome: 'The mud takes a knee. Something heavy gathers at your feet.', curseFamily: 'Famine', effect: { kind: 'gold', amount: 68 },
  },
  'curio-moons-spare-key': {
    label: 'Lock away your shadow', detail: 'The key goes cold when you turn toward the light.',
    outcome: 'The key breaks. You hear it hit the floor on the other side.', curseFamily: 'War', effect: { kind: 'bless', amount: 25 },
  },
  'curio-the-empty-throne': {
    label: 'Claim the name beneath the seat', detail: 'The letters turn toward you one at a time.',
    outcome: 'The frost goes black in the shape of a kneeling sentinel.', curseFamily: 'Death', effect: { kind: 'card', card: 'chapelSentinel' },
  },
  'curio-the-relic-that-blinks': {
    label: 'Let the relic borrow an eye', detail: 'It blinks on the same beat as you.',
    outcome: 'The relic closes its eye. Something cold slips into your palm.', curseFamily: 'Famine', effect: { kind: 'gold', amount: 72 },
  },
  'curio-the-page-that-eats-ink': {
    label: 'Write the missing letters', detail: 'The quill moves before your hand does.',
    outcome: 'The ink dries on your palm instead of the paper.', curseFamily: 'Conquest', effect: { kind: 'card', card: 'cinderSutures' },
  },
};

/** Durable rewards can ask for a durable sacrifice. Keep temporary rewards and old replays as authored. */
const RUN_MAX_HP_TRADES: Readonly<Partial<Record<string, Readonly<Record<string, number>>>>> = {
  'curio-the-mirror-under-ice': { 'Reach Through the Ice': 8 },
  'epic-global-the-mercy-of-iron': { 'Cut the Latch': 10 },
  'curio-dominion-escarpment-the-fourth-shadow-service-lift': { 'Enter the Furnace': 15 },
};
export const storyCurioHasMaxHpCost = (event: StoryCurio): boolean => RUN_MAX_HP_TRADES[event.id] !== undefined;

/** Existing replays retain their original option indices and costs. */
export function storyCurioChoices(event: StoryCurio, version: number = STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION): readonly StoryCurioChoice[] {
  if (event.since !== undefined && version < event.since) return [];
  if (event.id === KEMOR_GATE_PREVIEW.id && version >= FIERY_CORRUPTION_CONQUEST_VERSION) return KEMOR_GATE_PREVIEW.choices;
  if (version >= STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION && event.id === 'uncommon-gilded-lowlands-a-rent-for-the-rain') {
    return event.choices.map((choice, index) => index === 0 ? { ...choice, pellaReceipt: 'grant',
      outcome: choice.outcome + ' Pella slips a canceled slip of paper beneath your hand.' } : choice);
  }
  if (version >= COLOSSUS_CURIO_CONQUEST_VERSION && event.id === 'curio-the-grace-that-forgot-you') return [
    { label: 'Break the stone seal', detail: 'Fine dust spills from the seal’s hairline crack.', effect: { kind: 'colossusDuel' }, outcome: 'The stone falls quiet. Something small catches the light in the rubble.' },
    { label: 'Trace the broken ring', detail: 'Follow the groove where ash covers the gap.', effect: { kind: 'card', card: 'colossus' }, outcome: 'The ring closes. A stone hand settles beside yours.' },
  ];
  if (version >= CURIO_LUCK_CONQUEST_VERSION && event.id === PALE_DEALERS_WHEEL_ID) return event.choices.map((choice, index) =>
    index === 0 && choice.effect.kind === 'curioRisk' ? { ...choice, label: 'Spin the Wheel',
      detail: 'Three equally likely outcomes: 75 Gold, a Rare card, or lose 8% of max HP. The stake is not returned.',
      effect: { ...choice.effect, visual: 'wheel' } } : choice);
  const added = version >= STORY_CURIO_PACT_CONQUEST_VERSION ? CURSED_CHOICES[event.id] : undefined;
  const choices = added ? [...event.choices, added] : event.choices;
  const trades = version >= CURIO_MAX_HP_COST_CONQUEST_VERSION && RUN_MAX_HP_TRADES[event.id];
  return trades ? choices.map(choice => {
    const amount = trades[choice.label];
    return amount && choice.cost?.kind === 'hp' ? { ...choice, cost: { kind: 'maxHp', amount } } : choice;
  }) : choices;
}

/** Round HP costs consistently for preview and Story. */
export const storyCurioHpCost = (maxHp: number, amount: number) => Math.max(1, Math.ceil(maxHp * amount / 100));

export const STORY_CURIOS: readonly StoryCurio[] = [...STORY_CURIO_GROUP_1, ...STORY_CURIO_GROUP_2, ...STORY_CURIO_GROUP_3, ...STORY_CURIO_GROUP_4, ...STORY_CURIO_GROUP_5, ...MORAL_CURIOS, ...REGIONAL_SLATE_CURIOS, ...REGIONAL_COMMON_NEXT_CURIOS, ...REGIONAL_UNCOMMON_NEXT_CURIOS, ...STORY_CURIO_TIMED_WAVE, ...FILTERED_LOWLANDS_CURIOS, SEDGE_UNDER_GLASS, ...REGIONAL_SIMPLE_NEXT_CURIOS, ...REGIONAL_SIMPLE_BATCH2_CURIOS, ...REGIONAL_SIMPLE_BATCH3_CURIOS, ...REGIONAL_SIMPLE_BATCH4_CURIOS, ...REGIONAL_SIMPLE_BATCH5_CURIOS, ...REGIONAL_SIMPLE_BATCH6_CURIOS, ...REGIONAL_NPC_NEXT_CURIOS, ...DECK_WAGER_CURIOS, ...RARE_BRANCH_CURIOS, ...ADDITIONAL_DECK_WAGER_CURIOS, ...REGIONAL_FILTERED_CARD_CURIOS, ...STORY_CURIO_TIMED_REWARDS_NEXT.map<StoryCurio>(event => ({ ...event, since: STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION })), ...COMMON_WARMTH_CURIOS, ...STORY_CURIO_RANGED_ACCURACY_REWARDS.map<StoryCurio>(event => ({ ...event, since: STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION })), ...REGIONAL_REVEALED_CARD_CURIOS, ...MULTI_DECK_WAGER_CURIOS, ...EVENT_COMMON_UTILITY_CURIOS, ...STORY_CURIO_MOVEMENT_REWARDS.map<StoryCurio>(event => ({ ...event, since: STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION })), ...DRAW_ORDER_CURIOS, ...EXPANDED_CARD_REWARD_CURIOS, { ...STORY_CURIO_LAST_SEED, since: STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION }, ...EVENT_TARGETED_UTILITY_CURIOS, ...OPTIONAL_HEALING_CURIOS, FALLING_STAR_CURIO, ...COMPOUND_RISK_CURIOS, ...RESONANT_RARE_CURIOS, BLACK_AUCTION_CURIO, PYRE_CURIO, ...EVENT_RECOVERY_UTILITY_CURIOS, ...RARE_DECK_WAGER_CURIOS, ...STORY_CURIO_BLEED_BLUNT_REWARDS.map<StoryCurio>(event => ({ ...event, since: STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION })), ...STORY_CURIO_DODGE_MELEE_REWARDS.map<StoryCurio>(event => ({ ...event, since: STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION })), ...SEALED_CURIOS, WOLF_AT_THE_WINDOW_CURIO, ...TOLL_AND_TRAIL_CURIOS, ...LEDGE_RARE_CURIOS, ...ICE_AND_POISON_CURIOS, DEBT_BENEATH_TOLL_CURIO, FAULTLINE_CROWN_CURIO, ROOT_THAT_BORROWED_BONES, UNPAID_CROSSING_CURIO, LEDGER_UNDER_WEIR_CURIO, ...STORY_CURIO_OPENING_TURN.map<StoryCurio>(event => ({ ...event, since: STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION })), STRUCK_ONCE_TOO_OFTEN_CURIO, FOURTH_GLOVE_CURIO, BROKEN_HALO_CURIO, UNMARKED_DOOR_CURIO, COLD_EGG_WARM_NEST, ROAD_BACKWARD_CURIO, BRIDGE_BETWEEN_SHADOWS_CURIO, GILL_ALTAR_CURIO, ...STORY_CURIO_CHAIN_ENTRIES, ...ALBUM_CURIOS, ...FIERY_CORRUPTION_CURIOS, CORRUPTED_KEY_CURIO, ...SIN_CARD_TRADE_CURIOS, KEMOR_GATE_PREVIEW, ...VITAL_BOON_CURIOS, ...CARD_COPY_CURIOS, LOCKKEEPERS_COIN, THREE_CUPS];
for (const entry of STORY_CURIOS) if (entry.id !== KEMOR_GATE_PREVIEW.id) rows.set(entry.id, entry);
/** Look up an encounter by stable ID. */
export const storyCurioFor = (id: string) => rows.get(id) ?? storyCurioChainStageEvent(id);
