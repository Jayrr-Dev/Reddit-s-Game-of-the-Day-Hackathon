import { ARTUS_EXECUTION, ARTUS_EXECUTION_WINDUP, artusExecutionDamage, ARTUS_CALL, ARTUS_CALL_PRIEST, ARTUS_CLOSE, ARTUS_BACK_STEP, ARTUS_RETURN_CHARGE, artusPriestMoveOf, ARTUS_PRIEST_NAME, leoKingOf, ARTUS_DEFEND, ARTUS_HP_FACTOR, ARTUS_ORDERS, ARTUS_RECOVERY, ARTUS_RECOVERY_TURNS, ARTUS_SOLO_DEFEND, ARTUS_TAKEOVER, artusRecoveryHeal, tyrellOf } from './artusSupport.ts';
import { TYRELL_ID, TYRELL_MOVES, TYRELL_SWORDSMAN_PERIOD, isTyrellClosingAttack } from './tyrell.ts';
import { RIO_THUNDERCRY_MOVE } from './rioThundercry.ts';
import { lightningAspectGuard } from './lightningAspect.ts';
import { RIO_DIVE_DAMAGE_PERCENT } from './rioDive.ts';
import { RIO_LIGHTNING_LINGER_TURNS, RIO_LIGHTNING_SHOCK, RIO_LIGHTNING_TURNS, rioLightningAfterTurn, rioLightningCanFire, rioIntactSeals, isRioSealUid, rioSealTargets, breakRioSeal, RIO_SEAL_PAIRS, RIO_SKIES_SHOCK, rioSealCastOf, rioLingeringTwinSkies, rioMidlineLightning, rioMidlineRecast, RIO_TWIN_LIGHTNING, RIO_TWIN_SKIES, rioTwinLightning, rioTwinSkies, type RioAirCue, type RioHalfRotation } from './rioAir.ts';
import { LEGACY_STEADY_GROWTH, STEADY_GROWTH } from '../constants/tierGrowth.ts';
import { godlyBossPassiveOf } from './godlyBlessing.ts';
import { REVERED_SOVEREIGN_PERIOD } from './reveredSovereign.ts';
import { isSiegeHero } from './siegePullRules.ts';
import { JUDGMENT_HALO_CHARGE, JUDGMENT_SPEAR_OF_HEAVEN } from './approvedRoster.ts';
import { approvedSignatureMove, cannonBacklashDamage, isNextToCannon } from './existingSignatureCombos.ts';
import { usesRangerRework } from './rangerRework.ts';
import { aldricDamageFactor, AZHAR_MIRAGE_CHANCE, BOMBARD_ROOTED_HEAL, isGlared, rosterAllyAlive, rosterVillainLine, tickRosterBurn, totalityBonus } from './newRosterComboEffects.ts';
import { YULAEL_BOSS_ID, YULAEL_ASCENT, YULAEL_BACKSTEP, YULAEL_CHARGE, YULAEL_DIVE, YULAEL_RAY, YULAEL_BARRIER, YULAEL_CONCENTRATE, YULAEL_CONCENTRATE_ACTIONS, YULAEL_CONCENTRATE_CLEANSE, YULAEL_CONCENTRATE_PARRY, YULAEL_FORM, YULAEL_PARRY_DODGE, YULAEL_PARRY_TURNS, YULAEL_STARSTEP_DODGE, YULAEL_WARD, isYulaelFlyby, yulaelLastStandBonus, yulaelNextBeat, type YulaelComboState, type YulaelSide } from './angelknightYulael.ts';
import { ironMightPercent, legacyStagWindup, stagIronAvalancheMove, stagLockMove, STAG_ANTLER_CHARGE, STAG_CLAMP, stagClampMove, STAG_IRON_AVALANCHE_HP, STAG_LOCK, STAG_SLAM, STAG_SWEEP, STAG_WINDUP, WINTERFALL_BOSS_ID } from './winterfallStag.ts';
import { advanceStoryCurioMovementWindow, storyCurioModifierPercent, storyCurioOpeningRushAmount, type StoryCurioMovementWindow } from './storyCurioTimedModifiers.ts';
import type { LegendaryGiftToll } from './hellArtifacts.ts';
// ===================================================================
// COMBAT ENGINE
// One fight between the villain and a horde of heroes, as pure
// functions: (state, input) -> new state. Nothing here touches React,
// the network or the clock, which is what lets the server replay a run
// and lets the tests drive whole fights.
//
// TURN ORDER
//   Villain turn: play cards with energy, then End Turn.
//   End Turn: discard hand -> villain upkeep -> heroes clear
//             guard
//             -> each hero, fastest first (see heroTurnOrder):
//                Burn ticks once, then it acts (Frost and Shock
//                run after each action), then takes its own upkeep
//             -> new villain turn (clear guard, the villain's Hex
//                bursts, Burn and Poison tick, refill energy, draw).
// ===================================================================

import { assignRangedHome, battleDistanceOf, clampAloftHeight, DEFAULT_ALOFT_HEIGHT, sizeOf, withPinnedHome } from './battlefield.ts';
import { usesSniperTactics } from './sniperTactics.ts';
import { crackHalo, evadeTaxiarchWings, haloWardsCurses, settleTaxiarch, taxiarchBlessing, taxiarchCardHit, taxiarchInterrupt, taxiarchMagicFactor, taxiarchMoves, taxiarchPlayerLine, TAXIARCH_SLING, TAXIARCH_STORM, TAXIARCH_STRIDE, FALLING_STAR } from './mikhaelCampaign.ts';
import { ASHFALL_DAMAGE_PER_LANE, hasKemorReleasedSun, HELLS_DOMAIN, isKemorHovering, KEMOR_MOVES, nextHellsDomainBurn, queuesEarlyRuthlessSun, ruthlessSunMove, RUTHLESS_SUN, RUTHLESS_SUN_HOVER_EVASION, RUTHLESS_SUN_HP, RUTHLESS_SUN_HOLD_TURNS, ruthlessSunPower, ruthlessSunWard, sunWardRemaining } from './kemor.ts';
import { SUN_TRIAL_BURN } from './secretEncounters.ts';
import { enterHeroSecondPhase, movesForHeroPhase, spendsBolt, summonedMightOf } from './heroPhases.ts';
import { legacyArcaneAccuracyOf, afflictsThroughBlocksOf, bonusUsesOf, debuffPowerOf, disruptBonusOf, hasHexSixOf, SIXFOLD_BREACH_MIN, stackedBuffTurnsOf, empoweredStacks, handSizeBonusOf, heraldChannelTurnsOf, overwhelmingPowerGrowthOf, volleyHitsOf, fleshWoundBonusOf, fleshWoundGuardOf, grimoireGuardOf, LUNGE_DAMAGE_BONUS, rangeAccuracyBonusOf, sniperBonusOf, guardBreakBonusOf, hasMomentumCleave, meleeReachOf, lineTwoRangeBonusOf, rageEnergyOf, reflexDodgeOf, type SkillPick } from './skills.ts';
import { appendCombatHistory, closeTrainingDamageRound, creditCardDamage, damageDealtToHeroes, recordEffects } from './combatHistory.ts';
import {
  advanceHeroes,
  activeRows,
  usesHybridFormation,
  advanceHeroBy,
  retreatHeroToMidline,
  combatRowOf,
  fallBack,
  stepForward,
  affectsSelf,
  areaTargets,
  canReach,
  allRandomTargets,
  cardAreaTargets,
  cardTargetRestriction,
  formUp,
  legalTargets,
  pullHero,
  pullHeroes,
  forcedMoveBlockReason,
  displacementDestinations,
  forcedDistance,
  shufflePair,
  shuffleBoard,
  pushHero,
  targetRuleOf,
  takePhaseSeat,
  type UnplacedHero,
  cellCountOf,
  cellsOf,
  freeHeroCells,
  isAloft,
  isAnchored,
  isCellOpen,
  interceptorFor,
  ruinOf,
  isObstacle,
  strikesThroughGate,
  isPinned,
  heroesPiercedPast,
  isSelfEffect,
  rowDepth,
  rowShifted,
  summonSeats,
} from './battlefield.ts';
import { bossBoonNeedsTarget, bossHpPayment } from './bossEquipment.ts';
import { withRegionObstacleHp } from './obstacles.ts';
import { bossCardProcs } from './bossEquipmentRules.ts';
import { equipmentValue, breakEquipment } from './equipmentCatalog.ts';
import { equipmentReady, spendEquipmentRule, equipmentDamageBonus, equipmentOpeningDamageBonus, equipmentEffect, equipmentEffects, recordEquipmentPlay, equipmentSignatureKinds, equipmentDirectPercent } from './equipmentRules.ts';
import { enduranceHandReward, healEffectBase, starterEquipment } from './character.ts';
import { cardForCombat, cardCost, usesFightKillDiscount, cardHpPayment, hitsPerPlay, getCard, isKeywordOn, type CardId } from './cards.ts';
import {
  addGuard,
  addResolvedGuard,
  addFixedGuard,
  addStatus,
  afflictionAmount,
  elementalStacks,
  usesLegacyArcaneFocus,
  combatantBonuses,
  scornBonus,
  directHitBonus,
  elementalDamageFactor,
  disruptedHitCount,
  castProtection,
  castRankedProtection,
  castTimedProtection,
  tickProtection,
  tierCut,
  castCardProtection,
  bleedOnAttack,
  dropRoundBuffs,
  armorOf,
  refreshArmor,
  burstShock,
  shockChain,
  enfeebleTimes,
  tickStackingBuffs,
  tierIVExpires,
  cleanseOne,
  dispelBuffs,
  disruptStatus,
  attackDamage,
  damageFactorOf,
  expireGuard,
  createCombatant,
  afterAction,
  afterPlayerTurnAfflictions,
  thawAfterPlayerAction,
  burnTick,
  applyBurn,
  hurtByBurn,
  decayParry,
  endOfTurnUpkeep,
  applyHex,
  applyVex,
  applyDrawFatigue,
  hexBurst,
  shatterFrost,
  poisonTick,
  guardAmount,
  hasMomentumFor,
  heal,
  isDefeated,
  isCloaked,
  revealCloak,
  revealActionCloak,
  tickCloak,
  dodge,
  missShot,
  didShockBurst,
  takeHit,
  takeDamage,
  loseHp,
  spendInvincible,
  reapDamage,
  totalAfflictionStacks,
  flamelanceBurnTotal,
  consumeAllAfflictions,
  cardDamageWithGuard,
} from './combatant.ts';
import { faultlineCrown, STORY_CURIO_RELICS } from './storyCurioRelics.ts';
import { applyUnnamedRingPoison } from './unnamedRing.ts';
import { FIELD_OBJECTS, activateGolemIntercept, activeGolemInterceptor, canActivateGolemIntercept, advanceFieldGolems, attackWithFieldGolems, blockingFieldObject, burstKnockbackBarrels, canPlaceFieldObjects, cryobombBlastBands, inCryobombBlast, fieldObjectInShotPath, fieldSlotOf, fieldUnitAnchors, fieldWithObjects, hasPlacementRoom, hitFieldObject, inSummonTauntReach, interceptingFieldObject, isFrostSummon, isTrap, moveAroundFieldObjects, openFieldGuardTurn, openPlacementSlots, placeEffectOf, placeFieldObjects, repairFieldSummon, shoveFieldObject, tickFieldTriggers, triggerEnteredTraps, tauntingSummon, type FieldObject } from './fieldObjects.ts';
import { retaliationOnHit } from './retaliation.ts';
import type { CurioDeckCopy } from './storyCurioDeckOperations.ts';
import { orderCurioOpeningDraw } from './storyCurioDrawOrder.ts';
import { isLongRangeOn } from './features.ts';
import { foldPerHitAfflictions, getHero, MIKHAEL_SKY_CHARGE, MIKHAEL_FINAL_JUDGMENT, MIKHAEL_JUDGMENT_HP, MIKHAEL_JUDGMENT_PULSES, MIKHAEL_RAPTURE_SKY_OPEN, MIKHAEL_RAPTURE_STAR_FLARE, type HeroId } from './heroes.ts';
import { preBandStatsOf } from './gildedBandStats.ts';
import { tunedBaseHp, type TunedRegion } from './regionalEncounterBalance.ts';
import { VEILED_WILDS_REGION } from './veiledWildsBalance.ts';
// A cycle (movement.ts reads combatOutcome) is safe: both sides only
// call each other inside functions, never while loading.
import { doubleDamageMomentum, empowerMomentum, grantMomentum, hasRoomFor, moveFree, moveFromCard, spendRush } from './movement.ts';
import {
  addToHand,
  cardHasKeyword,
  discardHand,
  foldImbuedDamage,
  imbueDamageTrade,
  imbuedEnergyCost,
  imbuedDirectDamage,
  guardApplications,
  imbueEffectOf,
  imbuedEffects,
  imbueSlot,
  imbueSlotsFor,
  imbueAimOf,
  imbuesAt,
  piercingCountOf,
  cardImbuesAt,
  removeFromHand,
  stowPlayedImbues,
  imbuedChannelTurnsOf,
  isChannelSpell,
} from './imbue.ts';
import { hashSeed, nextFloat, nextInt, pickOne, shuffle, type RngState } from './rng.ts';
import { randomOutcomeCard, randomOutcomes } from './randomEffects.ts';
import { APOSTLES_GATE_COUNT, APOSTLES_GATE_NAME, APOSTLES_SPEARS_PER_VOLLEY, APOSTLES_SPEAR_DAMAGE, HEAVEN_GATES_BURN_PER_HIT, HEAVEN_GATES_PROJECTILE_COUNT, HEAVEN_GATES_DELAY, HEAVEN_GATES_ELEMENT, HEAVEN_GATES_MAX_DAMAGE, HEAVEN_GATES_MIN_DAMAGE, HEAVEN_GATES_NAME, type HeavenVolley } from './heavenGates.ts';
import {
  BATTLEFIELD_COLUMNS,
  cardElementOnHit,
  ON_OFF_BUFFS,
  LONG_RANGE_DAMAGE_FACTOR,
  KNOCKBACK_DAMAGE_PER_ROW,
  MAX_HAND_SIZE,
  CARDS_PER_TURN,
  MALAISE_TURNS,
  TIERED_MAX_TIER,
  OUT_OF_RANGE_HIT_CHANCE,
  OUT_OF_RANGE_DAMAGE_FACTOR,
  CLOSE_QUARTERS_RANGE_DAMAGE_FACTOR,
  WAIT_SKIP_ENERGY_PER_TURN,
  ALOFT_EVADING_TYPES,
  ALOFT_EVASION,
  ALOFT_HORIZON_LEVEL,
  GRAZE_DAMAGE_FACTOR,
  GRAZE_SHARE_OF_EVASIONS,
  SHARPSHOOTER_ACCURACY_BONUS,
  CARD_ACCURACY_BONUS,
  LONGRANGE_DAMAGE_BONUS,
  OUT_OF_RANGE_ROW,
  OUT_OF_RANGE_TYPES,
  PHYSICAL_TYPES,
  PIERCE_DAMAGE_FACTOR,
  STATUS_IS_AFFLICTION,
  channelPercentForTurns,
} from './rules.ts';
import type {
  CardDef,
  CardEffect,
  CardTarget,
  CombatHistoryRecord,
  CombatOutcome,
  CombatState,
  Combatant,
  HeroAttackType,
  HeroEffect,
  HeroHitProc,
  HeroMove,
  HeroUnit,
  Imbue,
  ImbuableEffect,
  CardKeyword,
  CardType,
  MovementId,
  PassiveId,
  StatusId,
  TimedBuff,
  UsesSpent,
} from './types.ts';
import { hasLimitedUses, hasRunUses, isFightUse, runUsesSpent, spendUse } from './uses.ts';
import { isCardDisabled } from './cardAvailability.ts';
import { combineWorldCurseRules, mergeWorldCurseStats, worldCurseRules, type WorldCurseId } from './worldCurses.ts';
import { pandoraTrade, type PandoraRunEffect } from './pandora.ts';

/** The curses Doom rolls from, one stack (or one Disrupt) per roll. */
const DOOM_CURSES = ['hex', 'vex', 'enfeeble', 'weaken', 'pin', 'malaise', 'disrupt'] as const;

// --- SETUP ---
export type CombatSetup = {
  storyCurioFight?: Combatant['storyCurioFight'];
  continuationWave?: true;
  storyCurioRushTurnsOpened?: number;
  storyCurioRevive?: true;
  curioDrawOrder?: readonly CurioDeckCopy[];
  storyCurioGuardReviveSource?: string;
  albumUtilitySlots?: Record<number, number> | undefined;
  trainingSniper?: boolean;
  boltReloads?: boolean;
  siegeCloseKnockback?: boolean;
  legacySiegePull?: boolean;
  rioHorizonDive?: boolean;
  rioChargeApproach?: boolean;
  rioDistantStart?: boolean;
  rioMidlineAirStart?: boolean;
  rioMidlineFlight?: boolean;
  rioAirKit?: boolean;
  unifiedAloft?: boolean;
  unifiedAloftHeight?: number;
  lightningAspect?: boolean;
  rioThundercry?: boolean;
  rioAloftLightning?: boolean;
  rioLingeringLightning?: boolean;
  rioWatchtowerKit?: boolean;
  rioReducedDive?: boolean;
  rioMidlinePhase?: boolean;
  rioSkiesSeals?: boolean;
  reveredSovereign?: boolean;
  artusSupport?: boolean;
  artusMidline?: boolean;
  artusEarlyLeo?: boolean;
  artusLeoWards?: boolean;
  tyrellSwordsman?: boolean;
  approvedSignatureCombos?: boolean;
  rangerRework?: boolean;
  paladinKit?: boolean;
  yulaelBleedKit?: boolean;
  yulaelConcentrateKit?: boolean;
  yulaelStrikeTuning?: boolean;
  yulaelLastStand?: boolean;
  legacyRangerSwift?: boolean;
  legendaryGiftDrawPenalty?: 0 | 1;
  /** The accepted Legendary gift's drawback, kept so the fight's artifact panel can name it. */
  legendaryGiftToll?: LegendaryGiftToll | undefined;
  regionalMoveRegion?: number;
  tunedRegion?: TunedRegion;
  /** Runs issued before Conquest v144 keep the plain region scale on approved Officers. */
  legacyOfficerScale?: true;
  /** Runs issued before Conquest v151 keep the faster Grunt/Elite growth. */
  legacyTierGrowth?: true;
  /** Runs issued before Conquest v152 keep the faster Officer growth. */
  legacyOfficerGrowth?: true;
  /** Runs issued at v151-v152 keep the ×1.70 steady growth (×1.78 from v153). */
  legacySteadyGrowth?: true;
  mountedTactics?: true;
  campaignRules?: boolean;
  legacyInquisitor?: boolean;
  legacyFormation?: boolean;
  /** Runs issued before single-cell units: non-boss units keep their wide footprint. */
  legacyWideUnits?: boolean;
  /** Runs issued before the Gilded Lowlands band change: units keep their old HP. */
  legacyUnitStats?: boolean;
  pandoraEffect?: PandoraRunEffect;
  additionalWorldCurse?: WorldCurseId;
  blackNoteCurse?: WorldCurseId;
  storyCurioCurses?: readonly WorldCurseId[];
  worldCursePreviousWave?: CombatState | undefined;
  /** Spells still sealed when the previous wave fell; they keep counting in this fight. */
  carriedWaitPlays?: readonly PendingWaitPlay[];
  storyCurioScornRanks?: number;
  storyCurioRelics?: readonly import('./storyCurioRelics.ts').StoryCurioRelicId[];
  legacyCombatSkills?: boolean;
  legacyArcaneFocus?: boolean;
  legacyElementalScaling?: boolean;
  legacyTraitLayout?: boolean;
  legacyChargeMomentum?: boolean;
  /** Runs issued before paid moves: free first Charge/Back Step, Endurance discounts the streak. */
  legacyFreeMoves?: boolean;
  /** Runs issued before v138: "Momentum: Double Damage" is a flat x2 on the next Melee hit. */
  legacyDoubleDamage?: boolean;
  /** Pre-v164 runs: Dodge Roll gives Invincible instead of Parry. */
  legacyDodgeRoll?: boolean;
  defensiveManeuvers?: boolean;
  shockShedOnMove?: boolean;
  shockPerAttack?: boolean;
  parryDecay?: boolean;
  pinHoldsFormation?: boolean;
  deferLastingRecycle?: boolean;
  /** Preserve the old card effects when replaying an already-issued run. */
  legacyCardTuning?: boolean;
  legacyScytheEbb?: boolean;
  legacyAngelHeart?: boolean;
  legacyWhisperblade?: boolean;
  legacyFollowUp?: boolean;
  legacyBash?: boolean;
  legacyThinCut?: boolean;
  legacyRushNightshade?: boolean;
  legacyVeilbreaker?: boolean;
  legacyRuinShelter?: boolean;
  /** Runs issued before v140: potion and food cards do not Hold (see heldConsumables.ts). */
  legacyUnheldConsumables?: boolean;
  /** Runs issued before v139: Keepsake boosts only the first eligible card in deck order. */
  legacyKeepsake?: boolean;
  legacyEnergyAccuracy?: boolean;
  /** Uses count across the whole run (see uses.ts). */
  runWideUses?: boolean;
  legacyStoryPolish?: boolean;
  legacyRangeRules?: boolean;
  legacyBaseDraw?: boolean;
  legacyRetainNodes?: boolean;
  legacyEnduranceDraw?: boolean;
  balancedTraitBoard?: boolean;
  arcaneCharge?: boolean;
  edgeArms?: boolean;
  specificArms?: boolean;
  legacyPerHitBleed?: boolean;
  legacyArmorBreak?: boolean;
  legacyStagArmorBreak?: boolean;
  legacyHalfArmorRecovery?: boolean;
  legacyFrostPenalty?: boolean;
  legacyFrostSummons?: boolean;
  legacyIceSummonScaling?: boolean;
  legacyIceSummonDurability?: boolean;
  /** Retained only to replay already-issued legacy runs. */
  usesSpent?: UsesSpent;
  traits?: import('./character.ts').Traits;
  traitNodes?: import('./character.ts').TraitNodes;
  skillPicks?: readonly import('./skills.ts').SkillPick[];
  equipment?: import('./character.ts').Equipment;
  borrowedStats?: import('./borrowedPowers.ts').BorrowedStats | undefined;
  hp: number;
  maxHp: number;
  deck: readonly CardId[];
  heroIds: readonly HeroId[];
  /** Pinned home lines parallel to heroIds (a v158 Wall Breach's Midline Officer and Backline siege). */
  homeRows?: readonly ('back' | 'horizon' | undefined)[] | undefined;
  /** 'home': an ambush, every hero already standing in its ideal line. */
  formation?: 'march' | 'furthest' | 'home';
  /** Hero strength multiplier for this depth (1 = base stats). */
  might: number;
  seed: RngState;
  /** Uses already spent on the run's Exhaust cards (default none). */
  copyImbues?: import('./types.ts').CopyImbues;
};

/** Scales a hero number by might, rounding to a whole number. */
export const scaleByMight = (amount: number, might: number): number =>
  Math.round(amount * might);

/** Creates one hero; formUp() then gives it a place on the field. */
export const createHeroUnit = (
  heroId: HeroId,
  uid: number,
  might: number,
  alreadyScaled = false,
  legacyInquisitor = false,
  legacyFormation = false,
  legacyUnitStats = false,
  tunedRegion?: TunedRegion,
  legacyOfficerScale = false,
  legacyTierGrowth = false,
  legacyOfficerGrowth = false,
  legacySteadyGrowth = false
): UnplacedHero => {
  // Runs issued before the Gilded Lowlands band change keep the old HP and innate might.
  const { maxHp: baseHp, armor = 0, innateMight = 1, trainingOnly } = { ...getHero(heroId), ...(legacyUnitStats && preBandStatsOf(heroId)) };
  if (trainingOnly) might = 1;
  else if (!alreadyScaled) might *= innateMight;
  const maxHp = scaleByMight(tunedBaseHp(tunedRegion, heroId, baseHp, !legacyOfficerScale, !legacyTierGrowth, !legacyOfficerGrowth, legacySteadyGrowth ? LEGACY_STEADY_GROWTH : STEADY_GROWTH), might);
  const unit = createCombatant(maxHp, maxHp);
  const statuses = { ...unit.statuses, armor };
  return { ...unit, statuses, uid, heroId, moveIndex: 0, might,
    ...(legacyFormation && { legacyFormation: true as const }),
    ...(tunedRegion !== undefined && { tunedRegion }),
    ...(legacyOfficerScale && { legacyOfficerScale: true as const }),
    ...(legacyTierGrowth && { legacyTierGrowth: true as const }),
    ...(legacyOfficerGrowth && { legacyOfficerGrowth: true as const }),
    ...(legacySteadyGrowth && { legacySteadyGrowth: true as const }),
    ...(legacyUnitStats && { legacyUnitStats: true as const }),
    ...(heroId === 'inquisitor' && legacyInquisitor && { legacyInquisitor: true as const }) };
};

/** Starts a fight: shuffles the deck and deals the first hand. */
// --- CHANNEL CARRY ACROSS A WAVE RESET ---
/**
 * The deck slots of spells still sealed when the previous wave fell, so the
 * reset fight does not draw them again. A spell without a tracked copy
 * claims the first free slot holding its card.
 */
const sealedDeckIndices = (deck: readonly CardId[], spells: readonly PendingWaitPlay[]): ReadonlySet<number> =>
  spells.reduce((taken, spell) => {
    const slot = spell.copy ?? deck.findIndex((id, index) => id === spell.cardId && !taken.has(index));
    return slot >= 0 ? new Set([...taken, slot]) : taken;
  }, new Set<number>());

/**
 * Re-dates sealed spells onto the reset fight's clock. Its first turn stands
 * for the turn after the previous wave's last one, so countdowns and
 * Channel bonuses continue as if nothing reset.
 */
const carrySealedSpells = (state: CombatState, priorWave: CombatState | undefined, spells: readonly PendingWaitPlay[] | undefined): CombatState => {
  if (!priorWave || !spells?.length) return state;
  const shift = state.turn - priorWave.turn;
  const pendingWaitPlays = spells.map(spell => ({ ...spell,
    castTurn: (spell.castTurn ?? Number(spell.id.split(':')[0])) + shift,
    resolvesOnTurn: spell.resolvesOnTurn + shift,
  }));
  return { ...state, pendingWaitPlays, nextWaitPlayId: priorWave.nextWaitPlayId ?? spells.length };
};

export const startCombat = (setup: CombatSetup): CombatState => {
  const [shuffled, rng] = shuffle(setup.seed, setup.deck.map((_, index) => index));
  const startsInHand = (index: number) => cardHasKeyword(setup.deck[index]!, setup.copyImbues?.[index] ?? [], 'opening');
  const penumbraSpent = setup.worldCursePreviousWave?.player.penumbraSpent === true;
  const sealed = sealedDeckIndices(setup.deck, setup.carriedWaitPlays ?? []);
  const canDraw = shuffled.filter(index => !sealed.has(index) && !(penumbraSpent && setup.deck[index] === 'penumbra'));
  const { order, openingCount } = orderCurioOpeningDraw(canDraw, setup.deck, startsInHand, setup.curioDrawOrder);
  const drawPile = order.map(index => setup.deck[index]!);
  const copies = setup.copyImbues ?? (setup.albumUtilitySlots || (!setup.legacyCombatSkills && setup.deck.some(id => getCard(id).repeatAfterPlay || (id === 'whisperblade' && setup.legacyWhisperblade))) || equipmentValue(setup.equipment, 'uses') ? {} : undefined);
  // KEEPSAKE: v139+ gives every eligible copy one free play; older runs boost only the first in deck order.
  const keepsakeEligible = (id: CardId) => {
    const card = getCard(id);
    return !hasRunUses(id, setup.legacyStoryPolish) && (card.uses ?? 0) >= 2 && card.keywords.includes('exhaust') && !card.keywords.includes('unique') && !card.keywords.includes('remove');
  };
  const hasKeepsake = equipmentValue(setup.equipment, 'uses') > 0;
  const equipmentUsesCopy = hasKeepsake && setup.legacyKeepsake ? setup.deck.findIndex(keepsakeEligible) : -1;
  const equipmentUsesCard = setup.deck[equipmentUsesCopy];
  const equipmentBonusUses = hasKeepsake && !setup.legacyKeepsake ? keepsakeBonusUses(setup.deck.filter(keepsakeEligible)) : undefined;
  const ids = [...new Set([setup.pandoraEffect, setup.additionalWorldCurse, setup.blackNoteCurse, ...(setup.storyCurioCurses ?? [])])];
    const rules = combineWorldCurseRules(...ids);
  const stats = ids.reduce<ReturnType<typeof mergeWorldCurseStats>>((merged, id) => mergeWorldCurseStats(merged, id), setup.borrowedStats);
  const previous = rules ? setup.worldCursePreviousWave : undefined;
  const flags = previous?.worldCurseFlags;
  const unifiedAloftHeight = setup.unifiedAloft ? clampAloftHeight(setup.unifiedAloftHeight ?? DEFAULT_ALOFT_HEIGHT) : undefined;
  const initial: CombatState = {
    ...(unifiedAloftHeight !== undefined && { unifiedAloftHeight }),
    ...(setup.worldCursePreviousWave?.kilnWitnessSummoned && { kilnWitnessSummoned: true as const }),
    ...(setup.worldCursePreviousWave?.sedgeSaintSummoned && { sedgeSaintSummoned: true as const }),
    ...(setup.albumUtilitySlots && { albumUtilitySlots: setup.albumUtilitySlots }),
    ...(previous && { worldCurseContinuation: true as const }),
    ...(setup.worldCursePreviousWave?.shadeclutchSummoned && { shadeclutchSummoned: true as const }),
    ...(flags && { worldCurseFlags: { attacked: flags.attacked, knockback: flags.knockback, kill: flags.kill } }),
    ...(setup.legendaryGiftDrawPenalty && { legendaryGiftDrawPenalty: setup.legendaryGiftDrawPenalty }),
    ...(setup.legendaryGiftToll && { legendaryGiftToll: setup.legendaryGiftToll }),
    ...(setup.campaignRules && { campaignRules: true }),
    ...(setup.pandoraEffect && { pandoraEffect: setup.pandoraEffect }),
    player: { ...createCombatant(setup.hp, setup.maxHp), ...(equipmentValue(setup.equipment, 'combatHealingReductionPercent') && { combatHealingScope: true as const }), ...(setup.worldCursePreviousWave?.player.eclipseShellSpent && { eclipseShellSpent: true as const }), ...(setup.worldCursePreviousWave?.player.crucibleMittSpent && { crucibleMittSpent: true as const }), ...((setup.storyCurioRevive || setup.storyCurioGuardReviveSource) && { storyCurioRevive: 'armed' as const }), ...(setup.storyCurioGuardReviveSource && { storyCurioGuardReviveSource: setup.storyCurioGuardReviveSource }), ...(setup.storyCurioScornRanks && { storyCurioScornRanks: setup.storyCurioScornRanks }), ...(setup.storyCurioFight && { storyCurioFight: setup.storyCurioFight }), ...(equipmentUsesCard && { equipmentUsesCard, equipmentUsesCopy }), ...(equipmentBonusUses && { equipmentBonusUses }), ...(stats && { borrowedStats: stats }), ...(rules && { worldCurse: rules }), ...(setup.storyCurioRelics?.length && { storyCurioRelics: setup.storyCurioRelics }), ...(setup.worldCursePreviousWave?.player.unnamedRingSpent && { unnamedRingSpent: true as const }), ...(penumbraSpent && { penumbraSpent: true as const }), ...(setup.worldCursePreviousWave?.player.censerOfPassageSpent && { censerOfPassageSpent: true as const }), ...(setup.worldCursePreviousWave?.player.coalOathSpent && { coalOathSpent: true as const }), ...(setup.worldCursePreviousWave?.player.faultlineCrownSpent && { faultlineCrownSpent: true as const }), ...(setup.worldCursePreviousWave?.player.sunclayGuardSpent && { sunclayGuardSpent: true as const }), ...(previous?.player.worldCurseSavedLife && { worldCurseSavedLife: true as const }), highestEquipmentHpBonus: equipmentValue(setup.equipment, 'maxHp'), ...(setup.legacyCombatSkills && { legacyCombatSkills: true }), ...(setup.legacyArcaneFocus && { legacyArcaneFocus: true }), ...(setup.legacyElementalScaling && { legacyElementalScaling: true }), ...(setup.legacyTraitLayout && { legacyTraitLayout: true }), ...(setup.legacyChargeMomentum && { legacyChargeMomentum: true }), ...(setup.legacyFreeMoves && { legacyFreeMoves: true }), ...(setup.legacyDoubleDamage && { legacyDoubleDamage: true }), ...(setup.legacyDodgeRoll && { legacyDodgeRoll: true }), ...(setup.defensiveManeuvers && { defensiveManeuvers: true }), ...(setup.shockShedOnMove && { shockShedOnMove: true }), ...(setup.shockPerAttack && { shockPerAttack: true }), ...(setup.parryDecay && { parryDecay: true }), ...(setup.pinHoldsFormation && { pinHoldsFormation: true }), ...(setup.deferLastingRecycle && { deferLastingRecycle: true }), ...(setup.legacyCardTuning && { legacyCardTuning: true }), ...(setup.legacyScytheEbb && { legacyScytheEbb: true }), ...(setup.legacyAngelHeart && { legacyAngelHeart: true }), ...(setup.legacyWhisperblade && { legacyWhisperblade: true }), ...(setup.legacyFollowUp && { legacyFollowUp: true }), ...(setup.legacyBash && { legacyBash: true }), ...(setup.legacyThinCut && { legacyThinCut: true }), ...(setup.legacyRushNightshade && { legacyRushNightshade: true }), ...(setup.legacyVeilbreaker && { legacyVeilbreaker: true }), ...(setup.legacyRuinShelter && { legacyRuinShelter: true }), ...(setup.legacyUnheldConsumables && { legacyUnheldConsumables: true }), ...(setup.legacyEnergyAccuracy && { legacyEnergyAccuracy: true }), ...(setup.legacyStoryPolish && { legacyStoryPolish: true }), ...(setup.runWideUses && { runWideUses: true }), ...(setup.legacyRangeRules && { legacyRangeRules: true }), ...(setup.legacyBaseDraw && { legacyBaseDraw: true }), ...(setup.legacyRetainNodes && { legacyRetainNodes: true }), ...(setup.legacyEnduranceDraw && { legacyEnduranceDraw: true }), ...(setup.balancedTraitBoard && { balancedTraitBoard: true }), ...(setup.arcaneCharge && { arcaneCharge: true }), ...(setup.edgeArms && { edgeArms: true }), ...(setup.specificArms && { specificArms: true }), ...(setup.legacyPerHitBleed && { legacyPerHitBleed: true }), ...(setup.legacyArmorBreak && { legacyArmorBreak: true }), ...(setup.legacyHalfArmorRecovery && { legacyHalfArmorRecovery: true }), ...(setup.legacyFrostPenalty && { legacyFrostPenalty: true }), ...(setup.legacyWideUnits && { legacyWideUnits: true }), ...(setup.legacyFrostSummons && { legacyFrostSummons: true }), ...(setup.legacyIceSummonScaling && { legacyIceSummonScaling: true }), ...(setup.legacyIceSummonDurability && { legacyIceSummonDurability: true }), equipment: setup.equipment ?? starterEquipment(), ...(setup.traits && { traits: setup.traits }), ...(setup.traitNodes && { traitNodes: setup.traitNodes }), ...(setup.skillPicks && { skillPicks: setup.skillPicks }) },
    heroes: formUp(
      setup.heroIds.map((id, index) =>
        withPinnedHome(assignRangedHome({ ...(setup.legacyStagArmorBreak && id === WINTERFALL_BOSS_ID && { legacyStagArmorBreak: true as const }), ...(setup.legacyArmorBreak && { legacyArmorBreak: true as const }), ...(setup.legacyHalfArmorRecovery && { legacyHalfArmorRecovery: true as const }), ...(setup.legacyFrostPenalty && { legacyFrostPenalty: true as const }), ...(setup.legacyWideUnits && { legacyWideUnits: true as const }), ...withRegionObstacleHp(createHeroUnit(id, index + 1, setup.might, false, setup.legacyInquisitor, setup.legacyFormation, setup.legacyUnitStats, setup.tunedRegion, setup.legacyOfficerScale, setup.legacyTierGrowth, setup.legacyOfficerGrowth, setup.legacySteadyGrowth), setup.regionalMoveRegion), ...(setup.regionalMoveRegion !== undefined && { regionalMoveRegion: setup.regionalMoveRegion }),
          ...(setup.mountedTactics && { mountedTactics: true as const }), ...(setup.boltReloads && { boltReloads: true as const }), ...(setup.siegeCloseKnockback && { siegeCloseKnockback: true as const }), ...(setup.legacySiegePull && { legacySiegePull: true as const }), ...(setup.rioChargeApproach && id === 'grandGriffon' && { rioChargeApproach: true as const }), ...(setup.rioHorizonDive && id === 'grandGriffon' && { rioHorizonDive: true as const }), ...(setup.rioDistantStart && id === 'grandGriffon' && { rioDistantStart: true as const }), ...(setup.rioMidlineAirStart && id === 'grandGriffon' && { rioMidlineAirStart: true as const }), ...(setup.rioMidlineFlight && id === 'grandGriffon' && { rioMidlineFlight: true as const }), ...(setup.rioAirKit && id === 'grandGriffon' && { rioAirKit: true as const }), ...(unifiedAloftHeight !== undefined && { unifiedAloft: true as const, aloftHeight: unifiedAloftHeight }), ...(setup.lightningAspect && id === 'grandGriffon' && { lightningAspect: true as const }), ...(setup.rioThundercry && id === 'grandGriffon' && { rioThundercry: true as const }), ...(setup.rioAloftLightning && id === 'grandGriffon' && { rioAloftLightning: true as const }), ...(setup.rioLingeringLightning && id === 'grandGriffon' && { rioLingeringLightning: true as const }), ...(setup.rioWatchtowerKit && id === 'grandGriffon' && { rioWatchtowerKit: true as const }), ...(setup.rioReducedDive && id === 'grandGriffon' && { rioReducedDive: true as const }), ...(setup.rioMidlinePhase && id === 'grandGriffon' && { rioMidlinePhase: true as const }), ...(setup.rioSkiesSeals && id === 'grandGriffon' && { rioSkiesSeals: true as const }), ...(setup.reveredSovereign && id === 'holyKing' && { reveredSovereign: true as const }), ...(setup.tyrellSwordsman && (id === 'holyKing' || id === TYRELL_ID) && { tyrellSwordsman: true as const }), ...(setup.artusSupport && id === 'holyKing' && { artusSupport: true as const, reveredSovereign: true as const, ...(setup.artusEarlyLeo && { artusEarlyLeo: true as const }), ...(setup.artusLeoWards && { artusLeoWards: true as const }) }), ...(setup.approvedSignatureCombos && { approvedSignatureCombos: true as const }), ...(setup.rangerRework && id === 'lysa' && { rangerRework: true as const }), ...(setup.paladinKit && id === 'valen' && { paladinKit: true as const }), ...(setup.yulaelBleedKit && id === YULAEL_BOSS_ID && { yulaelBleedKit: true as const }), ...(setup.yulaelConcentrateKit && id === YULAEL_BOSS_ID && { yulaelConcentrateKit: true as const }), ...(setup.yulaelStrikeTuning && id === YULAEL_BOSS_ID && { yulaelStrikeTuning: true as const }), ...(setup.yulaelLastStand && id === YULAEL_BOSS_ID && { yulaelLastStand: true as const }), ...(setup.legacyRangerSwift && id === 'lysa' && { legacyRangerSwift: true as const }), ...(setup.trainingSniper && getHero(id).archetype === 'sniper' && { trainingSniper: true as const }) }, setup.seed), setup.artusSupport && id === 'holyKing' ? (setup.artusMidline ? 'back' : 'horizon') : setup.homeRows?.[index])
      ),
      setup.formation,
      [],
      true,
    ).map(unit => unit.rioMidlineAirStart ? {
      ...unit,
      // Rio is already through his takeoff, so queue the normal air follow-up.
      moveIndex: Math.max(0, getHero(unit.heroId).moves.findIndex(move => move.name === 'Heavenly Dive')),
      approachedAloft: activeRows().length - 1 - rowDepth(unit.row),
      statuses: { ...unit.statuses, aloft: ALOFT_HORIZON_LEVEL },
    } : unit.artusSupport ? { ...unit, hp: Math.max(1, Math.round(unit.hp * ARTUS_HP_FACTOR)), maxHp: Math.max(1, Math.round(unit.maxHp * ARTUS_HP_FACTOR)) } : unit),
    energy: 0,
    // Opening reserve is available before the first refill; it is not a refill bonus.
    reserve: setup.worldCursePreviousWave ? 0 : equipmentValue(setup.equipment, 'fightOpeningReserve'),
    hand: [],
    drawPile,
    discardPile: [],
    removedPile: [],
    exhausted: [],
    usesSpent: setup.legacyCombatSkills ? setup.usesSpent ?? {} : runUsesSpent(setup.usesSpent ?? {}, setup.legacyStoryPolish, setup.runWideUses),
    handImbues: [],
    stowedImbues: [],
    ...(copies && { copies: { hand: [], draw: order, discard: [], destroyed: [], gifts: copies } }),
    timedBuffs: [],
    ...(setup.storyCurioRushTurnsOpened !== undefined && { storyCurioRushTurnsOpened: setup.storyCurioRushTurnsOpened }),
    turn: 0,
    slain: 0,
    ...(setup.worldCursePreviousWave && { priorFightKills: (setup.worldCursePreviousWave.priorFightKills ?? 0) + setup.worldCursePreviousWave.slain }),
    rng,
    lastMovement: null,
    freeMove: null,
    nextUid: setup.heroIds.length + 1,
    fallen: [],
  };
  // A fresh wave can redraw the deck, but does not reset this summon’s lifetime or cast lock.
  const priorWave = setup.worldCursePreviousWave;
  const priorWitness = priorWave?.fieldObjects?.find(object => object.kind === 'kilnWitness');
  const remaining = priorWitness && (priorWitness.expiresAtTurn ?? 0) - (priorWave?.turn ?? 0);
  const open = remaining && remaining > 1 ? openPlacementSlots(initial) : [];
  const witnessSlot = priorWitness && (open.includes(priorWitness.slot) ? priorWitness.slot : open[0]);
  const withWitness = priorWitness && remaining && remaining > 1 && witnessSlot !== undefined
    ? { ...initial, fieldObjects: [{ ...priorWitness, uid: initial.nextUid, slot: witnessSlot, expiresAtTurn: remaining }],
        nextUid: initial.nextUid + 1 }
    : initial;
  const turnOne = startPlayerTurn(carrySealedSpells(withWitness, priorWave, setup.carriedWaitPlays), undefined, undefined, openingCount, !setup.worldCursePreviousWave);
  const guard = setup.continuationWave || setup.worldCursePreviousWave ? 0 : equipmentValue(turnOne.player.equipment, 'fightOpeningGuard');
  return guard && turnOne.player.hp > 0 ? { ...turnOne, player: addFixedGuard(turnOne.player, guard) } : turnOne;
};

// --- QUERIES ---

/** Whether the fight is still going, and who won if not. */
export const combatOutcome = (state: CombatState): CombatOutcome => {
  if (isDefeated(state.player)) return 'lost';
  if (state.surviveUntilTurn !== undefined) return state.turn >= state.surviveUntilTurn ? 'won' : 'ongoing';
  return state.heroes.length === 0 ? 'won' : 'ongoing';
};

/** A hero's next move and its place in the hero's move cycle. */
export type PlannedMove = { move: HeroMove; index: number; fieldTargetUid?: number; yulaelCombo?: YulaelComboState; rioHalfNext?: RioHalfRotation };

/** A defensive siege action: it trades the scheduled attack for room to reload. */
export const SIEGE_REPEL: HeroMove = { name: 'Repel', effects: [{ kind: 'knockBack', lines: 2 }] };

/** True when a summon has room for at least one of its heroes. */
const summonSpots = (
  heroes: readonly HeroUnit[],
  unit: HeroUnit,
  effect: Extract<HeroEffect, { kind: 'summon' }>
) => {
  const { heroId, onceAt } = effect;
  if (!onceAt) return summonSeats(heroes, unit, sizeOf({ heroId, ...(unit.legacyWideUnits && { legacyWideUnits: true as const }) }), effect.count);
  if (unit.summonedOnceIds?.includes(heroId)) return [];
  if (unit.artusSupport && (heroId === TYRELL_ID || effect.artusPriest)) {
    const rows = activeRows();
    const priority = effect.artusPriest ? [...rows].reverse().filter(row => row !== 'front') : rows;
    for (const row of priority) {
      for (const col of [onceAt.col, 0, 2]) {
        if (cellsOf({ heroId, row, col }).every(cell => isCellOpen(heroes, cell)) && freeHeroCells(heroes) >= cellCountOf({ heroId, col })) return [{ row, col }];
      }
    }
    return [];
  }
  const cells = cellsOf({ ...onceAt, heroId });
  return cells.length <= freeHeroCells(heroes) &&
    cells.every(cell => cell.col >= 0 && cell.col < BATTLEFIELD_COLUMNS && isCellOpen(heroes, cell)) ? [onceAt] : [];
};

/**
 * True when a hero can make a move where it stands: Melee needs the
 * front row unless it has explicit reach or the hero is Aloft (its dive
 * reaches you from any line). A summon needs room in the hero's row.
 */
const canMakeMove = (
  heroMove: HeroMove,
  unit: HeroUnit,
  heroes: readonly HeroUnit[]
): boolean =>
  (!heroMove.requiresAloft || isAloft(unit)) &&
  (heroMove.bowlingCombo !== 'followUp' || unit.bowlingReady === true) &&
  (heroMove.colossusCombo !== 'followUp' || (unit.colossusChargeReady === true && !isPinned(unit))) &&
  heroMove.effects.every((effect) => {
    const charge = heroMove.effects.find(part => part.kind === 'advanceSelf');
    if (effect.kind === 'advanceSelf') {
      if (effect.backlineOnly && unit.row !== 'horizon') return false;
      if (unit.row === 'front') return isTyrellClosingAttack(unit.heroId, heroMove.name) || (unit.heroId === 'sunCaptainAzhar' && heroMove.name === 'Noon Charge') || !!effect.mountedCharge || (isAloft(unit) && unit.statuses.pin <= 0);
      if (effect.mountedCharge && isAloft(unit) && !isPinned(unit)) return true;
      return advanceHeroBy(heroes, withAloft(unit, 0), effect.lines).some(foe => foe.uid === unit.uid && foe.row === 'front');
    }
    if (effect.kind === 'attack' && effect.type === 'melee') {
      if (charge) return true;
      const opening = heroMove.effects[0];
      if (opening?.kind === 'pullPlayer' && !isAloft(unit)) return rowDepth(unit.row) <= opening.lines;
    }
    if (effect.kind === 'might') {
      const amount = heroOutput(unit, effect.amount).amount;
      return heroes.some(ally => ally.hp > 0 && !ally.isFieldObject && ally.statuses.might < amount);
    }
    if (effect.kind === 'summon') return summonSpots(heroes, unit, effect).length > 0;
    if (effect.kind === 'apostlesGate') return unit.phase === 2 && !unit.apostlesGateCast;
    if (effect.kind === 'heavenGates') return isAloft(unit);
    if (effect.kind === 'inertiaShatter') return unit.inertiaReady === true;
    if (effect.kind === 'attack' && effect.maxRange !== undefined) return rowDepth(unit.row) < effect.maxRange;
    return (
      unit.row === 'front' ||
      isAloft(unit) ||
      strikesThroughGate(heroes, unit) ||
      effect.kind !== 'attack' ||
      effect.type !== 'melee'
    );
  });

/**
 * The move a hero will make next: the next one in its cycle that it can
 * make from where it stands (a knight in the back row skips its Melee
 * moves for a Guard or Magic one; a summoner with a full row skips its
 * summon). `heroes` is the field it stands on. Null when it has none:
 * it only advances this turn.
 */
/** A voluntary diagonal path won't relocate another unit or land on its footprint. */
const bankYulael = (field: readonly HeroUnit[], unit: HeroUnit, row: HeroUnit['row'], backstep = false, forcedSide?: YulaelSide): HeroUnit => {
  const occupied = field.filter(other => other.uid !== unit.uid);
  const preferred = unit.yulaelFlank === 'left' ? 'right' : 'left';
  const sides: YulaelSide[] = forcedSide ? [forcedSide] : [preferred, preferred === 'left' ? 'right' : 'left'];
  const seats = sides.map(side => ({ side, col: unit.col + (side === 'left' ? -1 : 1) }));
  for (const { side, col } of [...seats, { col: unit.col, side: undefined }]) {
    const candidate = { ...unit, row, col };
    if (!cellsOf(candidate).every(cell => cell.col >= 0 && cell.col < BATTLEFIELD_COLUMNS && isCellOpen(occupied, cell))) continue;
    return { ...candidate, ...(side && { yulaelFlank: side }), ...(backstep && { yulaelBackstepSide: side }) };
  }
  return backstep ? { ...unit, yulaelBackstepSide: undefined } : unit;
};

const repositionYulael = (field: readonly HeroUnit[], unit: HeroUnit, kind: 'backstep' | 'takeoff' | 'landing', side?: YulaelSide): HeroUnit => {
  if (kind !== 'backstep') return bankYulael(field, unit, unit.row);
  const retreat = rowShifted(unit.row, 1);
  return !retreat || isPinned(unit) || isAnchored(unit) || isAloft(unit)
    ? { ...unit, yulaelBackstepSide: undefined } : bankYulael(field, unit, retreat, true, side);
};

const retreatYulael = (field: readonly HeroUnit[], unit: HeroUnit, lines: number, side?: YulaelSide): HeroUnit => {
  let cursor = unit;
  for (let step = 0; step < lines; step += 1) {
    const moved = repositionYulael(field, cursor, 'backstep', side);
    if (moved.row === cursor.row) return step === 0 ? moved : cursor;
    cursor = moved;
  }
  return cursor;
};

const plannedHeroMoveInFormation = (
  unit: HeroUnit,
  heroes: readonly HeroUnit[],
  objects: readonly FieldObject[] = [],
): PlannedMove | null => {
  if (unit.taxiarchStar) return null;
  const definition = getHero(unit.heroId);
  const liveMoves = movesForHeroPhase(unit, definition);
  if (liveMoves.length === 0) return null;
  if (unit.heroId === YULAEL_BOSS_ID) {
    if (unit.yulaelScrambledMove) {
      const chosen = unit.moveIndex % liveMoves.length;
      const usedSignature = (liveMoves[chosen]?.name === YULAEL_CONCENTRATE && unit.yulaelParryUsed) ||
        (liveMoves[chosen]?.name === YULAEL_BARRIER && unit.yulaelBarrierUsed);
      const index = usedSignature ? liveMoves.findIndex(move => move.name === YULAEL_FORM) : chosen;
      const move = liveMoves[index]!;
      const yulaelCombo: YulaelComboState = move.name === YULAEL_CONCENTRATE ? { recent: 'oath', followUp: 'focusApproach' }
        : move.name === YULAEL_WARD ? { recent: 'oath', followUp: 'feint' }
        : { recent: move.name === YULAEL_ASCENT ? 'sky' : unit.yulaelCombo?.recent ?? 'range' };
      return { index, yulaelCombo, move: canMakeMove(move, unit, heroes) ? move : { ...move, effects: [] } };
    }
    const field = [...heroes.filter(hero => hero.uid !== unit.uid), unit, ...fieldUnitAnchors({ fieldObjects: [...objects] })];
    const charged = unit.row !== 'front' ? advanceHeroBy(field, unit, 2).find(hero => hero.uid === unit.uid) : undefined;
    const canCharge = !!charged && charged.row !== unit.row;
    const beat = yulaelNextBeat(unit.yulaelCombo, unit.row === 'front', isAloft(unit), isPinned(unit), canCharge, unit.yulaelBackstepSide, unit.yulaelParryUsed, unit.yulaelFlank, unit.yulaelConcentrateKit, unit.yulaelBarrierUsed);
    const index = liveMoves.findIndex(move => move.name === beat.name);
    const authored = liveMoves[index]!;
    // A partial advance cannot land its melee strike through an occupied lane.
    const move = authored.name === YULAEL_CHARGE && unit.yulaelStrikeTuning && charged?.row !== 'front'
      ? { ...authored, effects: authored.effects.filter(effect => effect.kind === 'advanceSelf') } : authored;
    const retreat = move.effects.find(effect => effect.kind === 'retreatSelf');
    const banks = retreat ? retreatYulael(field, unit, retreat.lines, retreat.side)
      : move.name === YULAEL_ASCENT ? repositionYulael(field, unit, 'takeoff')
        : isAloft(unit) && isYulaelFlyby(beat.combo) ? bankYulael(field, unit, unit.row)
          : isAloft(unit) && (move.name === YULAEL_DIVE || move.name === YULAEL_RAY)
            ? repositionYulael(field, withAloft(unit, 0), 'landing') : unit;
    const direction: YulaelSide | undefined = banks.col === unit.col ? undefined : banks.col < unit.col ? 'left' : 'right';
    const telegraphed = direction ? { ...move, yulaelBank: direction } : move;
    const available = move.name === YULAEL_CHARGE ? canCharge : move.name === YULAEL_BACKSTEP
      ? banks.row !== unit.row : canMakeMove(move, unit, heroes);
    return { index, yulaelCombo: beat.combo, move: available ? telegraphed : { ...telegraphed, effects: [] } };
  }
  if (unit.heroId === WINTERFALL_BOSS_ID) {
    // This boss always keeps its beats. Backing away can make the swing
    // miss, but it never turns a missed finisher into another charge.
    const index = unit.moveIndex;
    const listed = liveMoves[index % liveMoves.length]!;
    const ironAvalanche = listed.name === STAG_SLAM && !unit.stagIronAvalancheUsed && unit.hp <= unit.maxHp * STAG_IRON_AVALANCHE_HP;
    const move = ironAvalanche ? stagIronAvalancheMove(listed, armorOf(unit))
      : listed.name === STAG_LOCK ? stagLockMove(listed, armorOf(unit))
      : listed.name === STAG_SWEEP && unit.stagClampReady ? stagClampMove(armorOf(unit), unit.legacyArmorBreak)
      : listed.name === STAG_WINDUP && unit.legacyArmorBreak ? legacyStagWindup(listed) : listed;
    const atFront = unit.row === 'front';
    const advance = { kind: 'advanceSelf', lines: 1 } as const;
    const canAdvance = !atFront && !isPinned(unit) && advanceHeroBy(heroes, unit, 1)
      .some(foe => foe.uid === unit.uid && foe.row !== unit.row);
    if (move.name === STAG_ANTLER_CHARGE) {
      if (atFront) return { index, move: { ...move, effects: move.effects.filter(effect => effect.kind !== 'advanceSelf') } };
      if (canMakeMove(move, unit, heroes)) return { index, move };
      return { index, move: { ...move, effects: canAdvance ? [advance] : [] } };
    }
    if (move.name === STAG_WINDUP) return { index, move: { ...move, effects: canAdvance ? [advance, ...move.effects] : move.effects } };
    if (!canMakeMove(move, unit, heroes)) {
      // The windup is real telegraphing: at close range the Slam hits;
      // otherwise it fails without replacing it with another shove.
      return { index, move: { ...move, effects: canAdvance && listed.name !== STAG_SLAM && move.name !== STAG_CLAMP ? [advance] : [] } };
    }
    return { index, move };
  }
  const interrupted = taxiarchInterrupt(unit);
  if (interrupted) return { move: interrupted, index: unit.moveIndex - 1 };
  const moves = unit.taxiarch ? taxiarchMoves(liveMoves, MIKHAEL_FINAL_JUDGMENT) : liveMoves;
  const isRegional = unit.regionalMoveRegion !== undefined && liveMoves !== definition.moves && unit.phase !== 2;
  const activeMoves = isRegional && unit.row === 'front' && !isAloft(unit)
    ? moves.map(move => move.effects.some(effect => effect.kind === 'advanceSelf') &&
        move.effects.some(effect => effect.kind === 'attack' && effect.type === 'melee')
      ? { ...move, effects: move.effects.filter(effect => effect.kind !== 'advanceSelf' || effect.mountedCharge) } : move)
    : moves;
  let scheduledIndex = unit.moveIndex;
  while ((!unit.finalJudgmentCast && moves[scheduledIndex % moves.length]?.name === MIKHAEL_FINAL_JUDGMENT) ||
    (unit.apostlesGateCast && moves[scheduledIndex % moves.length]?.name === APOSTLES_GATE_NAME)) scheduledIndex++;
  // The first cast interrupts the rotation at low HP. If it doesn't end the fight,
  // later casts use the regular slot. Windup holds that slot until the beam fires.
  const scheduledRapture = moves[scheduledIndex % moves.length]?.name === MIKHAEL_FINAL_JUDGMENT;
  const firstRapture = !unit.finalJudgmentCast && unit.hp <= unit.maxHp * MIKHAEL_JUDGMENT_HP;
  const judgment = unit.phase === 2 && unit.taxiarch?.landingCol === undefined && (unit.raptureReady || firstRapture || scheduledRapture)
    ? moves.find(move => move.name === MIKHAEL_FINAL_JUDGMENT) : undefined;
  if (judgment && !unit.raptureReady) return {
    move: { ...judgment, effects: unit.statuses.malaise > 0 ? [{ kind: 'raptureWindup' }, { kind: 'soar' }] :
      [{ kind: 'raptureWindup' }, { kind: 'soar' }, { kind: 'protect', who: 'self', tier: 4, turns: 1 }] },
    index: (scheduledRapture ? scheduledIndex : unit.moveIndex) - 1,
  };
  if (judgment) return {
    move: unit.statuses.hitLimit > 0 ? { ...judgment, effects: judgment.effects.map(effect =>
      effect.kind === 'attack' ? { ...effect, hits: 1 } : effect) } : judgment,
    index: scheduledRapture ? scheduledIndex : unit.moveIndex - 1,
  };
  if (unit.taxiarch) {
    const move = moves[scheduledIndex % moves.length];
    if (move) return { move, index: scheduledIndex };
  }
  const available = activeMoves
      .map((_, step) => {
        const index = scheduledIndex + step;
        const original = activeMoves[index % activeMoves.length];
        if (original?.name === MIKHAEL_FINAL_JUDGMENT ||
            (unit.heroId === 'judgmentEngine' && original?.name === JUDGMENT_SPEAR_OF_HEAVEN && !unit.judgmentSpearReady) ||
            (original?.name === RUTHLESS_SUN && !hasKemorReleasedSun(unit))) return { move: undefined, index };
        if (!original || !(unit.statuses.malaise > 0 || unit.statuses.hitLimit > 0)) return { move: original, index };
        const effects = original.effects
          .filter((effect, i) => !(unit.statuses.malaise > 0 && (effect.kind === 'wrath' || effect.kind === 'might' || effect.kind === 'protect')) &&
          !(unit.statuses.hitLimit > 0 && original.name === MIKHAEL_SKY_CHARGE && i < original.effects.length - 1))
          .map(effect => unit.statuses.hitLimit > 0 && effect.kind === 'attack' && effect.hits > 1
            ? { ...effect, hits: 1 } : effect);
        return { move: effects.length ? { ...original, effects } : undefined, index };
      })
      .filter((planned): planned is PlannedMove =>
        planned.move !== undefined && canMakeMove(planned.move, unit, heroes));
  const next = available[0];
  // His spear finisher pushes the fight to Horizon. Recover one line without
  // skipping to Divine Shield and resetting back to the finisher every time.
  if (unit.heroId === 'archangelMikhael' && unit.phase === 2 && unit.row === 'horizon' && next?.index !== scheduledIndex) {
    return { move: { name: 'Regain Formation', effects: [] }, index: scheduledIndex - 1 };
  }
  // In melee, Tyrell follows the authored rotation; at range he prioritizes a way in.
  if (unit.heroId === TYRELL_ID && unit.row === 'front') return next ?? null;
  // A scheduled ward, takeoff or gate cast takes precedence over a recovery charge.
  if (next && (next.move.name === RUTHLESS_SUN || isAloft(unit) || isSoaring(next.move) || next.move.effects.some(effect =>
    effect.kind === 'heavenGates' || (next.index === unit.moveIndex && effect.kind === 'protect' && effect.turns !== undefined)))) return next;
  return available.find(({ move }) => move.effects.some(effect => effect.kind === 'advanceSelf')) ?? next ?? null;
};

/**
 * A readied combo's follow-up (Bowling Strike), wherever it sits in the rotation.
 * Pin Set comes right before it, so the rotation already lands there; the Inertia
 * Shatter sits elsewhere, so the strike borrows this turn and the rotation resumes after.
 */
const comboFollowUp = (unit: HeroUnit, heroes: readonly HeroUnit[]): PlannedMove | null => {
  if (!unit.bowlingReady) return null;
  const moves = movesForHeroPhase(unit, getHero(unit.heroId));
  if (moves[unit.moveIndex % moves.length]?.bowlingCombo === 'followUp') return null;
  const move = moves.find(candidate => candidate.bowlingCombo === 'followUp');
  return move && canMakeMove(move, unit, heroes) ? { move, index: unit.moveIndex - 1 } : null;
};

/** Phase two gets one beat per turn. Grounding can interrupt the flight combo. */
function planRioHalfRotation(unit: HeroUnit, heroes: readonly HeroUnit[], playerLine: number): PlannedMove | null {
  if (!unit.rioMidlinePhase || !unit.rioAirKit) return null;
  const step = unit.rioHalfRotation;
  if (!step) return !unit.rioTwinLightningUsed && unit.hp * 2 <= unit.maxHp
    ? { move: rioMidlineLightning, index: unit.moveIndex - 1, rioHalfNext: 'skies' }
    : null;
  const moves = movesForHeroPhase(unit, getHero(unit.heroId));
  const takeoff = moves.find(move => move.name === 'Heavenly Drive')!;
  const dive = moves.find(move => move.name === 'Heavenly Dive')!;
  const talons = moves.find(move => move.name === 'Thunder Talons')!;
  const guard = moves.find(move => move.name === 'Storm Wings')!;
  const next = (move: HeroMove, rioHalfNext: RioHalfRotation): PlannedMove => ({ move, rioHalfNext, index: unit.moveIndex - 1 });
  if (step === 'takeoff') return next(takeoff, 'cast');
  if (step === 'ground') return next(playerLine > 0 ? RIO_THUNDERCRY_MOVE : canMakeMove(talons, unit, heroes) ? talons : guard, 'takeoff');
  if (!isAloft(unit)) return next(takeoff, step);
  const skies = unit.rioSkiesSeals ? rioLingeringTwinSkies : rioTwinSkies;
  if (step === 'skies') return next(skies, 'dive');
  if (step === 'dive') return next(dive, 'ground');
  return unit.rioTwinLightning ? next(skies, 'dive') : next(rioMidlineRecast, 'skies');
}

/** Ranged and magic moves still go past a barrel. Only a blocked melee march can swing at it. */
export function plannedHeroMove(unit: HeroUnit, heroes: readonly HeroUnit[], objects: readonly FieldObject[] = [], context?: (Pick<CombatState, 'travelRows' | 'turn'> & Partial<Pick<CombatState, 'player'>>)): PlannedMove | null {
  if ((unit.frozenTurns ?? 0) > 0 || (unit.stunTurns ?? 0) > 0) return null;
  if (unit.artusPriest) {
    const king = leoKingOf(unit, heroes);
    return king ? artusPriestMoveOf(unit, king) : null;
  }
  if (unit.artusSupport) {
    const summonField = () => [...heroes, ...fieldUnitAnchors({ fieldObjects: objects })];
    const index = unit.moveIndex;
    if (!unit.summonedOnceIds?.includes(TYRELL_ID))
      return { move: canMakeMove(ARTUS_CALL, unit, summonField()) ? ARTUS_CALL : ARTUS_DEFEND, index: -1 };
    const canCallLeo = () => unit.hp * (unit.artusEarlyLeo ? 2 : 4) <= unit.maxHp && canMakeMove(ARTUS_CALL_PRIEST, unit, summonField());
    if (tyrellOf(unit, heroes)) {
      if (unit.artusEarlyLeo && canCallLeo()) return { move: ARTUS_CALL_PRIEST, index: index - 1 };
      const move = ARTUS_ORDERS[index % ARTUS_ORDERS.length]!;
      return { move: move === ARTUS_RECOVERY && (unit.artusRecovery || unit.hp >= unit.maxHp) ? ARTUS_DEFEND : move, index };
    }
    if (!unit.artusTookOver) return { move: ARTUS_TAKEOVER, index: -1 };
    if (unit.artusExecutionReady) return { move: ARTUS_EXECUTION, index: index - 1 };
    if (canCallLeo()) return { move: ARTUS_CALL_PRIEST, index: index - 1 };
    const leoPin = heroes.find(hero => hero.artusPriest && hero.hp > 0 && hero.summonerUid === unit.uid)?.artusPinTurn;
    if (context?.player?.statuses.pin && leoPin !== undefined &&
        leoPin !== unit.artusExecutionPinTurn && context.turn - leoPin <= 1) {
      if (unit.row === 'front') return { move: ARTUS_EXECUTION_WINDUP, index: index - 1 };
      const lines = rowDepth(unit.row);
      if (advanceHeroBy(summonField(), unit, lines).some(hero => hero.uid === unit.uid && hero.row === 'front'))
        return { move: { ...ARTUS_EXECUTION_WINDUP, effects: [{ kind: 'advanceSelf', lines }, ...ARTUS_EXECUTION_WINDUP.effects] }, index: index - 1 };
    }
    const strikes = movesForHeroPhase(unit, getHero(unit.heroId)).filter(move => move.effects.some(effect => effect.kind === 'attack'));
    const rotation = [...strikes, ARTUS_SOLO_DEFEND, ARTUS_BACK_STEP, ARTUS_RETURN_CHARGE];
    const planned = rotation[index % rotation.length]!;
    if (planned === ARTUS_RETURN_CHARGE) return { move: planned, index };
    return { move: unit.row === 'front' ? planned : ARTUS_CLOSE, index: unit.row === 'front' ? index : index - 1 };
  }
  if (unit.heroId === 'kemor' && unit.hp > 0 && (isKemorHovering(unit) ||
    (unit.ruthlessSun === undefined && unit.hp <= unit.maxHp * RUTHLESS_SUN_HP))) {
    const held = unit.ruthlessSunTurns ?? unit.ruthlessSun ?? 0;
    const holdTurn = held + 1;
    const move = held >= RUTHLESS_SUN_HOLD_TURNS || queuesEarlyRuthlessSun(unit)
      ? ruthlessSunMove(3, ruthlessSunPower(held))
      : ruthlessSunMove(holdTurn === 1 ? 1 : 2, ruthlessSunPower(holdTurn), holdTurn,
        ruthlessSunWard(unit.ruthlessSunWardSize, sunWardRemaining(unit)));
    return { move, index: unit.moveIndex - 1 };
  }
  if (unit.inertiaReady) {
    const moves = movesForHeroPhase(unit, getHero(unit.heroId));
    const index = unit.moveIndex;
    const move = moves[index % moves.length];
    if (move?.effects.some(effect => effect.kind === 'inertiaShatter')) return { move, index };
  }
  if (unit.heroId === 'grandGriffon' && unit.rioAirKit) {
    const phase = planRioHalfRotation(unit, heroes, rosterVillainLine({ travelRows: context?.travelRows ?? 0 }));
    if (phase) return phase;
    if (!unit.rioMidlinePhase && !unit.rioTwinSkiesUsed && isAloft(unit) && unit.hp * 2 < unit.maxHp) return { move: rioTwinSkies, index: unit.moveIndex - 1 };
    if (!unit.rioMidlinePhase && !unit.rioTwinLightningUsed && (unit.rioAloftLightning ? isAloft(unit) : !isAloft(unit) && unit.rioLightningReady)) return { move: rioTwinLightning, index: unit.moveIndex - 1 };
  }
  const followUp = comboFollowUp(unit, heroes);
  if (followUp) return followUp;
  if (unit.boltReloadPending) {
    const moves = movesForHeroPhase(unit, getHero(unit.heroId));
    const next = moves[unit.moveIndex % moves.length];
    // Keep authored reload bonuses (e.g. the Musketeer's Guard) without reloading twice.
    if (next?.name === 'Reload' && !next.effects.some(effect => effect.kind === 'attack')) return { move: next, index: unit.moveIndex };
    return { move: { name: 'Reload', effects: [] }, index: unit.moveIndex - 1 };
  }
  if (unit.heroId === 'sloth' && !unit.inertiaReady && !unit.bowlingReady) {
    const loss = inertiaTurnLoss(unit);
    // Only a substantial new record can move Inertia forward in the rotation.
    if (loss >= unit.maxHp * 0.1 && loss > (unit.inertiaDamageRecord ?? 0)) {
      const moves = movesForHeroPhase(unit, getHero(unit.heroId));
      const index = moves.findIndex(move => move.effects.some(effect => effect.kind === 'inertiaGather'));
      if (index >= 0) {
        const offset = (index - unit.moveIndex % moves.length + moves.length) % moves.length;
        return { move: moves[index]!, index: unit.moveIndex + offset };
      }
    }
  }
  const signature = approvedSignatureMove(unit, heroes, context);
  if (signature) return { move: signature, index: unit.moveIndex - 1 };
  // Use the authored slot even from Midline, where its normal melee attack cannot reach.
  // Consume the slot so a prolonged Midline position won't pin his rotation to Thundercry.
  if (unit.heroId === 'grandGriffon' && unit.rioThundercry && !isAloft(unit) && rosterVillainLine({ travelRows: context?.travelRows ?? 0 }) === 1) {
    const moves = movesForHeroPhase(unit, getHero(unit.heroId));
    const slot = moves[unit.moveIndex % moves.length];
    if (slot?.name !== 'Heavenly Dive' && slot?.effects.some(effect => effect.kind === 'attack' && effect.type === 'melee'))
      return { move: RIO_THUNDERCRY_MOVE, index: unit.moveIndex };
  }
  const scheduled = plannedHeroMoveInFormation(unit, heroes, objects);
  // Repel spends the attack's scheduled turn. It never adds a second action
  // or overrides a distinct reload, support action or pre-authored shove.
  const original: PlannedMove | null = scheduled && unit.siegeCloseKnockback && unit.row === 'front' &&
    !isAloft(unit) && scheduled.move.closeRangeShove
    ? { ...scheduled, move: SIEGE_REPEL }
    : scheduled;
  // Snapshot the launch lane before Ashfall advances, for both intent and impact.
  const normal = unit.heroId === "kemor" && original?.move.name === KEMOR_MOVES.land ? {
    ...original, move: { ...original.move, effects: original.move.effects.map(effect =>
      effect.kind === "attack" ? { ...effect, amount: effect.amount + ASHFALL_DAMAGE_PER_LANE * rowDepth(unit.row) } : effect) },
  } : original;
  if (normal?.move.name === RUTHLESS_SUN) return normal;
  const taunt = tauntingSummon(unit, objects);
  if (taunt && !normal?.move.effects.some(effect => effect.kind === 'attack' && effect.type !== 'melee')) {
    const close = normal?.move.effects.some(effect => effect.kind === 'attack' && effect.type === 'melee')
      ? normal : plannedHeroMoveInFormation({ ...unit, row: 'front' }, heroes);
    const attacks = close?.move.effects.filter(effect => effect.kind === 'attack' && effect.type === 'melee');
    if (close && attacks?.length && (!normal || normal.index !== unit.moveIndex ||
      normal.move.effects.some(effect => effect.kind === 'attack' && effect.type === 'melee'))) {
      return { index: close.index, fieldTargetUid: taunt.uid, move: { name: 'Attack ' + FIELD_OBJECTS[taunt.kind].name,
        effects: [...attacks, ...close.move.effects.filter(effect => effect.kind === 'knockBack')] } };
    }
  }
  if (usesHybridFormation(unit) && unit.row === 'back' && !isAloft(unit) && normal?.index !== unit.moveIndex) {
    const field = [...heroes, ...fieldUnitAnchors({ fieldObjects: [...objects] })];
    const advanced = advanceHeroBy(field, unit, 1).find(hero => hero.uid === unit.uid);
    if (advanced?.row === 'front') {
      const close = plannedHeroMoveInFormation(advanced, heroes);
      if (close?.index === unit.moveIndex && close.move.effects.some(effect => effect.kind === 'attack' && effect.type === 'melee'))
        return { ...close, move: { ...close.move, effects: [{ kind: 'advanceSelf', lines: 1 }, ...close.move.effects] } };
    }
  }
  const object = blockingFieldObject(unit, objects);
  if (!object || normal?.move.effects.some(effect => effect.kind === 'attack' && effect.type !== 'melee')) return normal;
  const close = plannedHeroMoveInFormation({ ...unit, row: 'front' }, heroes);
  const attacks = close?.move.effects.filter(effect => effect.kind === 'attack' && effect.type === 'melee');
  if (!close || !attacks?.length) return normal;
  const displacement = close.move.effects.filter(effect => effect.kind === 'knockBack');
  return { index: close.index, fieldTargetUid: object.uid, move: { name: object.kind === 'explodingBarrel' ? 'Attack Barrel' : 'Attack ' + FIELD_OBJECTS[object.kind].name, effects: [...attacks, ...displacement] } };
}

/** True for a move that flies the hero up: it ends the hero's turn. */
export const isSoaring = (heroMove: HeroMove): boolean =>
  heroMove.effects.some((effect) => effect.kind === 'soar');

/** A one-turn windup or flight leaves the rest of the enemy's actions for later. */
const endsHeroActions = (move: HeroMove, actor: HeroUnit): boolean =>
  actor.artusSupport || actor.heroId === 'judgmentEngine' || actor.rioHalfRotation !== undefined || move.name === RIO_TWIN_SKIES || move.name === RIO_TWIN_LIGHTNING || !!move.signatureCombo || !!move.bowlingCombo || !!move.colossusCombo || (isSoaring(move) && !actor.yulaelLastStand) || (actor.boltReloadPending && move.name === 'Reload') ||
  move.effects.some(effect => effect.kind === 'concentratePower' || effect.kind === 'angelBarrier' || effect.kind === 'raptureWindup' || effect.kind === 'demonBarrier' || effect.kind === 'ruthlessSun' || effect.kind === 'inertiaGather' || effect.kind === 'inertiaShatter' || effect.kind === 'absorbPain' || spendsBolt(actor, effect));

/** Moves a hero with Vigor makes each heroes' turn. */
const VIGOR_ACTIONS = 2;

/** A hero's built-in traits (none for most). */
export const passivesOf = (
  unit: Pick<HeroUnit, 'heroId' | 'regionalMoveRegion' | 'trainingSniper' | 'rangerRework' | 'legacyRangerSwift' | 'godlyPassive' | 'yulaelLastStand' | 'rioAirKit' | 'reveredSovereign' | 'lightningAspect' | 'tyrellSwordsman'>
): readonly PassiveId[] => {
  const hero = getHero(unit.heroId);
  const catalog = (hero.passives ?? [])
    .filter(passive => passive !== 'longRange' || isLongRangeOn())
    .map(passive => passive === 'vigor' && unit.heroId === YULAEL_BOSS_ID && unit.yulaelLastStand
      ? 'heroicLastStand' : passive);
  // A Godly Blessing III unit adds its rolled boss passive.
  const blessed = godlyBossPassiveOf(unit.godlyPassive);
  const innate: readonly PassiveId[] = [
    ...catalog,
    ...(blessed && !catalog.includes(blessed) ? [blessed] : []),
    ...(unit.heroId === TYRELL_ID && unit.tyrellSwordsman ? ['masterSwordsman' as const] : []),
    ...(unit.heroId === 'holyKing' && unit.reveredSovereign ? ['reveredSovereign' as const] : []),
    ...(unit.heroId === 'grandGriffon' && unit.lightningAspect ? ['lightningAspect' as const] : []),
  ];
  const sturdy = unit.heroId === 'grandGriffon' && unit.rioAirKit && !innate.includes('heavy') && !innate.includes('heavy2')
    ? [...innate, 'heavy' as const] : innate;
  // Swift (+1 move) is granted per unit by run version (see rangerHasSwift).
  const traits: readonly PassiveId[] = usesRangerRework(unit) && unit.legacyRangerSwift ? [...sturdy, 'swift'] : sturdy;
  return isLongRangeOn() && usesSniperTactics(unit, hero) && !traits.includes('longRange') ? [...traits, 'longRange'] : traits;
};

/** The King's living allies get a minimum of two actions, not a second stacking Vigor. */
export const withReveredSovereignActions = (normal: number, unit: HeroUnit, heroes: readonly HeroUnit[], turn = 0): number =>
  turn > 0 && turn % REVERED_SOVEREIGN_PERIOD === 0 && unit.heroId !== 'holyKing' &&
  !isObstacle(unit) && !unit.taxiarchStar &&
  heroes.some(king => king.heroId === 'holyKing' && king.reveredSovereign && king.hp > 0)
    ? Math.max(2, normal) : normal;

/** How many moves a hero makes each enemy turn: one, plus one for Vigor or Swift. */
export const actionsOf = (unit: Pick<HeroUnit, 'heroId' | 'rangerRework' | 'legacyRangerSwift' | 'godlyPassive' | 'yulaelFocusTurns' | 'yulaelLastStand'>
  & Partial<Pick<HeroUnit, 'hp' | 'maxHp'>>): number => {
  const passives = passivesOf(unit);
  const regular = passives.includes('heroicLastStand') ? 1 + yulaelLastStandBonus(unit.hp ?? 1, unit.maxHp ?? 0)
    : passives.includes('vigor') || passives.includes('swift') ? VIGOR_ACTIONS : 1;
  return regular + (unit.heroId === YULAEL_BOSS_ID && unit.yulaelFocusTurns ? YULAEL_CONCENTRATE_ACTIONS : 0);
};

/**
 * Every move a hero will make this turn, in order: its next
 * `actionsOf` moves that it can make from where it stands, cut short
 * by a move that flies it up (see isSoaring). Empty when it has none
 * (it only advances).
 */
export const plannedHeroMoves = (
  unit: HeroUnit,
  heroes: readonly HeroUnit[],
  objects: readonly FieldObject[] = [], context?: (Pick<CombatState, 'travelRows' | 'turn'> & Partial<Pick<CombatState, 'player'>>)
): PlannedMove[] => {
  const planned: PlannedMove[] = [];
  let cursor = unit;
  // Imperative on purpose: each pick starts after the one before it.
  const budget = withReveredSovereignActions(actionsOf(unit), unit, heroes, context?.turn);
  for (let action = 0; action < budget; action += 1) {
    const next = plannedHeroMove(cursor, heroes, objects, context);
    if (!next) break;
    planned.push(next);
    if (endsHeroActions(next.move, cursor)) break;
    if (next.yulaelCombo) {
      const field = [...heroes.filter(hero => hero.uid !== cursor.uid), cursor, ...fieldUnitAnchors({ fieldObjects: [...objects] })];
      if (next.move.name === YULAEL_CHARGE && next.move.effects.length)
        cursor = advanceHeroBy(field, cursor, 2).find(hero => hero.uid === cursor.uid) ?? cursor;
      const retreat = next.move.effects.find(effect => effect.kind === 'retreatSelf');
      if (retreat) cursor = retreatYulael(field, cursor, retreat.lines, retreat.side);
      const wasFlying = isAloft(cursor);
      const flyby = wasFlying && isYulaelFlyby(next.yulaelCombo);
      cursor = { ...(flyby ? cursor : withAloft(cursor, 0)), yulaelCombo: next.yulaelCombo, yulaelScrambledMove: undefined,
        ...(next.move.name === YULAEL_BARRIER && { yulaelBarrierUsed: true }) };
      if (isSoaring(next.move)) cursor = withAloft(repositionYulael(field, cursor, 'takeoff'), ALOFT_HORIZON_LEVEL);
      else if (wasFlying) cursor = flyby ? bankYulael(field, cursor, cursor.row) : repositionYulael(field, cursor, 'landing');
    }
    if (cursor.artusPriest) {
      const barrier = next.move.effects.find(effect => effect.kind === 'artusPriestAid' && effect.aid === 'selfInvincible');
      if (barrier?.kind === 'artusPriestAid') cursor = { ...cursor, statuses: { ...cursor.statuses,
        invincible: Math.max(cursor.statuses.invincible, heroOutput(cursor, barrier.amount).amount),
      } };
    }
    cursor = { ...cursor, moveIndex: next.index + 1 };
  }
  return planned;
};

// --- SCRAMBLE ---
/**
 * SCRAMBLE on a hero: its next move becomes a random other move from
 * its moveset (seeded rng, so replays match). A hero with one move
 * keeps it.
 */
export const scrambleHero = (state: CombatState, uid: number): CombatState => {
  const unit = state.heroes.find((hero) => hero.uid === uid);
  if (!unit) return state;
  const count = movesForHeroPhase(unit, getHero(unit.heroId)).length;
  if (count < 2) return state;
  const current = (plannedHeroMove(unit, state.heroes)?.index ?? unit.moveIndex) % count;
  const others = Array.from({ length: count }, (_, index) => index).filter((index) => index !== current);
  const [moveIndex, rng] = pickOne(state.rng, others);
  return { ...updateHeroes(state, [uid], (hero) => ({ ...hero, moveIndex, ...(hero.heroId === YULAEL_BOSS_ID && { yulaelScrambledMove: true as const }) })), rng };
};

/**
 * SCRAMBLE on the villain: at its turn start, one random playable card
 * in hand plays itself, at its usual target (Imbue cards sit out: they
 * need a card to pick). The view shows a scramble first (scrambledPlay).
 */
const autoPlayScrambled = (state: CombatState): CombatState => {
  if (state.player.statuses.scramble <= 0) return state;
  const playable = state.hand
    .map((cardId, index) => ({ cardId, index }))
    .filter(({ cardId, index }) => !imbueEffectOf(cardId) && !placeEffectOf(getCard(cardId)) && canPlayCard({ ...state, equipmentAutomatic: true }, index));
  if (playable.length === 0) return state;
  const [{ cardId, index }, rng] = pickOne(state.rng, playable);
  const picked = { ...state, rng, equipmentAutomatic: true };
  const targets = targetRuleOf(cardId) === 'none' ? [] : autoTargets(picked, index);
  const played = playCard(picked, index, targets[0] ?? -1, targets.length > 0 ? targets : undefined);
  return { ...played, equipmentAutomatic: false, scrambledPlay: { cardId, turn: played.turn } };
};

/**
 * A Range hit at its proper range. Rounded (not floored) so even small
 * hits feel the bonus: 2 -> 3, 6 -> 8.
 */
const longRangeHit = (perHit: number, factor = LONG_RANGE_DAMAGE_FACTOR): number =>
  Math.round(perHit * factor);

/**
 * The villain's long-range factor at `unit`: the base bonus, plus
 * SKIRMISHER (skill tree) when the hero stands on Midline ('back').
 */
const villainLongRangeFactor = (unit: HeroUnit, picks?: readonly SkillPick[]): number =>
  LONG_RANGE_DAMAGE_FACTOR + (combatRowOf(unit) === 'back' ? lineTwoRangeBonusOf(picks) : 0);

/** Only HP lost during the current player turn counts, not damage soaked by Guard. */
const inertiaTurnLoss = (unit: HeroUnit): number =>
  unit.inertiaDamageLocked ?? Math.max(0, unit.damageTaken - (unit.inertiaDamageStart ?? unit.damageTaken));

export const inertiaGuardGain = (unit: HeroUnit): number =>
  2 * Math.max(unit.inertiaDamageRecord ?? 0, inertiaTurnLoss(unit));

/** Shatter loses half its damage for each row of distance from the player. */
export const inertiaShatterDamage = (unit: Pick<HeroUnit, 'guard' | 'row'>): number =>
  Math.round(2 * unit.guard * 0.5 ** rowDepth(unit.row));

export const inertiaShatterBurn = (guard: number, burnPercent: number): number =>
  Math.round(guard * burnPercent / 100);

/** Sloth's existing move Guard waits for his next attack, so his combos can spend it. */
const keepsComboGuard = (unit: Pick<HeroUnit, 'heroId'>): boolean => unit.heroId === 'sloth';

/** One Brace can preserve both temporary Guard pools through this turn change. */
export const settleTemporaryGuard = (unit: HeroUnit): HeroUnit => {
  const temporary = (unit.adaptiveStoneskinGuard ?? 0) + (unit.basaltLayerGuard ?? 0);
  if (!temporary || unit.bracedTemporaryGuard) return unit;
  if (unit.guard > 0 && unit.statuses.brace > 0) return {
    ...unit, bracedTemporaryGuard: true, statuses: { ...unit.statuses, brace: unit.statuses.brace - 1 },
  };
  return { ...unit, adaptiveStoneskinGuard: undefined, basaltLayerGuard: undefined,
    guard: Math.max(0, unit.guard - temporary) };
};

/** Resolves one enemy hit with its row modifier, before target defenses. */
/** The card type whose damage buff (Might or Hone) a hero attack spends; undefined keeps other buffs out. */
const heroDamageBuffType = (unit: HeroUnit, type: HeroAttackType): 'melee' | 'range' | undefined =>
  type === 'melee' && (unit.statuses.might > 0 || unit.statuses.momentum > 0) ? 'melee'
    : type === 'range' && unit.statuses.hone > 0 ? 'range' : undefined;

export const heroAttackOf = (
  unit: HeroUnit,
  effect: Extract<HeroEffect, { kind: 'attack' }>,
  debuffBonus = 0,
  legacyRangeRules = false,
  ignoresOutOfRange = false,
): { type: HeroAttackType; perHit: number; original: number } => {
  if (effect.artusExecution) {
    const { original, amount } = heroOutput(unit, artusExecutionDamage(unit));
    return { type: effect.type, perHit: amount, original };
  }
  if (effect.guardMultiplier !== undefined) {
    const damage = unit.guard * effect.guardMultiplier + Math.round(unit.hp * (effect.currentHpDamageFraction ?? 0));
    const { original, amount } = heroOutput(unit, damage);
    return { type: effect.type, perHit: amount, original };
  }
  const base = effect.fixedDamage ? effect.amount : scaleByMight(effect.amount, unit.might);
  const horizonBonus = unit.rioHorizonDive && effect.damagePerHorizonPercent && isAloft(unit)
    ? (unit.unifiedAloft ? battleDistanceOf(unit) : Math.min(3, battleDistanceOf(unit))) * effect.damagePerHorizonPercent
    : 0;
  const perHit = attackDamage(
    horizonBonus ? Math.round(base * (100 + horizonBonus) / 100) : base, unit, heroDamageBuffType(unit, effect.type), false, 1, undefined, effect.damageKind ? undefined : effect.element, debuffBonus
  );
  const factor = effect.type !== 'range' ? 1 : legacyRangeRules
    ? rowDepth(unit.row) > 0 ? LONG_RANGE_DAMAGE_FACTOR : 1
    : heroLongRangeFromBackline(unit, effect) ? 1 + LONGRANGE_DAMAGE_BONUS
      : rangeRowDamageFactor(unit.row, ignoresOutOfRange || !!effect.longshot || hasLongRangePassive(unit));
  const ranged = factor === 1 ? perHit : longRangeHit(perHit, factor);
  const ironMight = unit.heroId === WINTERFALL_BOSS_ID || unit.godlyPassive === 'ironMight' ? ironMightPercent(armorOf(unit)) : 0;
  const { original, amount } = heroOutput(unit, ironMight ? Math.round(ranged * (100 + ironMight) / 100) : ranged);
  if (unit.rioReducedDive && effect.damagePerHorizonPercent !== undefined) {
    return { type: effect.type, perHit: Math.round(amount * RIO_DIVE_DAMAGE_PERCENT / 100), original: Math.round(original * RIO_DIVE_DAMAGE_PERCENT / 100) };
  }
  return { type: effect.type, perHit: amount, original };
};

const hasShuffle = (card: CardDef) => card.effects.some(effect => effect.kind === 'shuffle' && effect.target !== 'all');
const livingBoardEnemies = (state: CombatState) => state.heroes.filter(unit => unit.hp > 0 && !unit.inReserve);

const equipmentBasePicks = (state: CombatState, cardId: CardId): number => {
  const card = getCard(cardId);
  const extra = card.targets >= 2 && (equipmentReady(state, 'target') || (card.type === 'range' && equipmentReady(state, 'scatterbell'))) ? 1 : 0;
  return hasShuffle(card) && livingBoardEnemies(state).length === 1 ? 1 : extra ? Math.min(card.targets + extra, targetsInPosition(state, cardId).length) : card.targets;
};

/** Only a card with a primary enemy target can choose a Shock-chain recipient. */
function equipmentStormChoice(state: CombatState, cardId: CardId): boolean {
  return equipmentReady(state, 'stormRosary') && targetRuleOf(cardId) !== 'none' && getCard(cardId).effects.some(effect => effect.kind === 'shock');
}

/** Repeating the primary target in the chain slot explicitly declines the optional chain. */
export const cardPicksRequired = (state: CombatState, cardId: CardId): number => equipmentBasePicks(state, cardId) + (equipmentStormChoice(state, cardId) ? 1 : 0);

const equipmentAdjacent = (a: HeroUnit, b: HeroUnit) => a.uid !== b.uid && Math.abs(rowDepth(a.row) - rowDepth(b.row)) + Math.abs(a.col - b.col) <= 1;

function shuffleTargets(state: CombatState, firstUid?: number): HeroUnit[] {
  const field = fieldWithObjects(state);
  const enemies = livingBoardEnemies(state);
  const units = enemies.filter(unit => !isCloaked(unit));
  if (enemies.length === 1) {
    return firstUid === undefined ? units.filter(unit => !isAloft(unit) && displacementDestinations(field, unit).length > 0) : [];
  }
  const first = units.find(unit => unit.uid === firstUid);
  if (firstUid !== undefined) return first ? units.filter(unit => !!shufflePair(field, first, unit)) : [];
  return units.filter((unit, i) => units.some((other, j) => i !== j && !!shufflePair(field, unit, other)));
}

const namesExecutionTarget = (card: CardDef): boolean => card.effects.some(effect => effect.kind === 'killLowerHp');
// A name can be written before the victim is weak enough to execute.
const canNameExecutionTarget = (unit: HeroUnit): boolean =>
  unit.hp > 0 && !unit.inReserve && !unit.taxiarchStar && !isCloaked(unit);

/** The card definition used by this run, including saved balance revisions. */
function issuedCard(state: CombatState, id: CardId): CardDef {
  return cardForCombat(id, undefined, state.player.legacyCardTuning, state.player.legacyScytheEbb, state.player.legacyAngelHeart, state.player.legacyWhisperblade, state.player.legacyFollowUp, state.player.legacyBash, state.player.legacyThinCut, state.player.legacyRushNightshade, state.player.legacyVeilbreaker, state.player.legacyRuinShelter);
}

/** Heroes this card may be aimed at now (every hero for untargeted cards). */
const targetsInPosition = (state: CombatState, cardId: CardId): HeroUnit[] => {
  const card = issuedCard(state, cardId);
  if (card.laneSplitPull) return livingBoardEnemies(state).filter(unit => !isCloaked(unit) && !isAloft(unit) && !unit.taxiarchStar && (unit.row === 'front' || unit.row === 'back'));
  if (card.effects.some(effect => effect.kind === 'repair')) return [];
  if (hasShuffle(card)) return shuffleTargets(state);
  if (namesExecutionTarget(card)) return state.heroes.filter(canNameExecutionTarget);
  const groundOnly = card.keywords.includes('line') || card.effects.some(effect => effect.kind === 'damage' && effect.cryobombGrid);
  const heroes = state.heroes.filter(unit => !groundOnly || !isAloft(unit));
  return legalTargets(heroes, targetRuleOf(cardId, card), card.type,
    card.effects.find(effect => effect.kind === 'push')?.rows ?? 1,
    meleeReachOf(state.player.skillPicks, state.player.legacyCombatSkills),
    card.effects.find(effect => effect.kind === 'pull')?.rows ?? 1);
};

/** Model the same free advance for aim previews and card resolution. */
export const positionForCard = (
  state: CombatState, cardId: CardId, handIndex?: number
): CombatState =>
  positionAfterCharges(state, cardId, (cardId === 'returnOfTheScythe' && state.player.legacyScytheEbb) || cardHasKeyword(cardId, handIndex === undefined ? [] : cardImbuesAt(state, handIndex), 'charge'));

function positionAfterCharges(state: CombatState, cardId: CardId, hasCharge: boolean): CombatState {
  const keywordPosition = hasCharge ? moveFree(state, 'charge') : state;
  // A leading Dispel does not move anyone, so a Charge right after it still sets where the card can reach.
  const opening = issuedCard(state, cardId).effects.find(effect => effect.kind !== 'dispel');
  return opening?.kind === 'charge' ? moveFromCard(keywordPosition, 'charge', opening.rows) : keywordPosition;
}

/**
 * Pursuit cards clear space with a Knockback, then Charge in before striking:
 * a Charge right after a push with Damage still to come. Beats before the
 * Charge resolve first (Leap Slam hits once before its Knockback).
 */
const pursuitChargeAt = (effects: readonly CardEffect[]): number =>
  effects.findIndex((advance, index) => advance.kind === 'charge' && effects[index - 1]?.kind === 'push' &&
    effects.slice(index + 1).some(strike => strike.kind === 'damage'));
function isPursuitCard(card: CardDef): boolean {
  return pursuitChargeAt(card.effects) > 0;
}

/** Grounded enemies in Cryobomb's clipped diamond, centered on the aimed unit's tile. */
const spiritBombTargets = (state: CombatState, uid: number): number[] => {
  const selected = state.heroes.find(unit => unit.uid === uid && unit.hp > 0 && !unit.inReserve && !isAloft(unit));
  if (!selected) return [];
  const bands = cryobombBlastBands({ row: selected.row, col: selected.col });
  return livingBoardEnemies(state).filter(unit => !isAloft(unit) && inCryobombBlast(unit, bands)).map(unit => unit.uid);
};

/** Grounded enemies in the selected unit's row, like Exploding Barrel's blast. */
const lineDamageTargets = (state: CombatState, uid: number): number[] => {
  const selected = state.heroes.find(unit => unit.uid === uid && !isAloft(unit));
  return selected ? livingBoardEnemies(state).filter(unit => !isAloft(unit) && combatRowOf(unit) === combatRowOf(selected)).map(unit => unit.uid) : [];
};

/** Only explicitly aimed damage or shoves can target allies; auto-aim stays on enemies. */
function alliedTargetsInPosition(state: CombatState, cardId: CardId): HeroUnit[] {
  const card = issuedCard(state, cardId);
  if (!state.fieldObjects?.length || card.laneSplitPull || isPursuitCard(card)) return [];
  if (card.effects.some(effect => effect.kind === 'repair')) return fieldUnitAnchors(state).filter(unit => unit.hp > 0);
  if (cardTargetRestriction(card) || card.keywords.includes('line') || card.effects.some(effect => effect.kind === 'damage' && effect.cryobombGrid)) return [];
  if (!card.effects.some(effect => (effect.kind === 'damage' && effect.target === 'one') ||
      (effect.kind === 'push' && effect.target !== 'all'))) return [];
  const reach = meleeReachOf(state.player.skillPicks, state.player.legacyCombatSkills);
  const canShoveTrap = card.effects.some(effect => effect.kind === 'push' && effect.target !== 'all');
  return fieldUnitAnchors(state, true, canShoveTrap).filter(unit => canReach(unit, card.type) &&
    (card.type !== 'melee' || card.reach || rowDepth(unit.row) <= reach));
}

/** Legal enemy and allied targets, from the same position the play resolves in. */
const aimedTargetsInPosition = (state: CombatState, cardId: CardId) =>
  [...targetsInPosition(state, cardId), ...alliedTargetsInPosition(state, cardId)];

const canAimAtRioSeal = (state: CombatState, cardId: CardId): boolean => {
  const card = issuedCard(state, cardId);
  const aimedProjectile = card.type === 'range' || card.type === 'magic';
  return aimedProjectile && !card.lastingTurns && !card.laneSplitPull && !cardTargetRestriction(card) &&
    !card.keywords.includes('line') && !namesExecutionTarget(card) && targetRuleOf(cardId, card) !== 'none' &&
    card.effects.some(effect => effect.kind === 'damage' && effect.target === 'one' && effect.amount > 0 && !effect.allRandomly) &&
    card.effects.every(effect => !('target' in effect) || effect.target === 'one' || isSelfEffect(effect));
};

export const targetsFor = (state: CombatState, cardId: CardId, handIndex?: number, picks: readonly number[] = []): HeroUnit[] => {
  const position = positionForCard(state, cardId, handIndex);
  if (equipmentStormChoice(state, cardId) && picks.length >= equipmentBasePicks(state, cardId)) {
    const primary = position.heroes.find(unit => unit.uid === picks[0]);
    if (primary) return position.heroes.filter(unit => unit.hp > 0 && !unit.inReserve && (unit.uid === primary.uid || equipmentAdjacent(primary, unit)));
    return rioSealTargets(position.heroes).filter(unit => unit.uid === picks[0]);
  }
  if (imbueAimOf(state, handIndex)) return targetsInPosition(position, cardId);
  if (hasShuffle(getCard(cardId))) return shuffleTargets(position, picks[0]);
  const targets = aimedTargetsInPosition(position, cardId);
  return canAimAtRioSeal(position, cardId) ? [...targets, ...rioSealTargets(position.heroes)] : targets;
};

/** Additional units in a Piercing preview, in the same order as the hit. */
export const piercingPreviewTargets = (state: CombatState, handIndex: number, uid: number): HeroUnit[] => {
  const cardId = state.hand[handIndex];
  if (cardId === undefined) return [];
  const count = equipmentPiercing(state, cardId, handIndex);
  if (!count) return [];
  const field = positionForCard(state, cardId, handIndex).heroes.filter(unit => !isDefeated(unit));
  const target = field.find(unit => unit.uid === uid);
  return target ? heroesPiercedPast(field, target, (getCard(cardId).targets ?? 1) > 1).slice(0, count) : [];
};

/**
 * The one hero an aimed card could hit, when there is only one, so the
 * card can preview its numbers for that hero before it is aimed.
 */
export const soleTargetFor = (
  state: CombatState, cardId: CardId, handIndex?: number
): HeroUnit | undefined => {
  if (targetRuleOf(cardId) === 'none') return undefined;
  const legal = targetsFor(state, cardId, handIndex);
  return legal.length === 1 ? legal[0] : undefined;
};

/**
 * True when an untargeted card would be wasted: it only acts on heroes,
 * through area effects, and none of them reach anyone (a front-row
 * sweep like Cleave while the front row stands empty).
 */
const hasCycloneTarget = (state: CombatState): boolean =>
  cardAreaTargets(state.heroes, 'cycloneCleave', meleeReachOf(state.player.skillPicks, state.player.legacyCombatSkills))
    .some(unit => !isDefeated(unit) && !unit.inReserve);

const isAreaCardWasted = (state: CombatState, cardId: CardId): boolean =>
  !affectsSelf(cardId) &&
  getCard(cardId).effects.some(
    (effect) => 'target' in effect && (effect.target === 'all' ||
      (effect.target === 'random' && !!cardTargetRestriction(getCard(cardId))))
  ) &&
  cardAreaTargets(state.heroes, cardId, meleeReachOf(state.player.skillPicks, state.player.legacyCombatSkills)).length === 0;

/**
 * True when the card in that hand slot can be played right now: it is
 * affordable and has someone to act on. A targeted card needs a legal
 * target (a pull with every back-row hero blocked cannot be played,
 * nor a Melee strike with the front row empty); an area card needs
 * someone in its reach.
 */
export const buffLockedByMalaise = (state: CombatState, cardId: CardId): boolean =>
  state.player.statuses.malaise > 0 && getCard(cardId).type === 'buff';

/** Explicit player portrait target. Enemy UIDs are nonnegative. */
export const SELF_TARGET_UID = -2;

// --- FATIGUE ---
/** Extra energy Fatigue ALL puts on the card in hand slot `index` this turn. */
export const fatigueAt = (state: CombatState, index: number): number =>
  state.handFatigue?.[index] ?? 0;

/** What the card in hand slot `index` costs right now (kills, Follow Up, Fatigue). */
/** Burn-only spells have no direct or other offensive damage effect. */
function equipmentChoirEligible(state: CombatState, card: CardDef): boolean {
  return card.type === 'magic' && card.effects.some(effect => effect.kind === 'burn' && !effect.self) &&
    !card.effects.some(effect => ['damage','frost','shock','poison','hex','bleed','reap'].includes(effect.kind)) && equipmentReady(state, 'choir');
}

const handCardCostBeforeRush = (state: CombatState, index: number): number => {
  const cardId = state.hand[index];
  if (cardId === undefined) return 0;
  const movementToll = getCard(cardId).type === 'movement' ? state.player.borrowedStats?.movementToll ?? 0 : 0;
  const fightKills = usesFightKillDiscount(cardId, state.player.legacyRushNightshade) ? state.slain + (state.priorFightKills ?? 0) : undefined;
  return movementToll + imbuedEnergyCost(cardCost(cardId, state.killsThisTurn ?? 0, state.followUpReady, state.player.legacyCombatSkills, fightKills), imbuesAt(state, index)) + fatigueAt(state, index) + (equipmentChoirEligible(state, issuedCard(state, cardId)) ? 1 : 0);
};


export const handCardUsesRush = (state: CombatState, index: number): boolean => {
  const id = state.hand[index];
  return !state.trainingInfiniteEnergy && state.player.statuses.rush > 0 &&
    id !== undefined && getCard(id).type === 'movement' && handCardCostBeforeRush(state, index) > 0;
};

export const handCardCost = (state: CombatState, index: number): number =>
  handCardUsesRush(state, index) ? 0 : handCardCostBeforeRush(state, index);

/**
 * FATIGUE ALL N: once the new hand is drawn, every card in it (only
 * those of fatigueAllType, when set) costs N more this turn, and so do
 * Charge and Back Step when Movement is hit. Then it clears.
 */
const applyFatigueAll = (state: CombatState): CombatState => {
  const amount = state.player.statuses.fatigueAll;
  if (amount <= 0) return { ...state, movementFatigue: 0 };
  const type = state.player.fatigueAllType;
  const isHit = (cardType: CardType) => type === undefined || type === cardType;
  return {
    ...state,
    handFatigue: state.hand.map((cardId, index) => fatigueAt(state, index) + (isHit(getCard(cardId).type) ? amount : 0)),
    movementFatigue: isHit('movement') ? amount : 0,
    player: { ...state.player, fatigueAllType: undefined, statuses: { ...state.player.statuses, fatigueAll: 0 } },
  };
};

const canSpendCard = (state: CombatState, handIndex: number): boolean => {
  const cardId = state.hand[handIndex];
  if (cardId === undefined || isCardDisabled(cardId, state.player.legacyStoryPolish) || (cardId === 'penumbra' && state.player.penumbraSpent) || combatOutcome(state) !== 'ongoing' || buffLockedByMalaise(state, cardId)) return false;
  const card = getCard(cardId);
  if (state.player.hp <= cardHpPayment(card, state.player.maxHp) + (state.equipmentAutomatic ? 0 : equipmentValue(state.player.equipment, 'bloodToll'))) return false;
  if ((state.mostKillsInOneHit ?? 0) < (card.requiredKillsInOneHit ?? 0)) return false;
  const movement = card.effects.find(effect => effect.kind === 'charge' || effect.kind === 'backStep');
  const hasOptionalCharge = movement?.kind === 'charge' && movement.rows !== undefined && card.effects.some(effect => effect.kind === 'damage');
  if (!isPursuitCard(card) && !hasOptionalCharge && movement && (movement.kind === 'charge' || movement.kind === 'backStep') && !hasRoomFor(state, movement.kind)) return false;
  return !!state.trainingInfiniteEnergy || handCardCost(state, handIndex) <= state.energy;
};

/** Only curse cards can be deliberately aimed at the player portrait. */
export const canPlayCardOnSelf = (state: CombatState, handIndex: number): boolean => {
  const cardId = state.hand[handIndex];
  return cardId !== undefined && !imbueAimOf(state, handIndex) && getCard(cardId).type === 'curse' && !getCard(cardId).effects.some(effect => effect.kind === 'shuffle') && canSpendCard(state, handIndex);
};

export const canPlayCard = (state: CombatState, handIndex: number): boolean => {
  const cardId = state.hand[handIndex];
  if (cardId === undefined || !canSpendCard(state, handIndex)) return false;
  const place = placeEffectOf(getCard(cardId));
  if (place) return hasPlacementRoom(state, place);
  if (cardId === 'cycloneCleave' && !state.player.legacyStoryPolish && !hasCycloneTarget(state)) return false;
  return imbueEffectOf(cardId) ? imbueSlotsFor(state, handIndex).length > 0
    : targetRuleOf(cardId) === 'none'
      ? !isAreaCardWasted(positionForCard(state, cardId, handIndex), cardId)
      : targetsFor(state, cardId, handIndex).length > 0;
};

// --- DRAWING ---

/** Moves the discard pile into a freshly shuffled draw pile. */
const reshuffleDiscard = (state: CombatState): CombatState => {
  if (!state.copies) {
    const [drawPile, rng] = shuffle(state.rng, state.discardPile);
    return { ...state, drawPile, discardPile: [], rng };
  }
  const [order, rng] = shuffle(state.rng, state.discardPile.map((_, index) => index));
  return { ...state, drawPile: order.map(index => state.discardPile[index]!), discardPile: [], rng,
    copies: { ...state.copies, draw: order.map(index => state.copies!.discard[index]!), discard: [] } };
};

/** Maximum playable cards in hand, including skill and borrowed-power bonuses. */
export const handCapacity = (player: CombatState['player']): number => {
  const endurance = enduranceHandReward(player.traits?.endurance, player.traitNodes?.endurance,
    player.legacyTraitLayout, player.legacyRetainNodes, player.legacyEnduranceDraw);
  const base = player.legacyEnduranceDraw ? Math.max(MAX_HAND_SIZE, CARDS_PER_TURN + endurance) : MAX_HAND_SIZE + endurance;
  return base + handSizeBonusOf(player.skillPicks) + (player.borrowedStats?.cardsPerTurn ?? 0);
};

/** Draws one card; with a full hand the card is discarded instead. */
const drawOne = (state: CombatState, forceOpening = false): CombatState => {
  const ready = state.drawPile.length === 0 ? reshuffleDiscard(state) : state;
  const [top, ...rest] = ready.drawPile;
  if (top === undefined) return ready;
  const copy = ready.copies?.draw[0];
  const next = { ...ready, drawPile: rest, ...(ready.copies && { copies: { ...ready.copies, draw: ready.copies.draw.slice(1) } }) };
  // DEEP POCKETS (skill tree) raises the hand limit.
  if (!forceOpening && ready.hand.length >= handCapacity(ready.player))
    return { ...next, discardPile: [...ready.discardPile, top],
      ...(next.copies && copy !== undefined && { copies: { ...next.copies, discard: [...next.copies.discard, copy] } }) };
  return addToHand(next, top, copy);
};

/** Draws `count` cards, reshuffling the discard pile when needed. */
/** Finish an emergency save's draw through the normal hand and draw-pile rules. */
export function flushEquipmentDraw(state: CombatState): CombatState {
  const count = state.player.equipmentDrawPending ?? 0;
  if (!count) return state;
  return drawCards({ ...state, player: { ...state.player, equipmentDrawPending: 0 } }, count);
}

export const drawCards = (state: CombatState, count: number): CombatState => {
  const prevented = Math.min(Math.max(0, count), state.player.fatigueDrawLoss ?? 0);
  const ready = prevented ? {
    ...state, player: { ...state.player, fatigueDrawLoss: (state.player.fatigueDrawLoss ?? 0) - prevented },
  } : state;
  return Array.from({ length: count - prevented }).reduce<CombatState>(current => drawOne(current), ready);
};

// --- HERO HELPERS ---

/** Applies `update` to the heroes whose uid is in `uids`. */
const updateHeroes = (
  state: CombatState,
  uids: readonly number[],
  update: (unit: HeroUnit) => HeroUnit
): CombatState => ({
  ...state,
  heroes: state.heroes.map((unit) =>
    uids.includes(unit.uid) ? update(unit) : unit
  ),
});

/**
 * Cleanses distinct random afflictions from each of these heroes,
 * threading the fight's rng through so the picks replay the same.
 */
const cleanseHeroes = (
  state: CombatState,
  uids: readonly number[],
  amount: number
): CombatState =>
  uids.reduce((current, uid) => {
    const unit = current.heroes.find((hero) => hero.uid === uid);
    if (!unit) return current;
    let cleansed = unit;
    let rng = current.rng;
    for (let i = 0; i < amount; i += 1) [cleansed, rng] = cleanseOne(cleansed, rng);
    return updateHeroes({ ...current, rng }, [uid], () => cleansed);
  }, state);

/** Drops summoned heroes whose summoner is gone (they fall with it). */
const withoutOrphans = (heroes: HeroUnit[]): HeroUnit[] => {
  const uids = new Set(heroes.map((unit) => unit.uid));
  const kept = heroes.filter(
    (unit) => unit.summonerUid === undefined || uids.has(unit.summonerUid)
  );
  // A summon's own summons fall too: repeat until nothing else drops.
  return kept.length === heroes.length ? kept : withoutOrphans(kept);
};

/**
 * Takes defeated heroes (and the heroes they summoned) off the field
 * and counts them as slain. An emptied front row stays empty for now:
 * melee heroes step up at the end of the heroes' turn, ranged ones hold
 * until the villain Charges.
 */
export const removeFallen = (state: CombatState): CombatState => {
  // Transform after the damage beat. A phase change is never a kill.
  const phases = [...state.heroes];
  phases.forEach((unit, index) => {
    const definition = getHero(unit.heroId);
    let phased = enterHeroSecondPhase(unit, definition);
    if (phased !== unit && state.campaignRules && phased.heroId === 'archangelMikhael') {
      phased = { ...phased, maxHp: phased.hp };
    }
    if (phased !== unit) phases[index] = definition.secondPhase?.row ? takePhaseSeat(fieldWithObjects({ ...state, heroes: phases }), phased) : phased;
  });
  // Put each defeated cannon in a bounded queue at most once. Nearby
  // cannons destroyed by the burst may be added without recursive removal.
  if (phases.some(unit => isDefeated(unit) && cannonBacklashDamage(unit))) {
    const spent = new Set<number>();
    for (;;) {
      const unit = phases.find(unit => isDefeated(unit) && !spent.has(unit.uid) && cannonBacklashDamage(unit));
      if (!unit) break;
      spent.add(unit.uid);
      const damage = cannonBacklashDamage(unit);
      if (unit.row === 'front' && state.player.hp > 0 && !isAloft(state.player)) {
        const before = state.player;
        const player = takeHit(before, damage, 'melee', false, 'blunt', unit);
        state = { ...state, player, playHistory: appendCombatHistory(state.playHistory, {
          heroId: unit.heroId, turn: state.turn, attackName: 'Powder Backlash', attackType: 'melee',
          hpLost: before.hp - player.hp, guardLost: Math.max(0, before.guard - player.guard),
          ...simulatedDamage(before, player),
        }) };
      }
      for (const summon of fieldUnitAnchors(state).filter(anchor => anchor.guard !== undefined && isNextToCannon(unit, anchor))) {
        state = hitFieldObject(state, summon.uid, { kind: 'enemy', type: 'melee', edge: 'blunt' }, damage);
      }
      phases.forEach((target, index) => {
        if (!isDefeated(target) && isNextToCannon(unit, target)) {
          phases[index] = enterHeroSecondPhase(takeHit(target, damage, 'melee', false, 'blunt', unit), getHero(target.heroId));
        }
      });
    }
  }
  const survivors = withoutOrphans(phases.filter(unit => !isDefeated(unit) && (!unit.taxiarchStar ||
    phases.some(owner => owner.uid === unit.taxiarchStar?.ownerUid && owner.hp > 0))));
  // ABANDONED OBSTACLES: when the last defender behind them falls, Walls, Gates
  // and Blockages crumble, so the fight ends instead of waiting on rubble. An
  // obstacle that never had a defender (a solo training fight) stands until broken.
  const defenderFellNow = phases.some(unit => !isObstacle(unit) && !survivors.includes(unit));
  const abandoned = defenderFellNow && survivors.length > 0 && survivors.every(isObstacle);
  let standing = abandoned ? [] : survivors;
  const departed = phases.filter(unit => !standing.includes(unit)).map(unit => abandoned && isObstacle(unit) ? { ...unit, hp: 0 } : unit);
  const fallen = departed.filter(unit => !unit.taxiarchStar && !getHero(unit.heroId).survivesDefeat && !(unit.artusPriest && unit.hp > 0));
  // A broken obstacle drops rubble, not a body: it never counts as a kill.
  const slainNow = fallen.filter(unit => !isObstacle(unit)).length;
  // Final Toll: use only surviving units as targets and do not fire a damaging bell.
  for (const vesper of fallen.filter(unit => unit.heroId === 'vesperThreeBells')) {
    const toll = movesForHeroPhase(vesper, getHero(vesper.heroId)).flatMap(move => move.effects).filter(effect => effect.kind !== 'attack');
    const tolled = toll.reduce((ready, effect) =>
      applyHeroEffect(ready, vesper, effect, { invincible: false, bleedHits: 0 }, false), { ...state, heroes: standing });
    standing = tolled.heroes;
    state = { ...state, player: tolled.player, rng: tolled.rng, timedBuffs: tolled.timedBuffs };
  }
  const killEnergy = state.player.worldCurse?.killEnergy;
  if (slainNow > 0 && killEnergy && !state.worldCurseFlags?.kill && state.player.hp > 0) {
    state = gainEnergy({ ...state, worldCurseFlags: { ...state.worldCurseFlags, kill: true } }, killEnergy, combatantBonuses(state.player).maxEnergy);
  }
  const { heavenGates, apostlesGate, ...withoutGates } = state;
  return departed.length === 0
    ? phases.some((unit, index) => unit !== state.heroes[index]) ? { ...state, heroes: phases } : state
    : {
        ...withoutGates,
        ...(heavenGates && standing.some(unit => unit.uid === heavenGates.actorUid) && { heavenGates }),
        ...(apostlesGate && standing.some(unit => unit.uid === apostlesGate.actorUid) && { apostlesGate }),
        heroes: standing,
        // RUINS: a Wall or Gate broken in the fight leaves its ruin where it stood.
        ...(!abandoned && fallen.some(unit => ruinOf(unit).length > 0) && { ruins: [...(state.ruins ?? []), ...fallen.flatMap(ruinOf)] }),
        slain: state.slain + slainNow,
        killsThisTurn: (state.killsThisTurn ?? 0) + slainNow,
        fallen: [...state.fallen, ...fallen],
      };
};

/**
 * SWEEP PAST THE HIT: an ALL affliction on a melee card without Reach covers
 * All Units while its swing only covers the Frontline, so it is its own area
 * effect, not a hit rider; it lands even when the swing hits nobody.
 */
const isSweepPastHit = (effect: CardEffect, cardDef: CardDef): boolean =>
  cardDef.type === 'melee' && !cardDef.reach && isAfflictionEffect(effect) &&
  'target' in effect && effect.target === 'all' &&
  // All Randomly strikes carry their afflictions to each target they land on.
  !cardDef.effects.some(other => other.kind === 'damage' && other.allRandomly);

/**
 * Resolves who an effect hits. `one` is the aimed hero (if still alive);
 * `all` is everyone for Reach cards and curses, the front row for melee.
 * Either way only heroes a `type` card can reach (a hero Aloft: see canReach).
 * With `isFollowThrough`, a `one` hit also lands on the aimed hero after
 * it fell to an earlier hit of the same card (see villainAttack).
 */
const resolveTargets = (
  state: CombatState,
  target: CardTarget,
  targetUid: number,
  type: CardType,
  isMelee = false,
  isFollowThrough = false,
  allowsAloft = false,
): number[] => {
  const living = state.heroes.filter((unit) => !isDefeated(unit));
  if (target === 'all')
    return areaTargets(living, isMelee, type, meleeReachOf(state.player.skillPicks, state.player.legacyCombatSkills))
      .map((unit) => unit.uid);
  const pool = isFollowThrough ? state.heroes : living;
  // A hero Aloft is out of reach of a Melee card (see canReach).
  const aimed = pool.find((unit) => unit.uid === targetUid);
  if (!aimed || isCloaked(aimed) || !(canReach(aimed, type) || (allowsAloft && isAloft(aimed)))) return [];
  // INTERCEPT: a Range shot at a unit behind the Wall hits the Wall instead.
  const wall = type === 'range' ? interceptorFor(living, aimed) : undefined;
  return [wall?.uid ?? targetUid];
};

// --- CARD EFFECTS ---

/**
 * True when a card hits `unit` at its proper range (Range at a hero
 * past the front row).
 */
export const isLongRangeShot = (unit: HeroUnit, cardDef: CardDef): boolean =>
  cardDef.type === 'range' && rowDepth(combatRowOf(unit)) > 0;

// --- RANGE BY ROW ---
export const rangeRowDamageFactor = (row: HeroUnit['row'], ignoresOutOfRange = false): number =>
  row === 'front' ? CLOSE_QUARTERS_RANGE_DAMAGE_FACTOR :
  row === OUT_OF_RANGE_ROW && !ignoresOutOfRange ? OUT_OF_RANGE_DAMAGE_FACTOR : 1;

const legacyDistanceChance = (type: CardType | HeroAttackType, row: HeroUnit['row'], bypass: boolean, legacy = false): number =>
  legacy && isOutOfRangeShot(type, row, bypass) ? OUT_OF_RANGE_HIT_CHANCE : 1;

/** Whether a shot crosses the Backline distance threshold without a bypass. */
export const isOutOfRangeShot = (
  type: CardDef['type'] | HeroAttackType,
  row: HeroUnit['row'],
  hasLongRange: boolean
): boolean =>
  !hasLongRange && OUT_OF_RANGE_TYPES.has(type) && row === OUT_OF_RANGE_ROW;

/** Distance rolls only in older replays; Aloft evasion and Accuracy still apply. */
const shotAccuracy = (
  type: CardType,
  unit: HeroUnit,
  hasLongRange: boolean,
  accuracyBonus = 0,
  accuracyFactor = 1,
  legacyRangeRules = false
): number => {
  const rangeChance = legacyDistanceChance(type, combatRowOf(unit), hasLongRange, legacyRangeRules);
  const flightEvasion = ALOFT_EVADING_TYPES.has(type) ?
    (isAloft(unit) ? ALOFT_EVASION : isKemorHovering(unit) ? RUTHLESS_SUN_HOVER_EVASION : 0) : 0;
  const chance = rangeChance * (1 - flightEvasion);
  return (chance + accuracyBonus) * accuracyFactor;
};

export const shotHitChance = (type: CardType, unit: HeroUnit, longRange: boolean, bonus = 0, factor = 1, legacyRangeRules = false) =>
  Math.min(1, shotAccuracy(type, unit, longRange, bonus, factor, legacyRangeRules)) * (1 - dodgeChanceAgainst(unit, bonus));

const usesBonusAccuracy = (type: CardType) => type === 'range' || type === 'magic';
const legacyCritChance = (player: Combatant, type: CardType, accuracy: number) =>
  player.legacyEnergyAccuracy && usesBonusAccuracy(type) ? Math.min(1, Math.max(0, accuracy - 1)) : 0;
/**
 * Rolls one shot on the fight's seeded rng (so the server's replay
 * rolls the same): true when it lands.
 */
const rollShot = (
  state: CombatState,
  chance: number
): [boolean, CombatState] => {
  const [roll, rng] = nextFloat(state.rng);
  return [roll < chance, { ...state, rng }];
};

/**
 * One villain shot at each hero in `uids`, in order. A shot that may
 * miss (Out of Range or Aloft, see shotHitChance) rolls first; a miss
 * lays nothing (no damage, no element) and counts on the hero
 * (missedShots) so the view can pop "Miss".
 * Imperative: each roll moves the rng on for the next.
 */
const shootHeroes = (
  state: CombatState,
  uids: readonly number[],
  land: (unit: HeroUnit, multiplier: number) => HeroUnit,
  cardDef: CardDef,
  hasAccuracyBonus: boolean,
  reflected?: Map<number, number>,
  dodgeDamage?: (unit: HeroUnit) => number,
): CombatState => {
  let current = state;
  for (const uid of uids) {
    if (reflected && isDefeated(current.player)) break;
    let unit = current.heroes.find((hero) => hero.uid === uid);
    if (!unit) continue;
    if (unit.heroId === 'sunCaptainAzhar' && unit.hp > 0 && unit.rosterMirageTurn !== current.turn) {
      const [mirage, rolled] = rollShot(current, AZHAR_MIRAGE_CHANCE);
      unit = { ...unit, rosterMirageTurn: current.turn };
      current = updateHeroes(rolled, [uid], () => mirage ? missShot(unit!) : unit!);
      if (mirage) continue;
    }
    if (unit.taxiarchStar && cardDef.type === 'range') {
      const { ownerUid } = unit.taxiarchStar;
      current = updateHeroes({ ...current, heroes: current.heroes.filter(hero => hero.uid !== uid) }, [ownerUid], owner => {
        if (!owner.taxiarch) return owner;
        const { star, ...halo } = owner.taxiarch;
        return star ? { ...owner, taxiarch: { ...halo, rubbleCol: owner.col } } : owner;
      });
      continue;
    }
    const landShot = (target: HeroUnit, hit: HeroUnit) => {
      if (!reflected) return updateHeroes(current, [uid], () => hit);
      const returned = retaliationOnHit(target, hit, reflected.get(uid));
      if (returned.reflectedTotal !== undefined) reflected.set(uid, returned.reflectedTotal);
      const hitPlayer = returned.damage > 0 ? takeHit(current.player, returned.damage, 'utility') : current.player;
      const burned = returned.burn > 0 ? applyBurn(hitPlayer, elementalStacks(returned.burn, 'burn', target), target) : hitPlayer;
      const player = returned.bleed > 0 ? addStatus(burned, 'bleed', returned.bleed) : burned;
      return updateHeroes({ ...current, player }, [uid], () => returned.defender);
    };
    const convertCenserMiss = () => {
      if (current.player.censerOfPassageSpent || !current.player.storyCurioRelics?.includes('censerOfPassage')) return false;
      current = { ...current, player: { ...current.player, censerOfPassageSpent: true as const } };
      current = landShot(unit, markGraze(land(unit, GRAZE_DAMAGE_FACTOR)));
      return true;
    };
    const reflectDodge = (target: HeroUnit) => {
      if (!target.yulaelParryTurns || !dodgeDamage) return;
      const damage = Math.round(dodgeDamage(target));
      if (damage > 0) current = { ...current, player: takeHit(current.player, damage, 'utility', false, undefined, target) };
    };
    const bonusAccuracy = accuracyBonusOf(current.player, cardDef.type) + (cardDef.equipmentAccuracyBonus ?? 0) + longRangeAccuracyOn(hasAccuracyBonus, unit);
    const chance = shotAccuracy(cardDef.type, unit, false, bonusAccuracy, 1, current.player.legacyRangeRules);
    let grazed = false;
    if (chance < 1) {
      const [roll, rng] = nextFloat(current.rng);
      current = { ...current, rng };
      // Only the accuracy lost to flight can be converted to a graze.
      const withoutFlight = (isAloft(unit) || isKemorHovering(unit)) && ALOFT_EVADING_TYPES.has(cardDef.type)
        ? Math.min(1, (legacyDistanceChance(cardDef.type, combatRowOf(unit), false, current.player.legacyRangeRules) + bonusAccuracy))
        : chance;
      grazed = roll >= chance && roll < chance + (withoutFlight - chance) * GRAZE_SHARE_OF_EVASIONS;
      if (roll >= chance && !grazed) {
        if (!convertCenserMiss()) {
          const flightDodge = roll < withoutFlight;
          current = landShot(unit, flightDodge && unit.yulaelParryTurns ? dodge(unit) : missShot(unit));
          if (flightDodge) reflectDodge(unit);
        }
        continue;
      }
    }
    const [evasion, rolled] = rollAttackEvasion(current, dodgeChanceAgainst(unit, bonusAccuracy));
    current = rolled;
    if (evasion === 'miss') {
      if (!convertCenserMiss()) {
        current = landShot(unit, dodge(unit));
        reflectDodge(unit);
      }
      continue;
    }
    grazed ||= evasion === 'graze';
    if (grazed) {
      current = landShot(unit, markGraze(land(unit, GRAZE_DAMAGE_FACTOR)));
      continue;
    }
    const crit = legacyCritChance(current.player, cardDef.type, chance);
    let critical = crit >= 1;
    if (crit > 0 && crit < 1) [critical, current] = rollShot(current, crit);
    current = landShot(unit, markCriticalHit(land(unit, critical ? 2 : 1), critical));
  }
  return current;
};

type AttackEvasion = 'hit' | 'graze' | 'miss';

/** A quarter of shots that would be evaded graze, using the same dodge roll. */
const rollAttackEvasion = (state: CombatState, chance: number, forecast = false): [AttackEvasion, CombatState] => {
  if (forecast || chance <= 0) return [chance >= 1 ? 'graze' : 'hit', state];
  const [roll, rng] = nextFloat(state.rng);
  return [
    roll >= chance ? 'hit' : roll >= chance * (1 - GRAZE_SHARE_OF_EVASIONS) ? 'graze' : 'miss',
    { ...state, rng },
  ];
};

const markGraze = <T extends Combatant>(target: T): T =>
  ({ ...target, grazesTaken: (target.grazesTaken ?? 0) + 1 });

/** Keep the exact roll with the hit so the view never guesses from damage. */
const markCriticalHit = <T extends Combatant>(target: T, critical: boolean): T =>
  critical ? { ...target, criticalHitsTaken: (target.criticalHitsTaken ?? 0) + 1 } : target;

export const playerRangeFactor = (unit: HeroUnit, card: CardDef, picks?: readonly SkillPick[], legacy = false, defensiveManeuvers = false): number => {
  if (card.type !== 'range') return 1;
  // The current Movement skill no longer adds projectile damage.
  if (defensiveManeuvers) picks = undefined;
  if (legacy) return isLongRangeShot(unit, card) ? villainLongRangeFactor(unit, picks) : 1;
  const row = combatRowOf(unit);
  return rangeRowDamageFactor(row, true) + (row === 'back' ? lineTwoRangeBonusOf(picks) : 0);
};

/**
 * The damage multiplier a card gets from the hero it is aimed at (1
 * when the target adds nothing). Today only a long-range shot does.
 */
export const targetDamageFactor = (
  unit: HeroUnit,
  cardDef: CardDef,
  picks?: readonly SkillPick[],
  legacyCombatSkills = false,
  legacyRangeRules = false,
  defensiveManeuvers = false,
): number =>
  playerRangeFactor(unit, cardDef, picks, legacyRangeRules, defensiveManeuvers) *
  skillTargetFactor(unit, cardDef, picks, legacyCombatSkills) *
  longRangeDamageFactor(unit, cardDef);

// --- LONGRANGE ---
/** True when a hero stands in the Backline (the farthest line). */
const isBacklineTarget = (unit: HeroUnit): boolean => combatRowOf(unit) === OUT_OF_RANGE_ROW;

/** Longrange's Accuracy bonus: only when the card targets a hero in the Backline. */
const longRangeAccuracyOn = (hasLongRange: boolean, unit: HeroUnit): number =>
  hasLongRange && isBacklineTarget(unit) ? CARD_ACCURACY_BONUS : 0;

/** Longrange's flat +25% damage against a hero in the Backline. */
const longRangeDamageFactor = (unit: HeroUnit, cardDef: CardDef): number =>
  cardDef.keywords.includes('longRange') && isKeywordOn('longRange') && isBacklineTarget(unit) ? 1 + LONGRANGE_DAMAGE_BONUS : 1;

/**
 * GUARD BREAK / FLESH WOUND (skill tree): a Blunt Melee card hits a hero
 * with Guard or Armor harder; a Sharp one hits a hero with neither harder.
 */
const skillTargetFactor = (unit: HeroUnit, cardDef: CardDef, picks?: readonly SkillPick[], legacyCombatSkills = false): number => {
  // SNIPER (skill tree): Range past the Frontline.
  if (cardDef.type === 'range' && unit.row !== 'front') return 1 + sniperBonusOf(picks);
  if (cardDef.type !== 'melee') return 1;
  const lunging = !legacyCombatSkills && unit.row !== 'front' && meleeReachOf(picks) > 0 ? LUNGE_DAMAGE_BONUS : 0;
  const isProtected = unit.guard > 0 || armorOf(unit) > 0;
  if (cardDef.edge === 'blunt' && isProtected) return 1 + guardBreakBonusOf(picks) + lunging;
  if (cardDef.edge === 'sharp' && !isProtected) return 1 + fleshWoundBonusOf(picks) + lunging;
  return 1 + lunging;
};

/**
 * Every multiplier on one play's damage at one hero, combined: the
 * villain's own (Charge's Momentum, Weaken) times the target's (a long
 * Range shot). Rounded to 2 places for showing; 1 means none.
 */
export const playDamageFactor = (
  attacker: Combatant,
  unit: HeroUnit,
  cardDef: CardDef,
  isRampage = cardDef.keywords.includes('rampage')
): number => {
  const factor =
    (1 + directHitBonus(attacker, cardDef.type, cardDef.element, cardDef.edge, cardDef.projectile).percent / 100) * elementalDamageFactor(attacker, cardDef.element) *
    damageFactorOf(attacker, cardDef.type, isRampage, cardDef.edge) *
    targetDamageFactor(unit, cardDef, attacker.skillPicks, attacker.legacyCombatSkills, attacker.legacyRangeRules, attacker.defensiveManeuvers) * taxiarchMagicFactor(unit, cardDef.type);
  return Math.round(factor * 100) / 100;
};

/** One villain hit on a hero: a Range card at a back-row hero hits harder. */
export const cardHitOn = (
  unit: HeroUnit,
  perHit: number,
  cardDef: CardDef,
  picks?: readonly SkillPick[],
  legacyCombatSkills = false,
  legacyRangeRules = false,
  defensiveManeuvers = false,
): number => {
  const factor = playerRangeFactor(unit, cardDef, picks, legacyRangeRules, defensiveManeuvers);
  return Math.round((factor === 1 ? perHit : longRangeHit(perHit, factor)) * skillTargetFactor(unit, cardDef, picks, legacyCombatSkills));
};

/**
 * SHOCKWAVE preview: every hero a card's one-target Melee strike would
 * Cleave into right now, or null when the card would not Cleave.
 */
export const cleaveTargetsOf = (state: CombatState, cardId: CardId): HeroUnit[] | null => {
  const cardDef = getCard(cardId);
  const isStrike = cardDef.effects.some((e) => e.kind === 'damage' && e.target === 'one');
  const isCleave = !cardDef.reach && isStrike &&
    hasMomentumFor(state.player, cardDef.type) && hasMomentumCleave(state.player.skillPicks);
  if (!isCleave) return null;
  const living = state.heroes.filter((unit) => !isDefeated(unit));
  return areaTargets(living, true, cardDef.type, meleeReachOf(state.player.skillPicks, state.player.legacyCombatSkills));
};

/**
 * Deals `hits` hits of villain attack damage to the targets. FOLLOW
 * THROUGH: a volley at one hero keeps landing after the hero falls,
 * until the card is done. HP stays at 0, so this changes no outcome;
 * it only adds overkill to damageTaken, so every hit of the volley still
 * shows its number. Fallen heroes leave when the card resolves.
 */
type HitObserver = (before: CombatState, after: CombatState) => void;

/** Use the card's normal range roll, but only one HP per hit on this ally. */
function strikeAlliedUnit(state: CombatState, uid: number, cardId: CardId, effect: Extract<CardEffect, { kind: 'damage' }>, hasAccuracyBonus: boolean) {
  const target = alliedTargetsInPosition(state, cardId).find(unit => unit.uid === uid);
  if (!target || effect.amount <= 0) return state;
  const { type } = getCard(cardId);
  const bonus = accuracyBonusOf(state.player, type) + longRangeAccuracyOn(hasAccuracyBonus, target);
  const accuracy = shotAccuracy(type, target, false, bonus, 1, state.player.legacyRangeRules);
  let current = state;
  const hits = volleyHitsOf(effect.hits, type, state.player);
  for (let i = 0; i < hits; i += 1) {
    if (!current.fieldObjects?.some(unit => unit.uid === uid)) break;
    const [lands, rolled] = accuracy >= 1 ? [true, current] : rollShot(current, accuracy);
    current = lands ? hitFieldObject(rolled, uid, { kind: 'card', cardId }, effect.amount) : rolled;
  }
  return current;
}

const villainAttack = (
  state: CombatState,
  effect: Extract<CardEffect, { kind: 'damage' }>,
  targetUid: number,
  cardDef: CardDef,
  play: PlayContext,
  observeHit?: HitObserver
): CombatState => {
  const isMelee = !cardDef.reach;
  const flatDamage = equipmentDamageBonus(state, cardDef);
  const damageFor = (unit?: Combatant, extra = 0) => Math.floor(imbuedDirectDamage(attackDamage(
    cardDamageWithGuard(effect.amount + flatDamage + extra + (effect.fromAfflictions && unit ? totalAfflictionStacks(unit) : 0), play.bashGuard ?? state.player.guard, effect.guardBonus, effect.bash),
    state.player,
    cardDef.type,
    play.isRampage,
    hitsPerPlay(cardDef),
    cardDef.edge,
    cardDef.element,
    0,
    cardDef.projectile,
  ), play.directDamagePercent) * equipmentDirectPercent(state, cardDef) / 100 * (1 + (play.worldAttackPercent ?? 0) / 100));
  // SHOCKWAVE (skill tree): with Momentum, a Melee strike Cleaves.
  const isCleave =
    isMelee && !effect.allRandomly &&
    effect.target === 'one' &&
    hasMomentumFor(state.player, cardDef.type) &&
    hasMomentumCleave(state.player.skillPicks);
  const isLine = !effect.cryobombGrid && effect.target === 'one' && cardDef.keywords.includes('line');
  const isFollowThrough = effect.target === 'one' && !effect.allRandomly && !isCleave && !isLine;
  const perHit = damageFor();
  const bypass = play.pierceCount > 0 ? true : play.penetrates ? 'penetrate' : false;
  const hits = volleyHitsOf(effect.hits, cardDef.type, state.player);
  const restriction = cardTargetRestriction(cardDef);
  return Array.from({ length: hits }).reduce<CombatState>((current) => {
    // RANDOMLY: this hit's hero is rolled now, so each hit picks anew.
    const [aim, rolled] =
      effect.target === 'random'
        ? randomAim(current, isMelee, cardDef.type, restriction)
        : [{ target: isCleave ? 'all' as const : effect.target, uid: targetUid }, current];
    const targets = effect.cryobombGrid ? spiritBombTargets(rolled, aim.uid)
      : isLine ? lineDamageTargets(rolled, aim.uid)
      : restriction && aim.target === 'all' ? legalTargets(rolled.heroes, restriction, cardDef.type).map(unit => unit.uid)
      : resolveTargets(rolled, aim.target, aim.uid, cardDef.type, isMelee, isFollowThrough, cardDef.targetsAloft);
    const aims = targets.filter(uid => !play.taxiarchEvasions?.has(uid));
    const reach = meleeReachOf(rolled.player.skillPicks, rolled.player.legacyCombatSkills);
    const leadingEffect = cardDef.effects[0];
    const hitsInReach = isMelee && leadingEffect?.kind === 'pull' && leadingEffect.target !== 'all' && aim.target === 'one'
      ? aims.filter(uid => rolled.heroes.some(unit => unit.uid === uid && rowDepth(unit.row) <= reach))
      : aims;
    const pierceBase = effect.fromAfflictions ? damageFor(rolled.heroes.find(unit => unit.uid === aim.uid)) : perHit;
    let equipmentBonusUsed = false;
    const opening = () => !rolled.equipmentResolution?.damage && !equipmentBonusUsed ? equipmentOpeningDamageBonus(rolled, cardDef) : 0;
    const scaledHit = (unit: HeroUnit, extra: number) => cardHitOn(unit, extra || effect.fromAfflictions ? damageFor(unit, extra) : perHit,
      cardDef, state.player.skillPicks, state.player.legacyCombatSkills, state.player.legacyRangeRules, state.player.defensiveManeuvers);
    const struckBase = shootHeroes(rolled, hitsInReach,
      (unit, factor) => {
        const extra = opening();
        if (extra) equipmentBonusUsed = true;
        return taxiarchAwareHit(unit, scaledHit(unit, extra) * factor, cardDef, bypass, state.player, play.shockAttack);
      },
      cardDef,
      play.hasAccuracyBonus,
      play.reflected,
      unit => scaledHit(unit, opening()),
    );
    let struck = equipmentBonusUsed ? { ...struckBase, equipmentResolution: { ...struckBase.equipmentResolution, damage: true } } : struckBase;
    if (equipmentBonusUsed && cardDef.effects.some(effect => effect.kind === 'charge')) struck = spendEquipmentRule(struck, 'chargeDamage');
    if (equipmentBonusUsed && cardDef.effects.some(effect => effect.kind === 'rush')) struck = spendEquipmentRule(struck, 'rushDamage');
    observeHit?.(rolled, struck);
    if (effect.healTargetMaxHpOnKill && aim.target === 'one' && hitsInReach.includes(aim.uid)) {
      const victim = rolled.heroes.find(unit => unit.uid === aim.uid);
      const after = struck.heroes.find(unit => unit.uid === aim.uid);
      if (victim && !isDefeated(victim) && after && isDefeated(after)) {
        struck = { ...struck, player: heal(struck.player, victim.maxHp) };
      }
    }
    let afterHit = !effect.cryobombGrid && !isLine && !effect.allRandomly && play.pierceCount > 0 && aim.target === 'one' && hitsInReach.includes(aim.uid)
      ? pierceBehind(struck, aim.uid, Math.floor(pierceBase * PIERCE_DAMAGE_FACTOR), cardDef, play.hasAccuracyBonus, play.pierceCount, play.reflected, play.shockAttack)
      : struck;
    if (afterHit !== struck) observeHit?.(struck, afterHit);
    if (cardDef.edge === 'blunt' && !afterHit.player.crucibleMittSpent && !isDefeated(afterHit.player)) {
      const guard = equipmentValue(afterHit.player.equipment, 'crucibleFirstBluntGuard');
      if (guard > 0 && hasLandedHit(rolled, afterHit)) {
        const finished = { ...afterHit, player: { ...addResolvedGuard(afterHit.player, guard), crucibleMittSpent: true as const } };
        observeHit?.(afterHit, finished);
        afterHit = finished;
      }
    }
    // Count fresh defeats from this hit, including its piercing damage.
    const kills = afterHit.heroes.filter((hero, index) =>
      hero.hp === 0 && (current.heroes[index]?.hp ?? 0) > 0
    ).length;
    return kills > (current.mostKillsInOneHit ?? 0)
      ? { ...afterHit, mostKillsInOneHit: kills }
      : afterHit;
  }, state);
};

/**
 * Rolls a Randomly hit's hero on the fight's seeded rng: any living hero
 * the card can reach (Melee: the front row). Nobody to hit, no aim.
 */
const randomAim = (
  state: CombatState,
  isMelee: boolean,
  type: CardType,
  restriction?: ReturnType<typeof cardTargetRestriction>,
): [{ target: CardTarget; uid: number }, CombatState] => {
  const living = state.heroes.filter((unit) => !isDefeated(unit));
  const eligible = restriction ? legalTargets(living, restriction, type)
    : areaTargets(living, isMelee, type, meleeReachOf(state.player.skillPicks, state.player.legacyCombatSkills));
  const pool = eligible.filter(unit => !isCloaked(unit));
  if (pool.length === 0) return [{ target: 'one', uid: -1 }, state];
  const [picked, rng] = pickOne(state.rng, pool);
  return [
    { target: 'one', uid: picked.uid },
    { ...state, rng },
  ];
};

/**
 * A Piercing hit's second half: the same hit (scaled by
 * PIERCE_DAMAGE_FACTOR) on the nearest living heroes behind the target
 * (any column) up to the numbered cap, each rolled for range and dodge separately.
 * Nobody in line, nothing happens.
 */
const pierceBehind = (
  state: CombatState,
  targetUid: number,
  amount: number,
  cardDef: CardDef,
  hasAccuracyBonus: boolean,
  count: number,
  reflected?: Map<number, number>,
  shockAttack?: ShockAttack,
): CombatState => {
  const target = state.heroes.find((unit) => unit.uid === targetUid);
  if (!target) return state;
  const living = state.heroes.filter((unit) => !isDefeated(unit));
  const inLineUids = heroesPiercedPast(living, target, (cardDef.targets ?? 1) > 1).slice(0, count).map((unit) => unit.uid);
  return shootHeroes(
    state,
    inLineUids,
    // Each linked target takes a Piercing hit (no Armor, Protection or Guard).
    (unit, factor) =>
      taxiarchAwareHit(unit, cardHitOn(unit, amount, cardDef, state.player.skillPicks, state.player.legacyCombatSkills, state.player.legacyRangeRules, state.player.defensiveManeuvers) * factor, cardDef, true, state.player, shockAttack),
    cardDef,
    hasAccuracyBonus,
    reflected,
    unit => cardHitOn(unit, amount, cardDef, state.player.skillPicks, state.player.legacyCombatSkills, state.player.legacyRangeRules, state.player.defensiveManeuvers),
  );
};

/**
 * One card hit on a hero, plus whatever the card's element lays on
 * every hit (ELEMENT_ON_HIT: Ice adds Frost).
 */
const elementalHit = <T extends Combatant>(
  unit: T,
  amount: number,
  cardDef: CardDef,
  bypass: boolean | 'penetrate',
  attacker: Combatant,
  countDamageShock?: () => boolean,
): T => {
  const hit = takeHit(unit, Math.round(amount), cardDef.type, bypass, undefined, attacker, countDamageShock);
  // A hit for 0 (all Armor or Protection) carries no element, unless
  // RELENTLESS (skill tree) lets afflictions ride even a blocked hit.
  const isLanded =
    hit.damageTaken > unit.damageTaken || hit.guard < unit.guard || afflictsThroughBlocksOf(attacker.skillPicks);
  const onHit = cardElementOnHit(cardDef);
  return onHit && isLanded ? addStatus(hit, onHit.status, elementalStacks(onHit.amount + scornBonus(attacker, onHit.status) + equipmentValue(attacker.equipment, onHit.status), onHit.status, attacker), attacker) : hit;
};

/**
 * Reap: damage equal to the target's hex times the multiplier, plus the
 * card type's buff (Surge for a Magic reap).
 */
/** Apply phase-only resistance, then resolve a potential ring crack from the original hit. */
const taxiarchAwareHit = (unit: HeroUnit, raw: number, card: CardDef, bypass: boolean | 'penetrate', attacker: Combatant, shockAttack?: ShockAttack): HeroUnit =>
  taxiarchCardHit(unit, elementalHit(unit, raw * taxiarchMagicFactor(unit, card.type), card, bypass, attacker, shockAttack && (() => shockAttack(unit.uid))), card.type, raw);

/** Resolve a stack payoff as a normal hit; Bleed Burst consumes its fuel on contact. */
const reapStacks = (
  state: CombatState,
  effect: Extract<CardEffect, { kind: 'reap' }>,
  targetUid: number,
  cardDef: CardDef,
  hasAccuracyBonus: boolean,
  reflected?: Map<number, number>,
  damagePercent = 0,
  shockAttack?: ShockAttack,
): CombatState => {
  const bonus = 1 + damagePercent / 100;
  const scaledHit = (unit: HeroUnit) => {
    if (!effect.consumeBleed) return reapDamage(unit.statuses.hex, effect.multiplier, state.player) * bonus;
    if (!unit.statuses.bleed) return 0;
    const damage = attackDamage(unit.statuses.bleed * effect.multiplier, state.player, cardDef.type, false, 1, cardDef.edge, cardDef.element, 0, cardDef.projectile);
    return cardHitOn(unit, damage, cardDef, state.player.skillPicks, state.player.legacyCombatSkills, state.player.legacyRangeRules, state.player.defensiveManeuvers) * bonus;
  };
  return shootHeroes(
    state,
    resolveTargets(state, effect.target ?? 'one', targetUid, cardDef.type, !cardDef.reach),
    (unit, factor) => {
      if (!effect.consumeBleed) return takeHit(unit, Math.round(scaledHit(unit) * factor), cardDef.type, false, undefined, undefined, shockAttack && (() => shockAttack(unit.uid)));
      if (!unit.statuses.bleed) return unit;
      const struck = taxiarchAwareHit(unit, scaledHit(unit) * factor, cardDef, false, state.player, shockAttack);
      return { ...struck, statuses: { ...struck.statuses, bleed: 0 } };
    },
    cardDef,
    hasAccuracyBonus,
    reflected,
    scaledHit,
  );
};

/**
 * How this play differs from the printed card: imbue slot, Piercing,
 * and card Accuracy (printed or imbued).
 */
type ShockAttack = (uid: number) => boolean;

/** The first landed hit on each shocked target spends that attack’s count. */
const newShockAttack = (): ShockAttack => {
  const counted = new Set<number>();
  return uid => {
    if (counted.has(uid)) return false;
    counted.add(uid);
    return true;
  };
};

type CurseRollObserver = (unit: HeroUnit) => void;

type PlayContext = {
  onCurseRoll?: CurseRollObserver | undefined;
  shockAttack?: ShockAttack | undefined;
  reflected?: Map<number, number>;
  worldAttackPercent?: number;
  bashGuard?: number | undefined;
  slot: number;
  taxiarchEvasions?: ReadonlySet<number>;
  pierceCount: number;
  directDamagePercent?: number | undefined;
  penetrates?: boolean;
  hasAccuracyBonus: boolean;
  /** Rampage (printed or imbued): Momentum's bonus doubles. */
  isRampage: boolean;
  hasCharge: boolean;
};

const applyOnPortrait = (
  state: CombatState, effect: CardEffect, cardDef: CardDef, play: PlayContext
): CombatState => {
  const { player } = state;
  switch (effect.kind) {
    case 'damage':
    case 'reap': {
      const amount = effect.kind === 'reap'
        ? reapDamage(player.statuses.hex, effect.multiplier, player)
        : attackDamage(cardDamageWithGuard(effect.amount, play.bashGuard ?? player.guard, effect.guardBonus, effect.bash), player, cardDef.type, play.isRampage, hitsPerPlay(cardDef), cardDef.edge, cardDef.element, 0, cardDef.projectile);
      const criticalChance = legacyCritChance(player, cardDef.type, (1 + accuracyBonusOf(player, cardDef.type) + (play.hasAccuracyBonus ? CARD_ACCURACY_BONUS : 0)));
      const [critical, current] = criticalChance > 0 && criticalChance < 1 ? rollShot(state, criticalChance)
        : [criticalChance >= 1, state];
      const damage = (effect.kind === 'damage' ? imbuedDirectDamage(amount, play.directDamagePercent) : amount) * (critical ? 2 : 1);
      const { shockAttack } = play;
      const countDamageShock = shockAttack && (() => shockAttack(SELF_TARGET_UID));
      const hit = effect.kind === 'damage'
        ? elementalHit(player, damage, cardDef, play.pierceCount > 0 ? true : play.penetrates ? 'penetrate' : false, player, countDamageShock)
        : takeHit(player, damage, cardDef.type, false, undefined, undefined, countDamageShock);
      return { ...current, player: markCriticalHit(hit, critical) };
    }
    case 'burn':
      return { ...state, player: applyBurn(player, afflictionAmount(effect.amount, player, 'burn', player), player) };
    case 'hex':
      return { ...state, player: applyHex(player, afflictionAmount(effect.amount, player, 'hex', player), player) };
    case 'poison':
    case 'frost':
    case 'bleed':
    case 'shock':
    case 'weaken':
      return { ...state, player: addStatus(player, effect.kind, afflictionAmount(effect.amount, player, effect.kind, player)) };
    case 'vex':
      return { ...state, player: applyVex(player, afflictionAmount(effect.amount, player, 'vex', player), player) };
    case 'malaise':
      return { ...state, player: addStatus(player, 'malaise', effect.amount) };
    case 'pin':
      return { ...state, player: addStatus(player, 'pin', effect.amount) };
    case 'enfeeble':
      return { ...state, player: hexBurst(enfeebleTimes(player, (effect.times ?? 1) + scornBonus(player, 'enfeeble')), player) };
    case 'dispel': {
      const [target, rng, removed] = dispelBuffs(player, effect.amount, state.rng);
      return { ...state, player: markDispel(target), rng, timedBuffs: state.timedBuffs.filter(buff => !removed.includes(buff.buff)) };
    }
    case 'disrupt':
      return state;
    case 'shuffle':
    case 'displacement':
      return state;
    case 'pull':
    case 'push':
      return forcePlayerMovement(state, effect.kind === 'pull', effect.rows, effect.kind === 'push' && !effect.noImpactDamage);
    case 'amplify':
      return { ...state, player: { ...player, statuses: { ...player.statuses, [effect.status]: player.statuses[effect.status] * effect.factor } } };
    // Native self and utility effects are handled by applyCardEffect.
    default:
      return state;
  }
};

/**
 * Resolves one effect of the card `cardDef` (its type picks the buff).
 * `play.slot` is the hand slot an Imbue effect goes on.
 */
/** Resolve trapped pulls one row at a time so hazards fire even before the final landing. */
/** True when some hero still on the field stands in a different cell than before. */
const movedAnyHero = (before: CombatState, after: CombatState): boolean =>
  after.heroes.some(unit => {
    const old = before.heroes.find(other => other.uid === unit.uid);
    return !!old && unit.hp > 0 && (old.row !== unit.row || old.col !== unit.col);
  });

function pullThroughTraps(state: CombatState, targets: ReadonlySet<number>, rows: number, onTrap?: (step: CombatState) => void): CombatState {
  if (!state.fieldObjects?.some(object => isTrap(object.kind))) {
    return { ...state, heroes: moveAroundFieldObjects(state, field => pullHeroes(field, targets, rows)) };
  }
  const order = state.heroes.filter(unit => targets.has(unit.uid)).sort((a, b) =>
    (rowDepth(combatRowOf(a)) + a.statuses.aloft) - (rowDepth(combatRowOf(b)) + b.statuses.aloft));
  let current = state;
  for (const target of order) {
    const { uid } = target;
    for (let step = 0; step < forcedDistance(target, rows); step++) {
      const unit = current.heroes.find(hero => hero.uid === uid);
      if (!unit || isDefeated(unit)) break;
      const heroes = moveAroundFieldObjects(current, field => pullHero(field, uid, 1, true));
      if (heroes === current.heroes) break;
      const moved = { ...current, heroes };
      current = triggerEnteredTraps(current, moved);
      if (current !== moved) onTrap?.(current);
    }
  }
  return current;
}

/** A damage-free Piercing affliction still follows the line behind its target. */
function standaloneAfflictionTargets(state: CombatState, target: CardTarget, uid: number, card: CardDef, play: PlayContext): number[] {
  if (target === 'one' && card.keywords.includes('line')) return lineDamageTargets(state, uid);
  const primary = resolveTargets(state, target, uid, card.type);
  if (target !== 'one' || play.pierceCount <= 0 || !primary.length || card.effects.some(effect => effect.kind === 'damage')) return primary;
  const origin = state.heroes.find(unit => unit.uid === uid);
  if (!origin) return primary;
  const living = state.heroes.filter(unit => !isDefeated(unit) && !unit.inReserve && !isCloaked(unit));
  return [...primary, ...heroesPiercedPast(living, origin, (card.targets ?? 1) > 1).slice(0, play.pierceCount).map(unit => unit.uid)];
}

const applyCardEffect = (
  state: CombatState,
  effect: CardEffect,
  targetUid: number,
  cardDef: CardDef,
  play: PlayContext,
  guardRepeats: number,
  observeHit?: HitObserver,
  onTrap?: (step: CombatState) => void
): CombatState => {
  if (effect.kind === 'pull' && state.heroes.some(unit => unit.uid === targetUid && unit.statuses.hex > 0) && equipmentReady(state, 'gravehook')) {
    effect = { ...effect, rows: effect.rows + 1 };
    state = spendEquipmentRule(state, 'gravehook');
  }
  if ((effect.kind === 'pull' || effect.kind === 'push') && equipmentReady(state, 'crookedLitany') &&
      cardDef.effects.findIndex(printed => printed.kind === 'hex') >= 0 &&
      cardDef.effects.findIndex(printed => printed.kind === 'hex') < cardDef.effects.findIndex(printed => printed.kind === effect.kind) &&
      state.heroes.some(unit => unit.uid === targetUid && unit.statuses.hex > 0)) {
    effect = { ...effect, rows: effect.rows + 1 };
    state = spendEquipmentRule(state, 'crookedLitany');
  }
  if ((effect.kind === 'shock' || effect.kind === 'hex') && effect.target === 'random') {
    const [aim, rolled] = randomAim(state, !cardDef.reach, cardDef.type, cardTargetRestriction(cardDef));
    return aim.uid < 0 ? rolled : applyCardEffect(rolled, { ...effect, target: 'one' }, aim.uid, cardDef, play, guardRepeats);
  }
  effect = equipmentEffect(state, effect, cardDef);
  // Snow, like Cryobomb's frost, applies directly without an attack roll.
  if (effect.kind === 'frost' && effect.fieldWide) return {
    ...state,
    player: addStatus(state.player, 'frost', elementalStacks(effect.amount, 'frost', state.player) * (state.equipmentNaturalFrost ? 2 : 1)),
    heroes: state.heroes.map(unit => unit.hp > 0 && !unit.inReserve
      ? addStatus(unit, 'frost', elementalStacks(effect.amount, 'frost', state.player) * (state.equipmentNaturalFrost ? 2 : 1)) : unit),
  };
  if (targetUid === SELF_TARGET_UID && !isSelfEffect(effect)) return applyOnPortrait(state, effect, cardDef, play);
  switch (effect.kind) {
    case 'random':
      return state; // Random rolls resolve as separate beats in cardBeats.
    case 'place':
      return state; // Placement is resolved as a batch in cardBeats.
    case 'killLowerHp':
      return updateHeroes(state, [targetUid], unit => {
        // Wait evaluates both units' live HP at release, not when the name was chosen.
        if (!canNameExecutionTarget(unit) || unit.hp >= state.player.hp) return unit;
        return unit.statuses.invincible > 0 ? spendInvincible(unit) : { ...unit, hp: 0 };
      });
    case 'repair':
      return repairFieldSummon(state, targetUid, effect.amount);
    case 'damage':
      return villainAttack(state, effect, targetUid, cardDef, play, observeHit);
    case 'burn': {
      if (effect.self) return { ...state, player: applyBurn(state.player, elementalStacks(effect.amount, 'burn', state.player)) };
      const burnTargets = standaloneAfflictionTargets(state, effect.target, targetUid, cardDef, play);
      if (effect.recastBurn) {
        if (!burnTargets.includes(targetUid)) return state;
        const sources = livingBoardEnemies(state).filter(unit => unit.statuses.burn > 0);
        const stacks = channelStacks(flamelanceBurnTotal(state.heroes), effect.channelPercent ?? 0);
        if (!stacks) return state;
        const consumed = updateHeroes(state, sources.map(unit => unit.uid), unit =>
          ({ ...unit, statuses: { ...unit.statuses, burn: 0 } }));
        return updateHeroes(consumed, burnTargets, unit => applyBurn(unit, elementalStacks(stacks, 'burn', state.player), state.player));
      }
      return updateHeroes(state, burnTargets, unit =>
        applyBurn(unit, afflictionAmount(effect.amount, state.player, 'burn', unit), state.player));
    }
    case 'hex':
      return updateHeroes(state, standaloneAfflictionTargets(state, effect.target === 'random' ? 'one' : effect.target, targetUid, cardDef, play), unit =>
        haloWardsCurses(unit) ? unit : applyHex(unit, afflictionAmount(effect.amount, state.player, 'hex', unit), state.player));
    case 'randomCurses': {
      // DOOM: roll one curse at a time from the pool. A curse the target
      // already carries only stacks; only a newly landed curse bursts Hex.
      let rng = state.rng;
      const targets = resolveTargets(state, effect.target, targetUid, cardDef.type);
      const heroes = state.heroes.map(unit => {
        if (!targets.includes(unit.uid) || haloWardsCurses(unit)) return unit;
        let target = unit;
        for (let i = 0; i < effect.amount && target.hp > 0; i += 1) {
          const [curse, next] = pickOne(rng, DOOM_CURSES);
          rng = next;
          const before = curse === 'disrupt' ? target.disruptedOutput ?? 0 : target.statuses[curse];
          const hadHex = target.statuses.hex > 0;
          if (curse === 'disrupt') {
            const amount = 1 + (state.player.legacyCombatSkills ? 0 : disruptBonusOf(state.player.skillPicks));
            target = breachEnemyWard(markDisrupt({ ...target, disruptedOutput: before + amount }), amount, state);
          } else if (curse === 'enfeeble') {
            target = enfeebleTimes(target, 1 + scornBonus(state.player, curse), stackedBuffTurnsOf(state.player.skillPicks));
          } else {
            // Pin is a curse, so it takes curse bonuses like the rest; Malaise stays a flat stack.
            const amount = curse === 'malaise' ? 1 : afflictionAmount(1, state.player, curse, target);
            target = addStatus(target, curse, amount);
            if (curse === 'pin' && target.taxiarch) target = withAloft({ ...target, taxiarch: { ...target.taxiarch, wings: 0 } }, 0);
          }
          const after = curse === 'disrupt' ? target.disruptedOutput ?? 0 : target.statuses[curse];
          if (hadHex && before === 0 && after > 0) target = hexBurst(target, state.player);
          play.onCurseRoll?.(target);
        }
        return target;
      });
      return { ...state, heroes, rng };
    }
    case 'consumeHex': {
      // CONSUME HEX: every Hex stack on the targets is removed and returned to the villain as HP.
      const targets = new Set(resolveTargets(state, effect.target, targetUid, cardDef.type));
      const consumed = state.heroes.reduce((sum, unit) => sum + (targets.has(unit.uid) ? unit.statuses.hex : 0), 0);
      if (!consumed) return state;
      const heroes = state.heroes.map(unit => targets.has(unit.uid) ? { ...unit, statuses: { ...unit.statuses, hex: 0 } } : unit);
      const healed = heal(state.player, consumed);
      return { ...state, heroes, player: { ...healed, consumeHeals: (healed.consumeHeals ?? 0) + 1, lastConsumeHeal: consumed } };
    }
    case 'vex':
      return updateHeroes(state, standaloneAfflictionTargets(state, effect.target, targetUid, cardDef, play), unit =>
        haloWardsCurses(unit) ? unit : applyVex(unit, afflictionAmount(effect.amount, state.player, 'vex', unit), state.player));
    case 'poison':
    case 'frost':
    case 'bleed':
    case 'shock':
    case 'weaken':
      return updateHeroes(
        state,
        standaloneAfflictionTargets(state, effect.target === 'random' ? 'one' : effect.target, targetUid, cardDef, play),
        (unit) =>
          addStatus(
            unit,
            effect.kind,
            afflictionAmount(effect.amount, state.player, effect.kind, unit) * (effect.kind === 'frost' && state.equipmentNaturalFrost ? 2 : 1),
            state.player
          )
      );
    case 'malaise':
      return updateHeroes(
        state,
        resolveTargets(state, effect.target, targetUid, cardDef.type),
        (unit) => haloWardsCurses(unit) ? unit : addStatus(unit, 'malaise', effect.amount)
      );
    case 'pin':
      return updateHeroes(
        state,
        resolveTargets(state, effect.target, targetUid, cardDef.type),
        (unit) => {
          const pinned = addStatus(unit, 'pin', effect.amount);
          return pinned.taxiarch ? withAloft({ ...pinned, taxiarch: { ...pinned.taxiarch, wings: 0 } }, 0) : pinned;
        }
      );
    case 'enfeeble':
      return updateHeroes(
        state,
        resolveTargets(state, effect.target, targetUid, cardDef.type),
        (unit) => haloWardsCurses(unit) ? unit : hexBurst(enfeebleTimes(unit, (effect.times ?? 1) + scornBonus(state.player, 'enfeeble'), stackedBuffTurnsOf(state.player.skillPicks)), state.player)
      );
    case 'reap':
      return reapStacks(
        state,
        effect,
        targetUid,
        cardDef,
        play.hasAccuracyBonus,
        play.reflected,
        play.worldAttackPercent,
        play.shockAttack
      );
    case 'guard': {
      // PER ACTIVE CHANNEL: Protection Barrier scales with charging Channels and grants nothing without one.
      const channels = effect.perActiveChannel ? activeChannelCount(state) : 1;
      if (channels === 0) return state;
      const flat = (state.equipmentResolution?.guard ? 0 : equipmentValue(state.player.equipment, 'guard')) - (equipmentSignatureKinds(state, cardDef).includes('bulwark') ? 2 : 0);
      const amount = guardAmount(effect.amount * channels + flat, state.player, guardRepeats);
      return { ...state, equipmentResolution: { ...state.equipmentResolution, guard: true }, player: addResolvedGuard(state.player, amount) };
    }
    case 'protect':
      return { ...state, player: castCardProtection(state.player, 0, effect.tier, effect.turns) };
    case 'cloak':
      if (isGlared(state)) return state;
      return { ...state, player: effect.untilNextAction
        ? { ...state.player, cloakUntilAction: true, statuses: { ...state.player.statuses, cloak: effect.amount } }
        : addStatus(state.player, 'cloak', effect.amount) };
    case 'charge':
      return moveFromCard(state, effect.kind, effect.rows);
    case 'backStep':
      return moveFromCard(state, effect.kind, effect.rows);
    case 'momentum':
      return effect.doubleDamage
        ? (state.player.statuses.momentum > 0 ? (state.player.legacyDoubleDamage ? empowerMomentum(state) : doubleDamageMomentum(state)) : state)
        : gainCardMomentum(state);
    case 'brace':
    case 'move':
    case 'rush':
    case 'armor':
      return {
        ...state,
        player: addStatus(state.player, effect.kind, effect.amount),
      };
    case 'buff':
      return grantBuff(state, effect);
    case 'wrath':
      return {
        ...state,
        player: addStatus(state.player, 'wrath', empoweredStacks(effect.amount, state.player.skillPicks)),
      };
    case 'draw': {
      const extra = state.equipmentResolvingManual && equipmentReady(state, 'draw') ? equipmentValue(state.player.equipment, 'draw') : 0;
      return drawCards(extra ? spendEquipmentRule(state, 'draw') : state, effect.amount + extra);
    }
    case 'fatigue':
      return { ...state, player: applyDrawFatigue(state.player, effect.amount, effect.thisTurn) };
    case 'energy': {
      // MANA REFUND: a whenEmpty refill only pays out once every Energy is spent.
      if (effect.whenEmpty && state.energy > 0) return state;
      const extra = state.equipmentResolvingManual && equipmentReady(state, 'energy') ? equipmentValue(state.player.equipment, 'energy') : 0;
      const amount = effect.perActiveChannel ? effect.amount * activeChannelCount(state) : effect.amount;
      return gainEnergy(extra ? spendEquipmentRule(state, 'energy') : state, amount + extra, combatantBonuses(state.player).maxEnergy);
    }
    case 'manaWell':
      return { ...state, player: addStatus(state.player, 'manaWell', effect.amount) };
    case 'accelerate':
      return accelerateChannels(state, effect.amount);
    case 'strained': {
      const previous = state.player.statuses.strained > 0 ? state.player.strainedTurns : undefined;
      const turns = effect.turns === undefined ? previous : Math.max(effect.turns, previous ?? 0);
      return { ...state, player: { ...addStatus(state.player, 'strained', effect.amount), strainedTurns: turns } };
    }
    case 'heal': {
      return { ...state, equipmentResolution: { ...state.equipmentResolution, heal: true }, player: heal(state.player, cardHealBase(state, cardDef, effect)) };
    }
    case 'turnAccuracy':
      return { ...state, player: { ...state.player, turnAccuracy: (state.player.turnAccuracy ?? 0) + effect.amount } };
    case 'removePoison': {
      const poison = Math.max(0, state.player.statuses.poison - effect.amount);
      if (poison === state.player.statuses.poison) return state;
      return { ...state, player: { ...state.player, statuses: { ...state.player.statuses, poison } } };
    }
    case 'cleanse': {
      // CLEANSE N: remove one random affliction per point (Warding Bolt prints Cleanse 2).
      let cleansed = state.player;
      let rng = state.rng;
      for (let i = 0; i < (effect.amount ?? 1); i++) [cleansed, rng] = cleanseOne(cleansed, rng);
      const extra = equipmentValue(state.player.equipment, 'cleanse');
      const status = (['burn','frost','shock','bleed','poison','hex'] as const).find(key => cleansed.statuses[key] > 0);
      const player = extra && status ? { ...cleansed, statuses: { ...cleansed.statuses, [status]: Math.max(0, cleansed.statuses[status] - extra) } } : cleansed;
      return { ...state, player: markCleanse(player), rng };
    }
    case 'dispel':
    case 'disrupt': {
      const targets = new Set(resolveTargets(state, effect.target, targetUid, cardDef.type));
      const drawIfIntent = effect.kind === 'disrupt' && effect.drawIfIntent && state.heroes.some(unit =>
        targets.has(unit.uid) && unit.hp > 0 && plannedHeroMove(unit, state.heroes, state.fieldObjects)) ? effect.drawIfIntent : 0;
      let rng = state.rng;
      const heroes = state.heroes.map(unit => {
        if (!targets.has(unit.uid)) return unit;
        const innateArmor = getHero(unit.heroId).armor ?? 0;
        if (effect.kind === 'disrupt') {
          const amount = effect.amount + (state.player.legacyCombatSkills ? 0 : disruptBonusOf(state.player.skillPicks));
          const weakened = markDisrupt({ ...unit, disruptedOutput: (unit.disruptedOutput ?? 0) + amount });
          return hexBurst(breachEnemyWard(weakened, amount, state), state.player);
        }
        const stripsAegis = !!unit.taxiarch && unit.guard > 0 && effect.amount > 0;
        const [reduced, next] = dispelBuffs(stripsAegis ? { ...unit, guard: 0 } : unit, effect.amount - Number(stripsAegis), rng, innateArmor);
        rng = next;
        return markDispel(reduced);
      });
      const resolved = { ...state, heroes, rng };
      return drawIfIntent ? drawCards(resolved, drawIfIntent) : resolved;
    }
    case 'shuffle':
      return state; // The selected pair is handled together in cardBeats.
    case 'displacement': {
      const primed = effect.disrupt === undefined ? state
        : applyCardEffect(state, { kind: 'disrupt', amount: effect.disrupt, target: effect.target }, targetUid, cardDef, play, guardRepeats);
      return effect.target === 'one' ? displaceHero(primed, targetUid, effect.step ?? 1)
        : resolveTargets(primed, 'all', targetUid, cardDef.type)
          .reduce((current, uid) => displaceHero(current, uid, effect.step ?? 1), primed);
    }
    case 'pull': {
      // FOLLOW UP: any enemy moved by a Pull readies the free Follow Up, like Push and Knockback.
      const readyFollowUp = (before: CombatState, after: CombatState): CombatState =>
        after.followUpReady || !movedAnyHero(before, after) ? after : { ...after, followUpReady: true };
      if (effect.target !== 'all') return readyFollowUp(state, pullThroughTraps(state, new Set([targetUid]), effect.rows, onTrap));
      const living = removeFallen(state);
      // A Pull to ALL reaches every row: limiting it to the Frontline (like a
      // melee swing) would only "pull" heroes already standing there.
      const targets = new Set(resolveTargets(living, 'all', targetUid, cardDef.type));
      for (const hero of living.heroes) if (isAloft(hero)) targets.add(hero.uid);
      return readyFollowUp(living, pullThroughTraps(living, targets, effect.rows, onTrap));
    }
    case 'push': {
      const bonus = state.player.worldCurse?.knockback && !state.worldCurseFlags?.knockback && !effect.noImpactDamage;
      const crown = !effect.noImpactDamage && !state.player.faultlineCrownSpent && state.player.storyCurioRelics?.includes('faultlineCrown');
      const rows = effect.rows + Number(!!bonus) + (crown ? faultlineCrown.firstKnockbackExtraRows : 0);
      const crownSpent = (next: CombatState, heroes: HeroUnit[]) => crown && heroes.some(unit => {
        const old = next.heroes.find(other => other.uid === unit.uid);
        return old && (old.row !== unit.row || old.col !== unit.col);
      }) ? { player: { ...next.player, faultlineCrownSpent: true as const } } : {};
      const record = (next: CombatState, heroes: HeroUnit[]) => {
        const moved = bonus && heroes.some(unit => {
          const old = next.heroes.find(other => other.uid === unit.uid);
          return old && (old.row !== unit.row || old.col !== unit.col);
        });
        return moved ? { ...next.worldCurseFlags, knockback: true as const } : next.worldCurseFlags;
      };
      if (effect.target === 'all') {
        const living = removeFallen(state);
        const targets = resolveTargets(living, 'all', targetUid, cardDef.type, !cardDef.reach);
        const shove = (field: HeroUnit[]) => fallBack(field, rows, new Set(targets));
        const heroes = moveAroundFieldObjects(living, shove, effect.noImpactDamage === true);
        const moved = heroes.some((hero, index) => hero.row !== living.heroes[index]?.row);
        return { ...living, heroes, ...crownSpent(living, heroes), ...(bonus && { worldCurseFlags: record(living, heroes) }), followUpReady: moved || !!living.followUpReady };
      }
      const shove = (field: HeroUnit[]) => pushHero(field, targetUid, rows);
      const heroes = moveAroundFieldObjects(state, shove, effect.noImpactDamage === true);
      const moved = heroes !== state.heroes && heroes.some(hero => hero.uid === targetUid && hero.hp > 0);
      return { ...state, heroes, ...crownSpent(state, heroes), ...(bonus && { worldCurseFlags: record(state, heroes) }), followUpReady: moved || !!state.followUpReady };
    }
    case 'amplify':
      // Multiply only existing stacks; this does not apply or trigger the status.
      return updateHeroes(
        state,
        resolveTargets(state, effect.target, targetUid, cardDef.type),
        (unit) => ({
          ...unit,
          statuses: {
            ...unit.statuses,
            [effect.status]: unit.statuses[effect.status] * effect.factor,
          },
        })
      );
    case 'imbue':
      return imbueSlot(state, play.slot, { gift: effect.gift });
  }
};

/** Why a targeted Pull or Knockback won't move the hero, if any. */
export const movementBlockReasonOn = (state: CombatState, cardId: CardId, uid: number): string | undefined => {
  const unit = state.heroes.find(hero => hero.uid === uid);
  if (!unit) return undefined;
  const card = issuedCard(state, cardId);
  let field = state.heroes;
  let target = unit;
  for (const effect of card.effects) {
    if (effect.kind === 'displacement' && !displacementDestinations(field, target).length) return 'Resisted';
    if ((effect.kind !== 'pull' && effect.kind !== 'push') || effect.target === 'all' || (card.laneSplitPull && target.row !== 'back')) continue;
    const reason = forcedMoveBlockReason(field, target, effect.kind, effect.rows);
    // A target already at the Frontline needs no Pull, so it isn't "Resisted".
    if (reason && !(reason === 'At Frontline' && effect.kind === 'pull')) return reason;
    field = effect.kind === 'pull' ? pullHero(field, uid, effect.rows) : pushHero(field, uid, effect.rows);
    target = field.find(hero => hero.uid === uid) ?? target;
  }
  return undefined;
};

export const movementFailsOn = (state: CombatState, cardId: CardId, uid: number): boolean =>
  movementBlockReasonOn(state, cardId, uid) !== undefined;

/**
 * Every enemy a card's Push or Pull will fail to move, for the "Resisted" label: the aimed
 * enemy when its move is blocked, plus any Anchored enemy caught by an every-enemy Push or Pull
 * (those land on units the player never aimed at, so the aimed check alone missed them).
 */
export const forcedMoveResistersOf = (state: CombatState, cardId: CardId, targetUid: number | undefined): number[] => {
  const card = issuedCard(state, cardId);
  const resisters = new Set<number>();
  if (targetUid !== undefined && movementFailsOn(state, cardId, targetUid)) resisters.add(targetUid);
  const sweeps = card.effects.some(effect => (effect.kind === 'push' || effect.kind === 'pull') && effect.target === 'all');
  if (sweeps) {
    const caught = resolveTargets(state, 'all', targetUid ?? -1, card.type, !card.reach);
    for (const uid of caught) {
      const unit = state.heroes.find(hero => hero.uid === uid);
      if (unit && isAnchored(unit)) resisters.add(uid);
    }
  }
  return [...resisters];
};

/**
 * The hero a card actually hits: the requested one when it is a legal
 * target, otherwise the first legal hero. A replayed log can therefore
 * never aim at a ghost or past the front row.
 */
const aimCard = (
  state: CombatState,
  cardId: CardId,
  targetUid: number
): number => {
  // Mid-card (between picks) a felled hero still stands at 0 HP.
  const legal = targetsInPosition(state, cardId).filter((unit) => !isDefeated(unit));
  if (alliedTargetsInPosition(state, cardId).some(unit => unit.uid === targetUid)) return targetUid;
  if (legal.some((unit) => unit.uid === targetUid)) return targetUid;
  // RETARGET (Sam, 2026-12-05): a felled aim moves to the legal enemy nearest where it stood.
  const lost = state.heroes.find(unit => unit.uid === targetUid) ?? state.fallen?.find(unit => unit.uid === targetUid);
  const nearest = lost && [...legal].sort((a, b) => fieldDistance(a, lost) - fieldDistance(b, lost))[0];
  return (nearest ?? legal[0])?.uid ?? -1;
};

/** Steps across the field between two units: rows of depth plus columns apart. */
const fieldDistance = (a: HeroUnit, b: HeroUnit): number =>
  Math.abs(rowDepth(a.row) - rowDepth(b.row)) + Math.abs(a.col - b.col);

/** A card's plain Momentum line: one stack, raised at once by Momentum equipment. */
const gainCardMomentum = (state: CombatState): CombatState =>
  equipmentValue(state.player.equipment, 'momentum') ? empowerMomentum(grantMomentum(state)) : grantMomentum(state);

// --- PRINTED ORDER MOMENTUM ---
/**
 * Lines resolve in printed order (Sam, 2026-12-06). Momentum printed below a card's last
 * attack is for the follow-up attack, so it is held back until this card has spent the
 * Momentum its own hits used. Printed above the attack, it resolves first and boosts the hit.
 */
const isTrailingMomentum = (effects: readonly CardEffect[], index: number): boolean => {
  const effect = effects[index];
  if (effect?.kind !== 'momentum' || effect.doubleDamage) return false;
  const lastAttack = effects.findLastIndex(line => (line.kind === 'damage' || line.kind === 'reap' || line.kind === 'random') && !isSelfEffect(line));
  return lastAttack >= 0 && index > lastAttack;
};
/**
 * A Charge printed below a Melee card's last attack (Gallows Reversal: hit, Back Step, Charge)
 * is the card's exit move: it runs after this card's hits spent the old stack, so the
 * Momentum it grants is left for the next melee (Sam, 2026-12-07).
 */
const isTrailingCharge = (effects: readonly CardEffect[], index: number, type: CardDef['type']): boolean => {
  if (type !== 'melee' || effects[index]?.kind !== 'charge') return false;
  const lastAttack = effects.findLastIndex(line => (line.kind === 'damage' || line.kind === 'reap' || line.kind === 'random') && !isSelfEffect(line));
  return lastAttack >= 0 && index > lastAttack;
};
const isHeldBack = (effects: readonly CardEffect[], index: number, type: CardDef['type']): boolean =>
  isTrailingMomentum(effects, index) || isTrailingCharge(effects, index, type);
const withoutTrailingMomentum = (effects: readonly CardEffect[], type: CardDef['type']): CardEffect[] =>
  effects.filter((_, index) => !isHeldBack(effects, index, type));

/** Resolves the held-back lines in printed order once the card's own hits have spent Momentum. */
const resolveTrailingLines = (state: CombatState, effects: readonly CardEffect[], type: CardDef['type']): CombatState =>
  effects.reduce<CombatState>((current, effect, index) => {
    if (isTrailingMomentum(effects, index)) return gainCardMomentum(current);
    if (effect.kind === 'charge' && isTrailingCharge(effects, index, type)) return moveFromCard(current, 'charge', effect.rows);
    return current;
  }, state);

/** A Melee card uses up Momentum once it has resolved (all its hits). */
const spendMomentum = (state: CombatState, cardDef: CardDef): CombatState =>
  hasMomentumFor(state.player, cardDef.type)
    ? {
        ...state,
        player: {
          ...state.player,
          ...(state.player.stackedMomentum && { stackedMomentum: undefined }),
          ...(state.player.momentumDoubleDamage && { momentumDoubleDamage: undefined }),
          statuses: { ...state.player.statuses, momentum: 0 },
        },
      }
    : state;

/**
 * Spends the card's energy and takes it (and its imbues) out of the
 * hand. Playing it is an action, so "this action" imbues left on other
 * cards lapse.
 */
const payForCard = (state: CombatState, handIndex: number, resolvingNow = true): CombatState => {
  const cardId = state.hand[handIndex];
  const cost = state.trainingInfiniteEnergy ? 0 : handCardCost(state, handIndex);
  const attacking = cardId !== undefined &&
    [...getCard(cardId).effects, ...imbuedEffects(imbuesAt(state, handIndex))]
      .some(effect => effect.kind === 'damage' || effect.kind === 'reap');
  const hpCost = cardId === undefined ? 0 : cardHpPayment(getCard(cardId), state.player.maxHp) + (state.equipmentAutomatic ? 0 : equipmentValue(state.player.equipment, 'bloodToll'));
  const hpPaid = hpCost > 0 ? { ...loseHp(state.player, hpCost, true), hpPaid: (state.player.hpPaid ?? 0) + hpCost } : state.player;
  // CAST FATIGUE: paid on play, so a Channel's caster tires now rather than when it fires.
  const castFatigue = cardId === undefined ? 0 : getCard(cardId).castFatigue ?? 0;
  const paid = castFatigue > 0 ? applyDrawFatigue(hpPaid, castFatigue) : hpPaid;
  const rushed = handCardUsesRush(state, handIndex) ? spendRush(paid) : paid;
  const unveiled = attacking && resolvingNow ? revealCloak(rushed) : revealActionCloak(rushed);
  const player = cardId === 'penumbra' ? { ...unveiled, penumbraSpent: true as const } : unveiled;
  const equipmentPaid = cardId !== undefined && equipmentChoirEligible(state, issuedCard(state, cardId)) ? spendEquipmentRule(state, 'choir') : state;
  const copy = state.copies?.hand[handIndex];
  const albumSlot = copy === undefined || cardId === undefined || getCard(cardId).type !== 'utility' ? undefined : state.albumUtilitySlots?.[copy];
  const used = state.consumedAlbumUtilitySlots ?? [];
  return removeFromHand({ ...recordEquipmentPlay(equipmentPaid),
    ...(albumSlot !== undefined && !used.includes(albumSlot) && { consumedAlbumUtilitySlots: [...used, albumSlot] }), equipmentResolvingManual: !state.equipmentAutomatic, equipmentPaidEnergy: cost, equipmentRepeatPlay: cardId !== undefined && (state.repeatsSpent?.[repeatKey(cardId, state.copies?.hand[handIndex])] ?? 0) > 0, player, energy: state.energy - cost, ...(cost > 0 && { energySpent: (state.energySpent ?? 0) + cost }), ...(cardId === 'followUp' && { followUpReady: false }) }, handIndex);
};

// --- TIMED BUFFS ---
/** Grants a buff; a timed one is logged so it can be taken back. */
const grantBuff = (
  state: CombatState,
  effect: Extract<CardEffect, { kind: 'buff' }>
): CombatState => {
  // EMPOWER (skill tree): stacked buffs gain more stacks (on/off ones can't).
  const picks = state.player.skillPicks;
  // HEXAGONAL MATRIX: X stacks, one per active Channel.
  const base = effect.perActiveChannel ? effect.amount * activeChannelCount(state) : effect.amount;
  const amount = effect.buff === 'fortify' || ON_OFF_BUFFS.has(effect.buff)
    ? base
    : empoweredStacks(base, picks);
  const granted = addStatus(state.player, effect.buff, amount);
  const player = effect.buff === 'thorns' && effect.inflictsBleed && granted.statuses.thorns > 0
    ? { ...granted, bleedingThorns: true }
    : effect.buff === 'retaliate' && amount > 0
      ? { ...granted, retaliateModifiers: [...(granted.retaliateModifiers ?? []), {
        ...(effect.retaliateWith && { affliction: effect.retaliateWith }), amount,
        turnsLeft: effect.untilNextTurn ? 1 : 2,
        ...(effect.duration && effect.duration !== 'battle' ? { duration: effect.duration } : {}),
      }] } : granted;
  const { duration } = effect;
  if (duration === undefined || duration === 'battle')
    return { ...state, player };
  const timed: TimedBuff = {
    buff: effect.buff,
    amount,
    duration,
    ...(effect.retaliateWith ? { retaliateWith: effect.retaliateWith } : {}),
  };
  return { ...state, player, timedBuffs: [...state.timedBuffs, timed] };
};

/** Takes lapsing timed buffs back off the villain (never below 0). */
const takeBackBuffs = (
  player: Combatant,
  lapsing: readonly TimedBuff[]
): Combatant =>
  lapsing.reduce(
    (current, { buff, amount, duration, retaliateWith }) => {
      if (buff === 'retaliate' && retaliateWith) {
        const mods = current.retaliateModifiers ?? [];
        const index = mods.findIndex(mod => mod.affliction === retaliateWith && mod.duration === duration);
        if (index < 0) return current;
        return { ...current, retaliateModifiers: mods.filter((_, i) => i !== index),
          statuses: { ...current.statuses, retaliate: Math.max(0, current.statuses.retaliate - mods[index]!.amount) } };
      }
      return { ...current, statuses: { ...current.statuses, [buff]: Math.max(0, current.statuses[buff] - amount) } };
    },
    player
  );

/**
 * After a play: "this action" buffs that were up before it (so this
 * card got them) lapse. Ones this card granted are kept for the next.
 */
const lapseActionBuffs = (
  played: CombatState,
  countBefore: number
): CombatState => {
  const isLapsing = (buff: TimedBuff, index: number) =>
    index < countBefore && buff.duration === 'action';
  return {
    ...played,
    player: takeBackBuffs(played.player, played.timedBuffs.filter(isLapsing)),
    timedBuffs: played.timedBuffs.filter((buff, i) => !isLapsing(buff, i)),
  };
};

/** Expand multi-hit attacks and repeated relocations into separate playback beats. */
const oneHitAtATime = (effect: CardEffect): CardEffect[] =>
  effect.kind === 'damage' && effect.hits > 1
    ? Array.from({ length: effect.hits }, () => ({ ...effect, hits: 1 }))
    : (effect.kind === 'shock' || effect.kind === 'hex') && effect.target === 'random' && (effect.hits ?? 1) > 1
      ? Array.from({ length: effect.hits ?? 1 }, () => ({ ...effect, hits: 1 }))
    : effect.kind === 'disrupt' && (effect.hits ?? 1) > 1
      ? Array.from({ length: effect.hits ?? 1 }, () => ({ ...effect, hits: 1 }))
    : effect.kind === 'displacement' && effect.amount > 1
      ? Array.from({ length: effect.amount }, (_, index) => ({ ...effect, amount: 1, step: index + 1 }))
      : [effect];

/**
 * The hero asked for on each pick. A Target N card takes N picks (a
 * short list repeats its last pick); every other card takes one.
 */
const requestedPicks = (
  cardDef: CardDef,
  targetUid: number,
  targetUids: readonly number[] | undefined
): number[] => {
  const asked = targetUids && targetUids.length > 0 ? targetUids : [targetUid];
  return Array.from(
    { length: cardDef.targets },
    (_, pick) => asked[Math.min(pick, asked.length - 1)] ?? targetUid
  );
};

/**
 * Everything one play needs besides the card: its picks, the effects
 * imbued on it, and (for an Imbue card) the slot it imbues, counted in
 * the hand after the card itself has left it.
 */
type PlayPlan = PlayContext & {
  curioMovement?: { window: StoryCurioMovementWindow; percent: number };
  /** CHANNEL: extra damage percent for the turns a Magic spell spent channeling. */
  channelPercent?: number;
  equipmentChoir?: boolean;
  equipmentShockTarget?: number;
  picks: readonly number[];
  imbued: readonly ImbuableEffect[];
  extraHit?: boolean;
  imbueAim?: 'all' | 'random' | undefined;
};

/** An already-paid spell's repeat effect; its physical card usually cycles on expiration. */
export type LastingPlay = {
  cardId: CardId;
  expiresOnTurn: number;
  plan: PlayPlan;
  imbues: readonly Imbue[];
  copy?: number;
  consumedAtCast?: true;
  /** The use was spent at cast, but the surviving copy stays sealed until expiry. */
  recycleAtExpiry?: true;
};

/**
 * LASTING COUNTER: how many more times a Lasting card will go off. A pulsing card acts
 * on cast and on each turn before it expires, so the expiry turn itself never pulses.
 * Passive ones (Mirror of Want) stay on through their last turn, so that turn still counts.
 * Demon Army Volley's next volley is already on screen while its animation plays.
 */
export const lastingPulsesLeft = (spell: LastingPlay, turn: number, volleyPlaying = false): number => {
  const isPassive = getCard(spell.cardId).effects.length === 0;
  const countsExpiryTurn = isPassive || (spell.cardId === 'winterbindArrow' && volleyPlaying);
  return spell.expiresOnTurn - turn - (countsExpiryTurn ? 0 : 1);
};

/** A paid spell, targeting plan, and physical card copy held outside the piles. */
export type PendingWaitPlay = {
  id: string;
  cardId: CardId;
  resolvesOnTurn: number;
  /** The turn it was played; Channel counts its bonus from here (older saves read it from the id). */
  castTurn?: number;
  plan: Omit<PlayPlan, 'reflected' | 'taxiarchEvasions'>;
  imbues: readonly Imbue[];
  copy?: number;
  /** Overwhelming Power's extra per-turn Channel growth, locked in at cast (0.01 per rank). */
  channelGrowth?: number;
};

/** True for a card effect that lays an affliction (Burn 3, Hex 1 ...). */
const isAfflictionEffect = (effect: CardEffect): boolean =>
  effect.kind in STATUS_IS_AFFLICTION &&
  STATUS_IS_AFFLICTION[effect.kind as StatusId];

/** Record direct card damage per target, of any damage type, including Guard. */
function tallyKnockbackHits(hits: Map<number, number>, before: CombatState, after: CombatState) {
  for (const unit of after.heroes) {
    const old = before.heroes.find(hero => hero.uid === unit.uid);
    if (!old) continue;
    const shockDamage = (unit.shockDamageTaken ?? 0) - (old.shockDamageTaken ?? 0);
    const statusBlocked = (unit.afflictionGuardSoaked ?? 0) - (old.afflictionGuardSoaked ?? 0);
    const damage = unit.damageTaken - old.damageTaken - shockDamage + old.guard - unit.guard - statusBlocked;
    if (damage > 0) hits.set(unit.uid, (hits.get(unit.uid) ?? 0) + damage);
  }
}

/** Impact follows the move; it uses damage already reduced by Armor and Protection. */
function knockbackImpact(before: CombatState, moved: CombatState, hits: ReadonlyMap<number, number>, bypass: boolean | 'penetrate'): CombatState {
  let changed = false;
  let kills = 0;
  const heroes = moved.heroes.map(unit => {
    const landed = hits.get(unit.uid);
    const origin = before.heroes.find(hero => hero.uid === unit.uid);
    if (!landed || !origin || unit.hp <= 0) return unit;
    const distance = rowDepth(unit.row) - rowDepth(origin.row);
    if (distance <= 0) return unit;
    const bonus = Math.ceil(landed * distance * KNOCKBACK_DAMAGE_PER_ROW);
    const hurt = bypass ? loseHp(unit, bonus, false, bypass === 'penetrate') : takeDamage(unit, bonus);
    changed = true;
    if (hurt.hp <= 0) kills++;
    return hurt;
  });
  return changed ? { ...moved, heroes, mostKillsInOneHit: Math.max(moved.mostKillsInOneHit ?? 0, kills) } : moved;
}

/** Mikhael usually answers real Knockback by preparing another Gates cast. */
function respondToKnockback(before: CombatState, after: CombatState): CombatState {
  if (after.heavenGates) return after;
  const unit = after.heroes.find(hero => hero.heroId === 'archangelMikhael' && hero.phase !== 2 && hero.hp > 0);
  const origin = unit && before.heroes.find(hero => hero.uid === unit.uid);
  if (!unit || !origin || rowDepth(unit.row) <= rowDepth(origin.row)) return after;
  // A reaction roll is reproducible without changing the normal combat roll stream.
  const [roll] = nextFloat(hashSeed(`gates-reaction:${after.rng}:${after.turn}:${unit.uid}:${origin.row}:${unit.row}`));
  if (roll >= .8) return after;
  const canCast = isAloft(unit);
  const moves = movesForHeroPhase(unit, getHero(unit.heroId));
  const moveIndex = moves.findIndex(move => canCast
    ? move.effects.some(effect => effect.kind === 'heavenGates')
    : isSoaring(move));
  return moveIndex < 0 || unit.moveIndex === moveIndex ? after
    : updateHeroes(after, [unit.uid], hero => ({ ...hero, moveIndex }));
}

/** Shatter only Knockback recipients, whether or not they move. */
function shatterKnockedHeroes(after: CombatState, targets: readonly number[], knockback: number, bonusPercent = 0): CombatState {
  let kills = 0;
  const heroes = after.heroes.map(unit => {
    if (!targets.includes(unit.uid)) return unit;
    const shattered = shatterFrost(unit, after.player, bonusPercent, knockback);
    if (shattered !== unit && shattered.hp <= 0) kills++;
    return shattered;
  });
  return heroes.some((hero, index) => hero !== after.heroes[index])
    ? { ...after, heroes, mostKillsInOneHit: Math.max(after.mostKillsInOneHit ?? 0, kills) } : after;
}

/** Forced movement bursts Hex only on units the effect actually displaced. */
function burstDisplacedHex(before: CombatState, after: CombatState): CombatState {
  const heroes = after.heroes.map(unit => {
    const old = before.heroes.find(hero => hero.uid === unit.uid);
    if (!old || (old.row === unit.row && old.col === unit.col && !!old.inReserve === !!unit.inReserve && old.statuses.aloft === unit.statuses.aloft)) return unit;
    const changed = hexBurst(unit, before.player);
    const halo = changed.taxiarch;
    if (halo?.landingCol === undefined) return changed;
    const direction = rowDepth(unit.row) !== rowDepth(old.row)
      ? Math.sign(rowDepth(unit.row) - rowDepth(old.row))
      : Math.sign(unit.statuses.aloft - old.statuses.aloft) || Math.sign(unit.col - old.col);
    return { ...changed, taxiarch: { ...halo, landingCol: Math.max(0, Math.min(2, halo.landingCol + direction)) } };
  });
  return heroes.some((unit, index) => unit !== after.heroes[index]) ? { ...after, heroes } : after;
}

/** Takes one seeded displacement step and triggers Hex only if the target moved. */
export const displaceHero = (state: CombatState, uid: number, step = 1): CombatState => {
  const unit = state.heroes.find(hero => hero.uid === uid);
  if (!unit || forcedDistance(unit, step) === 0) return state;
  const destinations = displacementDestinations(fieldWithObjects(state), unit);
  if (!destinations.length) return state;
  const [arrived, rng] = pickOne(state.rng, destinations);
  return triggerEnteredTraps(state, updateHeroes({ ...state, rng }, [uid], () => hexBurst(arrived, state.player)));
};

/** A selected swap or an untargeted group shuffle, with the same movement triggers. */
function resolveShuffle(state: CombatState, all: boolean, picks: readonly number[]): CombatState {
  const enemies = livingBoardEnemies(state);
  const [lone] = enemies;
  if (enemies.length === 1 && lone && !isAloft(lone) && (all || picks[0] === lone.uid))
    return displaceHero(state, lone.uid);
  const field = fieldWithObjects(state);
  const [first, second] = picks.map(uid => enemies.find(hero => hero.uid === uid));
  const [moved, rng] = all ? shuffleBoard(field, enemies, state.rng)
    : [first && second ? shufflePair(field, first, second) ?? [] : [], state.rng];
  if (!moved.length) return state;
  const byUid = new Map(moved.map(unit => [unit.uid, unit]));
  const heroes = state.heroes.map(unit => {
    const destination = byUid.get(unit.uid);
    return destination ? hexBurst(destination, state.player) : unit;
  });
  return triggerEnteredTraps(state, { ...state, rng, heroes });
}

/** Identifies the display beat and recipients of a Knockback bonus hit. */
type KnockbackImpactObserver = (beatIndex: number, targetUids: readonly number[]) => void;

/**
 * Resolves a paid-for card and returns the state after every beat (each
 * hit of each pick). Splitting hits changes nothing: a card's hits all
 * use the damage worked out before the first one. Imbued effects land
 * after every hit that lands (a Poison imbue on a 3-hit card poisons 3
 * times; an Out of Range miss procs nothing). A card that deals no
 * damage carries its imbues once, with the first pick.
 */
const cardBeats = (
  paid: CombatState,
  cardId: CardId,
  plan: PlayPlan,
  onKnockbackImpact?: KnockbackImpactObserver,
  onDisplacementStep?: (beatIndex: number) => void,
  onCurseRoll?: CurseRollObserver,
): { states: CombatState[]; lastChargeSlain: number | undefined } => {
  paid = { ...paid, ...(plan.equipmentShockTarget !== undefined ? { equipmentShockTarget: plan.equipmentShockTarget } : {}) };
  const printed = channelBoostedCard(cardForCombat(cardId, paid.player.legacyEnergyAccuracy, paid.player.legacyCardTuning, paid.player.legacyScytheEbb, paid.player.legacyAngelHeart, paid.player.legacyWhisperblade, paid.player.legacyFollowUp, paid.player.legacyBash, paid.player.legacyThinCut, paid.player.legacyRushNightshade, paid.player.legacyVeilbreaker, paid.player.legacyRuinShelter), plan.channelPercent);
  const cardDef = equipmentSignatureKinds(paid, printed).includes('sightline') ? { ...printed, equipmentAccuracyBonus: .1 } : printed;
  const bonusTargets = paid.equipmentResolvingManual && cardDef.targets >= 2 && equipmentReady(paid, 'target');
  if (bonusTargets) paid = spendEquipmentRule(paid, 'target');
  const crosswind = cardDef.type === 'range' && paid.equipmentBackstepTurn === paid.turn && equipmentReady(paid, 'crosswind');
  const equipment = equipmentEffects(crosswind ? spendEquipmentRule(paid, 'crosswind') : paid, cardDef);
  const resolving = { ...equipment.state, equipmentChoir: plan.equipmentChoir ?? false, equipmentResolution: {} };
  let opening = plan.hasCharge ? moveFree(resolving, 'charge') : resolving;
  const world = opening.player.worldCurse;
  const flags = opening.worldCurseFlags;
  const attack = cardDef.effects.some(effect => (effect.kind === 'damage' || effect.kind === 'reap' || effect.kind === 'random') && !isSelfEffect(effect));
  const coalOath = attack && !opening.player.coalOathSpent && opening.player.storyCurioRelics?.includes('coalOath');
  const oathBurned = new Set<number>();
  if (coalOath) opening = { ...opening, player: { ...opening.player, coalOathSpent: true as const } };
  const march = attack && flags?.movedTurn === opening.turn && flags?.marchTurn !== opening.turn ? world?.marchPercent ?? 0 : 0;
  const firstAttack = attack && !flags?.attacked ? world?.firstAttackPercent ?? 0 : 0;
  const chargeAttackPercent = attack && plan.hasCharge
    ? storyCurioModifierPercent(opening.player.storyCurioFight, 'chargeAttackDamage') : 0;
  const worldAttackPercent = march + firstAttack + chargeAttackPercent + (opening.player.shrineDamagePercent ?? 0) + (plan.curioMovement?.percent ?? 0) + (plan.channelPercent ?? 0);
  if (march || firstAttack) opening = { ...opening, worldCurseFlags: { ...flags, ...(march && { marchTurn: opening.turn }), ...(firstAttack && { attacked: true as const }) } };
  const bonus = cardDef.momentumBonus && hasMomentumFor(opening.player, cardDef.type) ? cardDef.momentumBonus : undefined;
  const printedOrder = withoutTrailingMomentum(equipment.effects, cardDef.type);
  const effects = bonus ? [...printedOrder, bonus] : printedOrder;
  // Imbued damage joins the card's own Damage; the rest proc per hit.
  const { own, extra } = foldImbuedDamage(effects, plan.imbued, plan.extraHit);
  const guardRepeats = guardApplications(cardDef, plan.imbued);
  const isProcPerHit = cardDef.effects.some(
    (effect) => effect.kind === 'damage'
  );
  // AFFLICTIONS ON HIT: an attack card's own afflictions proc on every
  // hit that lands, just like imbued ones (Barbed Volley 2x3, Bleed 2:
  // Bleed 6). A card with no damage lays them once.
  const isOnHitOwn = (effect: CardEffect) =>
    isProcPerHit && isAfflictionEffect(effect) && !isSelfEffect(effect) && !isSweepPastHit(effect, cardDef);
  const splitHits = (effect: CardEffect): CardEffect[] =>
    effect.kind === 'random'
      ? Array.from({ length: paid.player.statuses.hitLimit > 0 ? 1 : effect.hits }, () => effect)
      : effect.kind === 'damage'
        ? (effect.allRandomly ? [{ ...effect, hits: paid.player.statuses.hitLimit > 0 ? 1 : effect.hits }]
          : oneHitAtATime({ ...effect, hits: paid.player.statuses.hitLimit > 0 ? 1 : effect.hits }))
        : oneHitAtATime(effect);
  const beats = own.filter((effect) => !isOnHitOwn(effect)).flatMap(splitHits);
  // Resource spikes and their tradeoffs happen once per played card, not per hit.
  const isOneShot = (effect: ImbuableEffect) => effect.kind === 'strained' || effect.kind === 'fatigue' ||
    (effect.kind === 'energy' && effect.amount >= 3) ||
    (!!plan.imbueAim && isSelfEffect(effect));
  const oneShots = extra.filter(isOneShot);
  const imbuedBeats = [...own.filter(isOnHitOwn), ...extra.filter(effect => !isOneShot(effect))].flatMap(splitHits);
  const hasKnockback = beats.some(effect => effect.kind === 'push' && !effect.noImpactDamage);
  const shockAttack = paid.player.shockPerAttack ? newShockAttack() : undefined;
  const taxiarchEvasions = new Set<number>();
  const reflected = new Map<number, number>();
  const primed = new Set(paid.heroes.filter(unit => unit.statuses.shock > 0).map(unit => unit.uid));
  const bleeders = new Map<number, number>();
  if (isProcPerHit && PHYSICAL_TYPES.has(cardDef.type)) {
    for (const unit of paid.heroes) if (unit.statuses.bleed > 0) bleeders.set(unit.uid, 0);
    if (paid.player.statuses.bleed > 0) bleeders.set(SELF_TARGET_UID, 0);
  }
  const observeBleedHit: HitObserver | undefined = bleeders.size ? (before, after) => {
    for (const [uid, hits] of bleeders) {
      const old = before.heroes.find(unit => unit.uid === uid);
      const hurt = after.heroes.find(unit => unit.uid === uid);
      if (old && hurt && old.hp > 0 && villainWasHit(old, hurt)) bleeders.set(uid, hits + 1);
    }
  } : undefined;
  const states: CombatState[] = [];
  let lastChargeSlain: number | undefined;
  const afflictionConsumersHit = new Set<number>();
  let current = opening;
  let bashGuard: number | undefined;
  if (current !== resolving) states.push(current);
  // Imperative on purpose: each pick aims at the field the last one left
  // (a hero felled by pick 1 can't be hit by pick 2; the aim moves on),
  // and each imbue proc waits to see whether the hit before it landed.
  const placement = placeEffectOf(cardDef);
  const eligible = plan.imbueAim ? targetsInPosition(current, cardId).map(unit => unit.uid) : [];
  let aims = placement ? plan.picks.slice(0, 1) : plan.picks;
  if (plan.imbueAim === 'all') aims = eligible;
  if (plan.imbueAim === 'random' && eligible.length) {
    const [uid, rng] = pickOne(current.rng, eligible);
    current = { ...current, rng };
    states.push(current);
    aims = [uid];
  } else if (plan.imbueAim === 'random') aims = [];
  const pursuit = isPursuitCard(cardDef);
  const leadsWithCharge = cardDef.effects.find(effect => effect.kind !== 'dispel')?.kind === 'charge';
  const shuffles = hasShuffle(cardDef);
  const resolveAim = (requested: number, pick: number, stages: readonly CardEffect[] = beats) => {
    if (isRioSealUid(requested)) {
      for (const effect of stages) {
        if (isDefeated(current.player)) break;
        if (effect.kind === 'damage' && effect.amount > 0 && effect.target === 'one') {
          const next = current.heroes.map(unit => breakRioSeal(unit, requested));
          if (next.some((unit, index) => unit !== current.heroes[index])) {
            current = { ...current, heroes: next };
            states.push(current);
          }
        } else if (isSelfEffect(effect)) {
          current = applyCardEffect(current, effect, SELF_TARGET_UID, cardDef, { ...plan, worldAttackPercent }, guardRepeats);
          states.push(current);
        }
      }
      return;
    }
    if (plan.imbueAim && !targetsInPosition(current, cardId).some(unit => unit.uid === requested)) return;
    if (pursuit && targetRuleOf(cardId) !== 'none' && !targetsInPosition(current, cardId).some(unit => unit.uid === requested)) return;
    const allied = !placement && paid.fieldObjects?.some(unit => unit.uid === requested);
    // A card that opens with a Charge aims from where that Charge will put it (Wraith's Advance).
    const aimFrom = leadsWithCharge && pick === 0 ? positionForCard(current, cardId) : current;
    const aimed = requested === SELF_TARGET_UID || allied || placement || pursuit || namesExecutionTarget(cardDef) ? requested : aimCard(aimFrom, cardId, requested);
    // A HIT FOR 0 PROCS NOTHING: until one of this pick's hits lands
    // (HP or Guard lost), its effects on heroes (Burn, Knockback ...)
    // are skipped; effects on the villain (Guard, Draw) still apply.
    const lane = cardDef.laneSplitPull ? current.heroes.find(hero => hero.uid === aimed)?.row : undefined;
    let hasLanded = false;
    const knockbackHits = hasKnockback ? new Map<number, number>() : null;
    // RELENTLESS (skill tree): any hit attempt carries the card's
    // afflictions, even blocked, for 0, dodged or missed.
    let hasConnected = false;
    const landedTargets = new Set<number>();
    const travelsWithPiercing = (rider: CardEffect) => isAfflictionEffect(rider) && 'target' in rider && rider.target === 'one' && !(rider.kind === 'frost' && rider.fieldWide);
    const isRelentless = afflictsThroughBlocksOf(current.player.skillPicks);
    // A BLOCKED HIT STILL SHOVES (Sam): Knockback/Push only needs the hit to connect;
    // a block stops the damage, not the movement.
    const ridesBlock = (effect: CardEffect) => hasConnected && (effect.kind === 'push' || (isRelentless && isAfflictionEffect(effect)));
    const apply = (effect: CardEffect, target = aimed, source = cardDef) => {
      if (isDefeated(current.player) || (allied && effect.kind !== 'damage' && effect.kind !== 'push' && effect.kind !== 'repair' && !isSelfEffect(effect))) return;
      const before = current;
      if (effect.kind === 'damage' && effect.bash) bashGuard ??= current.player.guard;
      if (effect.kind === 'damage' && target !== SELF_TARGET_UID && current.heroes.some(unit => unit.taxiarch)) {
        const restriction = cardTargetRestriction(source);
        const candidates = effect.cryobombGrid ? spiritBombTargets(current, target)
          : effect.target === 'one' && source.keywords.includes('line') ? lineDamageTargets(current, target)
          : effect.target !== 'one' && restriction
          ? legalTargets(current.heroes, restriction, source.type).map(unit => unit.uid)
          : resolveTargets(current, effect.target === 'random' ? 'all' : effect.target, target, source.type, !source.reach);
        current = updateHeroes(current, candidates, unit => {
          const dodged = evadeTaxiarchWings(unit, current.turn);
          if (dodged) taxiarchEvasions.add(unit.uid);
          return dodged ?? unit;
        });
      }
      if (shuffles && pick > 0 && (effect.kind === 'shuffle' || ('target' in effect && effect.target === 'all'))) return;
      current = effect.kind === 'shuffle' ? resolveShuffle(before, effect.target === 'all', plan.picks)
        : effect.kind === 'place' ? placeWithSummonOpening(current, effect, plan.picks)
        : allied && effect.kind === 'damage' && effect.target === 'one'
        ? strikeAlliedUnit(current, target, cardId, effect, plan.hasAccuracyBonus)
        : allied && effect.kind === 'push' && effect.target !== 'all'
        ? shoveFieldObject(current, target, effect.rows)
        : applyCardEffect(current, effect, target, source, { ...plan, shockAttack, taxiarchEvasions, reflected, worldAttackPercent, bashGuard, onCurseRoll }, guardRepeats, observeBleedHit, step => {
          onDisplacementStep?.(states.length);
          states.push(step);
        });
      if (effect.kind === 'poison') current = applyUnnamedRingPoison(before, current, target);
      if (effect.kind === 'bleed' && isProcPerHit && world?.bleed && current.worldCurseFlags?.bleedTurn !== current.turn) {
        const bled = current.heroes.find(unit => unit.statuses.bleed > (before.heroes.find(old => old.uid === unit.uid)?.statuses.bleed ?? 0));
        if (bled) current = updateHeroes({ ...current, worldCurseFlags: { ...current.worldCurseFlags, bleedTurn: current.turn } }, [bled.uid], unit => addStatus(unit, 'bleed', 2));
      }
      if (effect.kind === 'shock' && current.heroes.some(unit => unit.statuses.shock > (before.heroes.find(old => old.uid === unit.uid)?.statuses.shock ?? 0))) current = { ...current, equipmentResolution: { ...current.equipmentResolution, shockApplied: true } };
      current = flushEquipmentDraw(current);
      if (effect.kind === 'damage' && effect.consumeAfflictions) {
        for (const unit of before.heroes) {
          const hit = current.heroes.find(hero => hero.uid === unit.uid);
          if (unit.hp > 0 && hit && villainWasHit(unit, hit)) afflictionConsumersHit.add(unit.uid);
        }
      }
      const selfHits = bleeders.get(SELF_TARGET_UID);
      if (effect.kind === 'damage' && selfHits !== undefined && target === SELF_TARGET_UID && villainWasHit(before.player, current.player))
        bleeders.set(SELF_TARGET_UID, selfHits + 1);
      const isAttack = effect.kind === 'damage' || effect.kind === 'reap';
      if (coalOath && (isAttack || effect.kind === 'random') && target !== SELF_TARGET_UID) {
        const struck = before.heroes.filter(unit => unit.hp > 0 && !oathBurned.has(unit.uid) &&
          current.heroes.some(now => now.uid === unit.uid && now.hp > 0 && villainWasHit(unit, now)));
        for (const unit of struck) oathBurned.add(unit.uid);
        if (struck.length) current = updateHeroes(current, struck.map(unit => unit.uid), unit =>
          applyBurn(unit, STORY_CURIO_RELICS.coalOath.firstAttackBurn, current.player));
      }
      if (effect.kind === 'damage' && effect.target === 'one' && plan.pierceCount > 0 && imbuedBeats.some(travelsWithPiercing)) {
        landedTargets.clear();
        for (const old of before.heroes) {
          const now = current.heroes.find(unit => unit.uid === old.uid);
          if (old.hp > 0 && now && villainWasHit(old, now)) landedTargets.add(old.uid);
        }
      }
      // Count the card's own damage before Shock or other triggered damage.
      if (knockbackHits && isAttack) tallyKnockbackHits(knockbackHits, before, current);
      if ((effect.kind === 'displacement' || effect.kind === 'shuffle' || (pursuit && effect.kind === 'push')) && current.heroes !== before.heroes) onDisplacementStep?.(states.length);
      states.push(current);
      if (knockbackHits?.size && effect.kind === 'push' && !effect.noImpactDamage) {
        const impact = knockbackImpact(before, current, knockbackHits, plan.pierceCount > 0 ? true : plan.penetrates ? 'penetrate' : false);
        if (impact !== current) {
          if (onKnockbackImpact) {
            const targets = impact.heroes.filter((unit, i) => {
              const beforeImpact = current.heroes[i];
              return beforeImpact && (unit.damageTaken > beforeImpact.damageTaken || unit.guard < beforeImpact.guard);
            }).map(unit => unit.uid);
            if (targets.length) onKnockbackImpact(states.length, targets);
          }
          current = impact;
          states.push(current);
        }
      }
      // The attack and a successful Knockback landing are separate hits on a barrel.
      if (allied && hasLanded && current !== before && effect.kind === 'push' &&
          effect.target !== 'all' && !effect.noImpactDamage) {
        current = hitFieldObject(current, target, { kind: 'knockback' });
        states.push(current);
      }
      if (effect.kind === 'pull' || effect.kind === 'push') {
        if (effect.kind === 'push' && !effect.noImpactDamage) {
          const targets = effect.target === 'all' ? resolveTargets(before, 'all', target, source.type, !source.reach) : [target];
          const shattered = shatterKnockedHeroes(current, targets, effect.rows, equipmentSignatureKinds(paid, cardDef).includes('rimebreaker') ? 25 : 0);
          if (shattered !== current) { current = shattered; states.push(current); }
        }
        const displaced = burstDisplacedHex(before, current);
        const reacted = effect.kind === 'push' && !effect.noImpactDamage
          ? burstKnockbackBarrels(before, respondToKnockback(before, displaced)) : displaced;
        const triggered = effect.kind === 'push' ? triggerEnteredTraps(before, reacted) : reacted;
        if (triggered !== current) {
          current = triggered;
          states.push(current);
        }
      }
      // SHOCK CHAIN: a burst on this beat sets off the other Shocks, a beat each.
      if (primed.size && current.heroes.some(unit => {
        const old = before.heroes.find(hero => hero.uid === unit.uid);
        return old && didShockBurst(old, unit);
      })) {
        for (const heroes of shockChain(before.heroes, current.heroes, primed, current.player)) {
          current = { ...current, heroes };
          states.push(current);
        }
        primed.clear();
      }
    };
    for (const [index, effect] of stages.entries()) {
      if (cardDef.laneSplitPull && ((effect.kind === 'pull' && lane !== 'back') || (effect.kind === 'damage' && lane !== 'front'))) continue;
      // If Rampage cannot reach another target, stop the swings but keep the self-cost.
      if (cardId === 'cycloneCleave' && !paid.player.legacyStoryPolish && effect.kind === 'damage' && !hasCycloneTarget(current)) continue;
      if (effect.kind === 'damage' && effect.allRandomly) {
        // Roll again from every eligible enemy for each strike, including repeats.
        for (let strike = 0; strike < effect.hits && !isDefeated(current.player); strike += 1) {
          const eligible = allRandomTargets(current.heroes, cardDef.type);
          if (!eligible.length) break;
          const [old, rng] = pickOne(current.rng, eligible);
          current = { ...current, rng };
          const uid = old.uid;
          apply({ ...effect, hits: 1, target: 'one' }, uid);
          const hit = current.heroes.find(unit => unit.uid === uid);
          if (!hit || !villainWasHit(old, hit)) continue;
          hasConnected = true;
          hasLanded = true;
          for (const rider of imbuedBeats) {
            const local = rider.kind === 'poison' || rider.kind === 'hex' || rider.kind === 'burn' ||
              rider.kind === 'bleed' || rider.kind === 'shock' || rider.kind === 'vex' || rider.kind === 'weaken' ||
              (rider.kind === 'frost' && !rider.fieldWide);
            apply(local && rider.target === 'all' ? { ...rider, target: 'one' } : rider, uid);
          }
        }
        continue;
      }
      // Self drawbacks belong to the play, not each selected target.
      if (pick > 0 && (effect.kind === 'strained' || effect.kind === 'fatigue')) continue;
      if (effect.kind === 'random') {
        if (isDefeated(current.player)) break;
        if (effect.baseDamage) {
          apply({ kind: 'damage', amount: effect.baseDamage, hits: 1, target: 'one' });
          if (isDefeated(current.player)) break;
        }
        const [outcome, rng] = pickOne(current.rng, randomOutcomes(effect.amount));
        current = { ...current, rng };
        const source = randomOutcomeCard(cardDef, outcome);
        if (isSelfEffect(outcome.effect)) apply(outcome.effect, SELF_TARGET_UID, source);
        else if (effect.baseDamage) apply(outcome.effect, aimed, source);
        else {
          const [aim, rolled] = randomAim(current, !source.reach, source.type, cardTargetRestriction(source));
          current = rolled;
          if (aim.uid >= 0) apply(outcome.effect, aim.uid, source);
          else states.push(current); // Persist this roll even when it finds no valid target.
        }
        continue;
      }
      const before = current;
      // Dispel and a leading Pull resolve before the attack, not as hit riders.
      const isOnHit = isProcPerHit && effect.kind !== 'damage' && effect.kind !== 'dispel' && effect.kind !== 'displacement' &&
        ((effect.kind !== 'pull' && !(pursuit && effect.kind === 'push')) || hasConnected);
      if (isOnHit && !hasLanded && !isSelfEffect(effect) && !ridesBlock(effect) && !isSweepPastHit(effect, cardDef)) continue;
      apply(effect);
      const isLandedHit =
        effect.kind === 'damage' && (aimed === SELF_TARGET_UID
          ? villainWasHit(before.player, current.player) : allied ? before.fieldHits !== current.fieldHits : hasLandedHit(before, current));
      const clearedByHit = cardId === 'cycloneCleave' && isLandedHit && stages.slice(index + 1).some(beat => beat.kind === 'damage') &&
        before.heroes.some(unit => unit.row === 'front' && !isDefeated(unit) &&
          current.heroes.some(hit => hit.uid === unit.uid && isDefeated(hit)));
      // Every hit attempt counts for RELENTLESS: blocked, 0, dodged or missed.
      const isConnectedHit = isLandedHit || effect.kind === 'damage';
      hasLanded ||= isLandedHit;
      hasConnected ||= isConnectedHit;
      if (isLandedHit) imbuedBeats.forEach(rider => {
        if (plan.pierceCount > 0 && effect.kind === 'damage' && effect.target === 'one' && travelsWithPiercing(rider) && !allied && aimed !== SELF_TARGET_UID)
          landedTargets.forEach(uid => apply(rider, uid));
        else apply(rider);
      });
      else if (isConnectedHit && isRelentless) imbuedBeats.filter(isAfflictionEffect).forEach(rider => apply(rider));
      if (!clearedByHit || current.heroes.some(unit => unit.row === 'front' && !isDefeated(unit) && !isAloft(unit))) continue;
      const cleared = removeFallen(current);
      if (cleared.slain === before.slain) continue;
      const charged = moveFree(cleared, 'charge');
      if (charged === cleared) continue;
      lastChargeSlain = charged.slain;
      // The Charge earns Momentum for the next card, not the rest of this one.
      current = { ...charged, player: { ...charged.player, statuses: {
        ...charged.player.statuses, momentum: current.player.statuses.momentum,
      } } };
      states.push(current);
    }
    if (!isProcPerHit && pick === 0) imbuedBeats.forEach(rider => apply(rider));
  };
  if (pursuit) {
    const targets = [...new Set(aims)];
    const chargeBeat = pursuitChargeAt(beats);
    targets.forEach((uid, pick) => resolveAim(uid, pick, beats.slice(0, chargeBeat)));
    const advance = beats[chargeBeat];
    const charged = moveFromCard(current, 'charge', advance?.kind === 'charge' ? advance.rows : undefined);
    if (charged !== current) {
      onDisplacementStep?.(states.length);
      states.push(charged);
      current = charged;
    }
    targets.forEach((uid, pick) => resolveAim(uid, pick, beats.slice(chargeBeat + 1)));
  } else aims.forEach((uid, pick) => resolveAim(uid, pick));
  for (const gift of oneShots) {
    if (isDefeated(current.player)) break;
    current = applyCardEffect(current, gift, SELF_TARGET_UID, cardDef, plan, guardRepeats, observeBleedHit);
    states.push(current);
  }
  // A Bash snapshots Guard once, even when it hits several targets. Spend half after all hits.
  const spentGuard = Math.floor((bashGuard ?? 0) / 2);
  if (spentGuard > 0) {
    current = { ...current, player: { ...current.player, guard: Math.max(0, current.player.guard - spentGuard) } };
    states.push(current);
  }
  // BLEED: combine each target's landed hits into one final damage beat.
  const counted = biteBleedOnAttack(paid, current, bleeders);
  if (counted !== current) states.push(counted);
  const consumed = afflictionConsumersHit.size ? updateHeroes(counted, [...afflictionConsumersHit], consumeAllAfflictions) : counted;
  if (consumed !== counted) states.push(consumed);
  let equipped = consumed;
  const activeEquipment = equipmentSignatureKinds(paid, cardDef);
  if (activeEquipment.includes('penitentHook')) {
    const primary = plan.picks[0];
    if (primary !== undefined && equipped.heroes.some(unit => unit.uid === primary && unit.hp > 0)) equipped = pullThroughTraps(equipped, new Set([primary]), 1);
  }
  if (activeEquipment.includes('almsblade')) equipped = gainEnergy(equipped, 1, combatantBonuses(equipped.player).maxEnergy);
  if (activeEquipment.includes('mercySeat')) {
    const player = { ...equipped.player, statuses: { ...equipped.player.statuses, protection: Math.min(4, equipped.player.statuses.protection + 2) }, protectionCast: true };
    equipped = { ...equipped, player };
  }
  for (const kind of activeEquipment) {
    if (kind === 'stormRosary') {
      const primary = equipped.heroes.find(unit => unit.uid === plan.picks[0]);
      const chain = equipped.heroes.find(unit => unit.uid === plan.equipmentShockTarget && unit.hp > 0);
      if (!equipped.equipmentResolution?.shockApplied || !primary || !chain || !equipmentAdjacent(primary, chain)) continue;
      equipped = updateHeroes(equipped, [chain.uid], unit => addStatus(unit, 'shock', afflictionAmount(2, equipped.player, 'shock', unit)));
    }
    equipped = spendEquipmentRule(equipped, kind);
  }
  if (paid.equipmentRepeatPlay && equipmentReady(paid, 'repeatDamage')) equipped = spendEquipmentRule(equipped, 'repeatDamage');
  if (equipped !== consumed) states.push(equipped);
  const guarded = guardFromFightSkills(paid, equipped, cardDef, plan.imbueAim ? { ...plan, picks: aims } : plan);
  if (guarded !== consumed) states.push(guarded);
  return { states: states.map(state => { const { equipmentShockTarget, ...settled } = state; return { ...settled, equipmentChoir: false }; }), lastChargeSlain };
};

/** Two conditional styles earn Guard once per turn, after a successful card. */
function guardFromFightSkills(before: CombatState, after: CombatState, card: CardDef, plan: PlayPlan): CombatState {
  if (before.player.legacyCombatSkills || !plan.picks.some(uid => uid !== SELF_TARGET_UID)) return after;
  if (card.type === 'curse' && after.grimoireGuardTurn !== after.turn) {
    const guard = grimoireGuardOf(after.player);
    if (guard > 0 && after.heroes.some(unit => before.heroes.some(old => old.uid === unit.uid && old !== unit))) {
      return { ...after, grimoireGuardTurn: after.turn, player: addGuard(after.player, guard) };
    }
  }
  if (card.type === 'melee' && card.edge === 'sharp' && after.fleshWoundGuardTurn !== after.turn) {
    const guard = fleshWoundGuardOf(after.player);
    if (guard > 0 && hasLandedHit(before, after)) return { ...after, fleshWoundGuardTurn: after.turn, player: addGuard(after.player, guard) };
  }
  return after;
}

/** Apply one Bleed bonus to each target that was bleeding before the attack. */
const biteBleedOnAttack = (
  before: CombatState,
  after: CombatState,
  hits: ReadonlyMap<number, number>
): CombatState => {
  const selfHits = hits.get(SELF_TARGET_UID) ?? 0;
  const player = selfHits && after.player.hp > 0
    ? bleedOnAttack(after.player, before.player.statuses.bleed, before.player, selfHits) : after.player;
  const struck = after.heroes.filter(unit => unit.hp > 0 && (hits.get(unit.uid) ?? 0) > 0);
  if (!struck.length) return player === after.player ? after : { ...after, player };
  return updateHeroes({ ...after, player }, struck.map(unit => unit.uid), unit =>
    bleedOnAttack(unit, before.heroes.find(hero => hero.uid === unit.uid)?.statuses.bleed ?? 0, before.player, hits.get(unit.uid) ?? 0)
  );
};

/** True when the card in that hand slot has `keyword` (printed or imbued). */
const isPlayWith = (
  state: CombatState,
  handIndex: number,
  keyword: CardKeyword
): boolean => {
  const cardId = state.hand[handIndex];
  return (
    cardId !== undefined &&
    ((cardId === 'returnOfTheScythe' && state.player.legacyScytheEbb && keyword === 'charge') || cardHasKeyword(cardId, cardImbuesAt(state, handIndex), keyword))
  );
};

/** The saved keyword ID still identifies printed and imbued card Accuracy. */
const hasCardAccuracy = (state: CombatState, handIndex: number): boolean =>
  isPlayWith(state, handIndex, 'longRange');

/** Whether the current shot has a distance penalty. */
export const aimHasRangePenalty = (state: CombatState, handIndex: number, unit: HeroUnit): boolean => {
  const id = state.hand[handIndex];
  if (id === undefined) return false;
  const card = issuedCard(state, id);
  if (unit.taxiarchStar && card.type === 'range') return false;
  if (!state.player.legacyRangeRules) return false;
  if (!isOutOfRangeShot(card.type, combatRowOf(unit), false) || card.effects.every(effect => effect.kind === 'dispel' || effect.kind === 'disrupt')) return false;
  return shotAccuracy(card.type, unit, false, totalCardAccuracy(state, handIndex, card.type, unit), 1, state.player.legacyRangeRules) < 1;
};

/** The villain's bonus to each shot's chance to land (Sharpshooter). */
const accuracyBonusOf = (villain: Combatant, type: CardType): number =>
  (villain.statuses.sharpshooter > 0 ? SHARPSHOOTER_ACCURACY_BONUS : 0) +
  (type === 'magic' && usesLegacyArcaneFocus(villain) ? legacyArcaneAccuracyOf(villain.skillPicks) : 0) +
  // STEADY AIM (skill tree): Range shots land more often.
  (type === 'range' ? rangeAccuracyBonusOf(villain.skillPicks) : 0) +
  (usesBonusAccuracy(type) && (villain.traits || villain.equipment) ? combatantBonuses(villain).accuracyPercent / 100 : 0) +
  (usesBonusAccuracy(type) ? ((villain.turnAccuracy ?? 0) + storyCurioModifierPercent(villain.storyCurioFight, 'accuracy')) / 100 : 0) +
  (type === 'magic' ? storyCurioModifierPercent(villain.storyCurioFight, 'magicAccuracy') / 100 : 0);

/** Accuracy from the player plus the printed or imbued Longrange bonus (Backline targets only). */
const totalCardAccuracy = (state: CombatState, index: number, type: CardType, unit: HeroUnit): number =>
  accuracyBonusOf(state.player, type) + longRangeAccuracyOn(hasCardAccuracy(state, index), unit);

/**
 * The chance (0..1) that each shot of the card in `handIndex` lands on
 * `unit` (see shotHitChance: Out of Range and Aloft). Shown on the aim
 * arrow.
 */
export const aimCritChance = (state: CombatState, index: number, unit: HeroUnit): number => {
  const id = state.hand[index];
  if (id === undefined) return 0;
  const card = issuedCard(state, id);
  if (!state.player.legacyEnergyAccuracy || !usesBonusAccuracy(card.type) || ![...card.effects, ...imbuedEffects(imbuesAt(state, index))].some(e => e.kind === 'damage' || e.kind === 'reap')) return 0;
  return legacyCritChance(state.player, card.type, shotAccuracy(card.type, unit, false, totalCardAccuracy(state, index, card.type, unit), 1, state.player.legacyRangeRules));
};
export const aimHitChance = (
  state: CombatState,
  handIndex: number,
  unit: HeroUnit
): number => {
  const cardId = state.hand[handIndex];
  if (cardId === undefined) return 1;
  const card = issuedCard(state, cardId);
  if (isRioSealUid(unit.uid) || (unit.taxiarchStar && card.type === 'range')) return 1;
  if ((unit.taxiarch?.wings ?? 0) > 0 && unit.taxiarch?.evadedTurn !== state.turn && !unit.statuses.pin && card.effects.some(effect => effect.kind === 'damage')) return 0;
  if (card.effects.every(effect => effect.kind === 'dispel' || effect.kind === 'disrupt')) return 1;
  if (card.laneSplitPull && unit.row === 'back') return 1;
  if (targetRuleOf(cardId, card) === 'meleePull') {
    const pull = card.effects.find(effect => effect.kind === 'pull');
    const moved = pullHero(state.heroes, unit.uid, pull?.rows ?? 1).find(hero => hero.uid === unit.uid);
    if (!moved || isAloft(moved) || rowDepth(moved.row) > meleeReachOf(state.player.skillPicks, state.player.legacyCombatSkills)) return 0;
  }
  return shotHitChance(card.type, unit, false, totalCardAccuracy(state, handIndex, card.type, unit), 1, state.player.legacyRangeRules);
};

/**
 * The plan for playing the card in `handIndex`, or null when the play
 * is illegal (unplayable, or an Imbue card without a slot it may imbue).
 */
const planPlay = (
  state: CombatState,
  handIndex: number,
  targetUid: number,
  targetUids: readonly number[] | undefined,
  imbueIndex: number | undefined
): PlayPlan | null => {
  const cardId = state.hand[handIndex];
  const self = targetUid === SELF_TARGET_UID;
  if (cardId === undefined || (self ? !canPlayCardOnSelf(state, handIndex) : !canPlayCard(state, handIndex))) return null;
  if (targetUids?.some(uid => (uid === SELF_TARGET_UID) !== self)) return null;
  const card = issuedCard(state, cardId);
  const chosenTargets = targetUids ?? [targetUid];
  const includesSeal = isRioSealUid(targetUid) || chosenTargets.some(isRioSealUid);
  if (includesSeal) {
    const legal = targetsFor(state, cardId, handIndex).map(unit => unit.uid);
    const mainPicks = equipmentBasePicks(state, cardId);
    if (!canAimAtRioSeal(state, cardId) || !!imbueAimOf(state, handIndex) ||
        chosenTargets[0] !== targetUid || chosenTargets.length !== cardPicksRequired(state, cardId) ||
        !chosenTargets.slice(0, mainPicks).every(uid => legal.includes(uid))) return null;
  }
  const placement = placeEffectOf(card);
  const wallSlots = placement?.object === 'iceWall' && !targetUids ? openPlacementSlots(state) : [];
  const placementPicks = wallSlots.includes(targetUid)
    ? [targetUid, ...wallSlots.filter(seat => seat !== targetUid)].slice(0, placement?.count)
    : targetUids ?? [targetUid];
  if (placement && (self || placementPicks[0] !== targetUid || !canPlaceFieldObjects(state, placement, placementPicks))) return null;
  const shuffles = hasShuffle(card);
  const imbueAim = imbueAimOf(state, handIndex);
  let picks = imbueAim ? [] : placement ? placementPicks : self ? [SELF_TARGET_UID] : shuffles ? [...(targetUids ?? [targetUid])] : requestedPicks({ ...card, targets: equipmentBasePicks(state, cardId) }, targetUid, targetUids);
  const extraTarget = card.targets >= 2 && (equipmentReady(state, 'target') || (card.type === 'range' && equipmentReady(state, 'scatterbell')));
  if (extraTarget) {
    const legal = targetsInPosition(positionForCard(state, cardId, handIndex), cardId).map(unit => unit.uid);
    const valid = includesSeal ? [...legal, ...chosenTargets.filter(isRioSealUid)] : legal;
    picks = [...new Set([...picks, ...legal])].filter(uid => valid.includes(uid)).slice(0, equipmentBasePicks(state, cardId));
  }
  const positioned = positionForCard(state, cardId, handIndex);
  const chainChoice = equipmentStormChoice(state, cardId) ? targetUids?.[equipmentBasePicks(state, cardId)] : undefined;
  const primary = positioned.heroes.find(unit => unit.uid === picks[0]);
  const chain = chainChoice === primary?.uid ? undefined : positioned.heroes.find(unit => unit.uid === chainChoice && unit.hp > 0 && !unit.inReserve);
  if (chainChoice !== undefined && chainChoice !== picks[0] && (!primary || !chain || !equipmentAdjacent(primary, chain))) return null;
  if (imbueAim && !targetsInPosition(positioned, cardId).length) return null;
  if (shuffles && (picks.length !== cardPicksRequired(positioned, cardId) || picks[0] !== targetUid ||
      !shuffleTargets(positioned, picks.length === 2 ? picks[0] : undefined).some(unit => unit.uid === picks.at(-1)))) return null;
  if ((card.laneSplitPull || cardTargetRestriction(card) || card.keywords.includes('line') || namesExecutionTarget(card)) && targetRuleOf(cardId) !== 'none' && picks.some(uid => !targetsInPosition(positioned, cardId).some(unit => unit.uid === uid))) return null;
  const legalAllies = alliedTargetsInPosition(positioned, cardId);
  if (card.effects.some(effect => effect.kind === 'repair') && picks.some(uid => !legalAllies.some(unit => unit.uid === uid))) return null;
  if (!placement && picks.some(uid => state.fieldObjects?.some(unit => unit.uid === uid) &&
      !legalAllies.some(unit => unit.uid === uid))) return null;
  // Reject an explicit click on a cloaked unit instead of spending the card on a different one.
  if (!self && targetRuleOf(cardId) !== 'none' &&
      state.heroes.some(unit => isCloaked(unit) && picks.includes(unit.uid))) return null;
  const isImbue = imbueEffectOf(cardId) !== undefined;
  if (isImbue && !imbueSlotsFor(state, handIndex).includes(imbueIndex ?? -1))
    return null;
  // The played card leaves the hand first, so later slots shift down.
  const asked = imbueIndex ?? -1;
  const window = state.storyCurioMovementWindow ?? 'unarmed';
  const curioMovement = advanceStoryCurioMovementWindow(window,
    card.type === 'movement' ? 'movement' : !self && card.effects.some(effect =>
      (effect.kind === 'damage' || effect.kind === 'reap' || effect.kind === 'random') && !isSelfEffect(effect))
      ? 'attack' : 'other',
    state.player.storyCurioFight);
  return {
    ...(curioMovement.window !== window && { curioMovement }),
    picks,
    imbueAim,
    imbued: imbuedEffects(imbuesAt(state, handIndex)),
    directDamagePercent: imbueDamageTrade(imbuesAt(state, handIndex))?.damagePercent,
    slot: asked > handIndex ? asked - 1 : asked,
    pierceCount: equipmentPiercing(state, cardId, handIndex),
    penetrates: isPlayWith(state, handIndex, 'penetrate'),
    hasAccuracyBonus: hasCardAccuracy(state, handIndex),
    isRampage: isPlayWith(state, handIndex, 'rampage'),
    hasCharge: isPlayWith(state, handIndex, 'charge'),
    equipmentChoir: equipmentChoirEligible(state, issuedCard(state, cardId)),
    ...(chain && { equipmentShockTarget: chain.uid }),
    extraHit: isPlayWith(state, handIndex, 'extraHit'),
  };
};

/** Existing Piercing and the Backstep payoff use one shared eligibility check. */
function equipmentPiercing(state: CombatState, cardId: CardId, handIndex: number): number {
  const base = piercingCountOf(cardId, cardImbuesAt(state, handIndex));
  const card = issuedCard(state, cardId);
  if (card.type !== 'range') return base;
  return base + (base > 0 ? equipmentValue(state.player.equipment, 'piercing') + (equipmentReady(state, 'sightline') ? 1 : 0) : 0) + (state.equipmentBackstepTurn === state.turn && equipmentReady(state, 'crosswind') ? 1 : 0);
}

// --- KEEPSAKE FREE PLAYS ---
/** One free play per eligible copy: two copies of a card share two free plays. */
const keepsakeBonusUses = (eligible: readonly CardId[]): Partial<Record<CardId, number>> | undefined =>
  eligible.length ? eligible.reduce<Partial<Record<CardId, number>>>((bonus, id) => ({ ...bonus, [id]: (bonus[id] ?? 0) + 1 }), {}) : undefined;

/** A Keepsake free play spends no Consume: the card goes to discard unless it Removes or is an Imbue. */
const pileFreePlay = (state: CombatState, cardId: CardId, imbues: readonly Imbue[], copy?: number): CombatState => {
  const isImbue = imbueEffectOf(cardId) !== undefined;
  const isRemoved = cardHasKeyword(cardId, imbues, 'remove') || isImbue;
  const copies = state.copies && copy !== undefined
    ? { copies: { ...state.copies, discard: isRemoved ? state.copies.discard : [...state.copies.discard, copy] } }
    : {};
  return isRemoved
    ? { ...state, ...copies, removedPile: [...state.removedPile, cardId] }
    : { ...state, ...copies, discardPile: [...state.discardPile, cardId] };
};

/**
 * Where a played card goes. A limited-use card leaves the fight after
 * its last use. Remove and Imbue cards leave the fight after one play.
 * Every other card goes to the discard pile.
 */
const pileThePlayed = (
  state: CombatState,
  cardId: CardId,
  imbues: readonly Imbue[],
  copy?: number
): CombatState => {
  const enhancedCopy = copy !== undefined && copy === state.player.equipmentUsesCopy;
  // Keepsake (v139+): a free play is spent before the card's own Consume count, so run-wide counts never move.
  const freePlays = state.player.equipmentBonusUses?.[cardId] ?? 0;
  if (freePlays > 0) return pileFreePlay({ ...state, player: { ...state.player, equipmentBonusUses: { ...state.player.equipmentBonusUses, [cardId]: freePlays - 1 } } }, cardId, imbues, copy);
  const { usesSpent: nextUses, isExhausted } = spendUse(
    enhancedCopy ? { [cardId]: state.equipmentUsesSpent ?? 0 } : state.usesSpent, cardId, bonusUsesOf(getCard(cardId).type, state.player.skillPicks), enhancedCopy ? 1 : 0, state.player.legacyAngelHeart
  );
  const usesSpent = enhancedCopy ? state.usesSpent : nextUses;
  const isImbue = imbueEffectOf(cardId) !== undefined;
  const legacyConsumable = state.player.legacyCombatSkills && !getCard(cardId).fixedUses && !isFightUse(cardId);
  const runLimited = hasRunUses(cardId, state.player.legacyStoryPolish, state.player.runWideUses);
  const destroyed = (isExhausted && (legacyConsumable || runLimited)) || (state.copies !== undefined && isImbue);
  const destroyedWithoutRemoval = destroyed && runLimited && !state.player.legacyStoryPolish;
  const isRemoved = isExhausted || cardHasKeyword(cardId, imbues, 'remove') || isImbue;
  const spent = {
    ...state,
    usesSpent,
    ...(enhancedCopy && { equipmentUsesSpent: nextUses[cardId] ?? 0 }),
    exhausted: destroyed ? [...state.exhausted, cardId] : state.exhausted,
    ...(state.copies && copy !== undefined && { copies: {
      ...state.copies,
      discard: isRemoved ? state.copies.discard : [...state.copies.discard, copy],
      destroyed: destroyed ? [...state.copies.destroyed, copy] : state.copies.destroyed,
    } }),
  };
  if (destroyedWithoutRemoval) return spent;
  return isRemoved
    ? { ...spent, removedPile: [...spent.removedPile, cardId] }
    : { ...spent, discardPile: [...spent.discardPile, cardId] };
};

/** True when the card in `handIndex` seals on play (printed Wait/Channel or a Channel imbue). */
export const playWaits = (state: CombatState, handIndex: number): boolean => {
  const cardId = state.hand[handIndex];
  return cardId !== undefined && (!!cardForCombat(cardId, state.player.legacyEnergyAccuracy).waitTurns ||
    imbuedChannelTurnsOf(cardImbuesAt(state, handIndex)) > 0);
};

/**
 * Plays the card in `handIndex` at the hero with `targetUid` (or, for a
 * Target N card, at each hero in `targetUids` in turn; the same hero
 * may be picked more than once). Illegal plays (no such card, not
 * enough energy, fight over) return the state unchanged, so bad input
 * can never corrupt a run.
 */
export const playCard = (
  state: CombatState,
  handIndex: number,
  targetUid: number,
  targetUids?: readonly number[],
  imbueIndex?: number,
  onCurseRoll?: CurseRollObserver,
): CombatState => {
  const cardId = state.hand[handIndex];
  const plan = planPlay(state, handIndex, targetUid, targetUids, imbueIndex);
  if (cardId === undefined || !plan) return state;
  // HERALD OF THE ARCANE / OVERWHELMING POWER (skill tree): Channel spells seal longer and grow faster.
  // CHANNEL IMBUE: a Channel wax adds its turns to an instant Magic spell.
  const imbuedChannel = imbuedChannelTurnsOf(cardImbuesAt(state, handIndex));
  const isChannel = getCard(cardId).keywords.includes('channel') || imbuedChannel > 0;
  const picks = state.player.skillPicks;
  const wait = (cardForCombat(cardId, state.player.legacyEnergyAccuracy).waitTurns ?? 0) + imbuedChannel + (isChannel ? heraldChannelTurnsOf(picks) : 0);
  const channelGrowth = isChannel ? overwhelmingPowerGrowthOf(picks) : 0;
  const payment = payForCard(state, handIndex, wait === 0);
  const paid = plan.curioMovement ? { ...payment, storyCurioMovementWindow: plan.curioMovement.window } : payment;
  const imbues = cardImbuesAt(state, handIndex);
  const copy = state.copies?.hand[handIndex];
  const queued = paid.pendingWaitPlays ?? [];
  const nextId = paid.nextWaitPlayId ?? queued.length;
  const waitId = state.turn + ':' + nextId;
  const entry: CombatHistoryRecord = {
    turn: state.turn,
    cardId,
    cost: state.energy - paid.energy,
    ...(imbues.length ? { imbues } : {}),
    ...(state.usesSpent[cardId] ? { usesSpent: state.usesSpent[cardId] } : {}),
    ...(wait > 0 && { waitId }),
  };
  const withHistory = { ...paid, playHistory: appendCombatHistory(state.playHistory, entry) };
  if (wait > 0) {
    const pending: PendingWaitPlay = {
      id: waitId, castTurn: state.turn,
      cardId, resolvesOnTurn: state.turn + Math.max(1, wait - (equipmentReady(state, 'wait') ? equipmentValue(state.player.equipment, 'wait') : 0)), plan, imbues,
      ...(copy !== undefined && { copy }),
      ...(channelGrowth > 0 && { channelGrowth }),
    };
    return equipmentAfterManual(thawAfterPlayerAction(state, { ...spendEquipmentRule(withHistory, 'wait'), equipmentResolvingManual: false, nextWaitPlayId: nextId + 1, pendingWaitPlays: [...queued, pending] }));
  }
  const resolved = resolvePaidCard(state, withHistory, cardId, plan, imbues, copy, imbuesAt(state, handIndex), undefined, handIndex, false, onCurseRoll);
  const echo = !state.equipmentAutomatic && withHistory.equipmentManualCount === 1 && equipmentValue(state.player.equipment, 'echoFirst') > 0;
  const card = getCard(cardId);
  const eligible = !card.waitTurns && !card.lastingTurns && !card.uses && !card.fixedUses && !card.keywords.includes('exhaust') && !card.keywords.includes('fightUse') && !card.effects.some(effect => effect.kind === 'place');
  let result = resolved;
  if (echo && eligible) {
    const legal = new Set((plan.picks.some(isRioSealUid) ? targetsFor(result, cardId) : targetsInPosition(result, cardId)).map(unit => unit.uid));
    const picks = targetRuleOf(cardId) === 'none' ? plan.picks : plan.picks.filter(uid => legal.has(uid));
    if (targetRuleOf(cardId) === 'none' || picks.length) {
      const automatic = { ...result, equipmentAutomatic: true, equipmentResolvingManual: false };
      result = removeFallen(cardBeats(automatic, cardId, { ...plan, picks, ...(plan.curioMovement && { curioMovement: { ...plan.curioMovement, percent: 0 } }) }).states.at(-1) ?? automatic);
    }
  }
  const settled = { ...equipmentAfterManual({ ...thawAfterPlayerAction(state, result), equipmentAutomatic: state.equipmentAutomatic ?? false }), equipmentResolvingManual: false };
  // The entry object itself marks this play, so a same-named card played earlier is never credited.
  return creditCardDamage(settled, record => record === entry, damageDealtToHeroes(state, settled));
};

/** Award only the third manual play, using the normal resource caps. */
function equipmentAfterManual(state: CombatState): CombatState {
  if (state.equipmentAutomatic || state.equipmentManualCount !== 3 || state.equipmentManualTurn !== state.turn) return state;
  if (!equipmentReady(state, 'thirdDraw') && !equipmentReady(state, 'bloodToll')) return state;
  const blood = equipmentValue(state.player.equipment, 'bloodToll');
  const marked = spendEquipmentRule(spendEquipmentRule(state, 'thirdDraw'), 'bloodToll');
  return drawCards(blood ? gainEnergy(marked, 1, combatantBonuses(state.player).maxEnergy) : marked, 1);
}

/** Physical copy keys let identical cards keep their own repeat allowance. */
const repeatKey = (id: CardId, copy?: number) => copy === undefined ? id : '#' + copy;

/** Remaining returns shown in the hand, using the same budget as combat. */
export function repeatsRemaining(state: CombatState, id: CardId, copy?: number): number {
  if (state.player.legacyCombatSkills) return 0;
  return Math.max(0, (issuedCard(state, id).repeatAfterPlay?.count ?? 0) - (state.repeatsSpent?.[repeatKey(id, copy)] ?? 0));
}

/** Return a replayable card to hand once per charge without copying transient gifts. */
function repeatPlayedCard(state: CombatState, id: CardId, copy: number | undefined, owned: readonly Imbue[], all: readonly Imbue[], priorSlot?: number): CombatState | undefined {
  const gearReturn = state.equipmentResolvingManual && equipmentReady(state, 'redRequiem') && !issuedCard(state, id).repeatAfterPlay && getCard(id).effects.some(effect => effect.kind === 'bleed');
  if ((!gearReturn && !repeatsRemaining(state, id, copy)) || cardHasKeyword(id, all, 'remove') || cardHasKeyword(id, all, 'exhaust') || cardHasKeyword(id, all, 'fightUse')) return undefined;
  if (state.hand.length >= handCapacity(state.player)) return undefined;
  const key = repeatKey(id, copy);
  const tracked = { ...(gearReturn ? spendEquipmentRule(state, 'redRequiem') : state), repeatsSpent: { ...state.repeatsSpent, [key]: (state.repeatsSpent?.[key] ?? 0) + 1 } };
  if (priorSlot !== undefined && issuedCard(state, id).repeatAfterPlay?.name === 'Reload') {
    const insert = <T,>(values: readonly T[], value: T): T[] => [...values.slice(0, priorSlot), value, ...values.slice(priorSlot)];
    return { ...tracked, hand: insert(state.hand, id),
      handImbues: insert(state.hand.map((_, index) => imbuesAt(state, index)), [...owned]),
      ...(state.handFatigue && { handFatigue: insert(state.hand.map((_, index) => fatigueAt(state, index)), 0) }),
      ...(state.copies && copy !== undefined && { copies: { ...state.copies, hand: insert(state.copies.hand, copy) } }),
    };
  }
  return state.copies && copy !== undefined ? addToHand(tracked, id, copy)
    : { ...tracked, hand: [...state.hand, id], handImbues: [...state.handImbues, [...owned]] };
}

/** Apply signature powers before the card results are recorded. */
function bossAfterCard(before: CombatState, after: CombatState, card: CardDef, picks: readonly number[], waitRelease: boolean): CombatState {
  const { state, procs } = bossCardProcs(before, after, card, picks, waitRelease);
  let current = state;
  for (const { item, uid } of procs) {
    const kind = item.trade?.[0];
    const cost = item.trade?.[1] ?? 0;
    const target = current.heroes.find(unit => unit.uid === uid && unit.hp > 0);
    if (bossBoonNeedsTarget(item.boon) && (!target || (item.boon === 'hex' && haloWardsCurses(target)))) continue;
    switch (kind) {
      case 'hpPercent': {
        const payment = bossHpPayment(current.player.maxHp, cost);
        if (current.player.hp <= payment) continue;
        current = { ...current, player: { ...loseHp(current.player, payment, true), hpPaid: (current.player.hpPaid ?? 0) + payment } };
        break;
      }
      case 'guard':
        if (current.player.guard < cost) continue;
        current = { ...current, player: { ...current.player, guard: current.player.guard - cost } };
        break;
      case 'targetHex': case 'targetShock': {
        const status = kind === 'targetHex' ? 'hex' : 'shock';
        if (!target || target.statuses[status] < cost) continue;
        current = updateHeroes(current, [target.uid], unit =>
          ({ ...unit, statuses: { ...unit.statuses, [status]: unit.statuses[status] - cost } }));
        break;
      }
      case 'selfPin': case 'selfPoison': case 'selfWeaken': case 'selfShock': {
        const status = kind === 'selfPin' ? 'pin' : kind === 'selfPoison' ? 'poison' : kind === 'selfWeaken' ? 'weaken' : 'shock';
        current = { ...current, player: addStatus(current.player, status, cost) };
        break;
      }
      case 'selfBurn':
        current = { ...current, player: applyBurn(current.player, cost) };
        break;
      case 'selfHex':
        current = { ...current, player: applyHex(current.player, cost) };
        break;
      case 'fatigue':
        current = { ...current, player: addStatus(current.player, 'fatigue', cost) };
        break;
      case 'noReserve':
        current = { ...current, equipmentCounters: { ...current.equipmentCounters, bossNoReserveTurn: current.turn } };
        break;
      case 'gold': case 'dropOdds': {
        const key = kind === 'gold' ? 'bossGoldPenalty' : 'bossDropPenalty';
        current = { ...current, equipmentCounters: { ...current.equipmentCounters, [key]: cost } };
        break;
      }
      case 'summonTrigger': {
        const summon = current.fieldObjects?.find(object => object.hitsRemaining > cost && !object.kind.endsWith('Trap') &&
          !(before.fieldObjects ?? []).some(old => old.uid === object.uid));
        if (!summon) continue;
        current = { ...current, fieldObjects: current.fieldObjects!.map(object =>
          object.uid === summon.uid ? { ...object, hitsRemaining: object.hitsRemaining - cost } : object) };
        break;
      }
    }
    if (current.player.hp <= 0) break;
    const n = item.amount;
    const foe = (status: 'shock' | 'frost' | 'pin' | 'hex' | 'burn' | 'poison' | 'bleed' | 'vex') => {
      if (uid === undefined) return;
      const owner = current.player;
      current = updateHeroes(current, [uid], unit => {
        if (!unit.hp || ((status === 'hex' || status === 'vex') && haloWardsCurses(unit))) return unit;
        const stacks = status === 'pin' ? n : afflictionAmount(n, owner, status, unit);
        return status === 'hex' ? applyHex(unit, stacks, owner) : status === 'vex' ? applyVex(unit, stacks, owner)
          : status === 'burn' ? applyBurn(unit, stacks, owner) : addStatus(unit, status, stacks);
      });
    };
    const guard = () => { current = { ...current, player: addGuard(current.player, n) }; };
    const hp = (amount: number) => { current = { ...current, player: heal(current.player, amount) }; };
    const energy = (amount: number) => { current = gainEnergy(current, amount, combatantBonuses(current.player).maxEnergy); };
    const cleanse = () => {
      const [player, rng] = cleanseOne(current.player, current.rng);
      current = { ...current, player: markCleanse(player), rng };
    };
    switch (item.boon) {
      case 'shock': case 'frost': case 'pin': case 'hex': case 'burn': case 'bleed': foe(item.boon); break;
      case 'poisonHeal': { const beforePoison = current; foe('poison'); current = applyUnnamedRingPoison(beforePoison, current, uid); hp(4); break; }
      case 'guard': guard(); break;
      case 'guardEnergy': guard(); energy(1); break;
      case 'guardHeal': guard(); hp(5); break;
      case 'ward': guard(); cleanse(); break;
      case 'heal': hp(n); break;
      case 'energy': energy(n); break;
      case 'draw': current = drawCards(current, n); break;
      case 'cleanse': cleanse(); break;
      case 'protection': current = { ...current, player: { ...current.player, protectionCast: true,
        statuses: { ...current.player.statuses, protection: Math.max(n, current.player.statuses.protection) } } }; break;
      case 'armor': case 'brace': case 'wrath':
        current = { ...current, player: addStatus(current.player, item.boon, n) }; break;
      case 'sharpBuff': current = grantBuff(current, { kind: 'buff', buff: 'hone', amount: n, duration: 'turn' }); break;
    }
    current = { ...current, equipmentCounters: { ...current.equipmentCounters, [item.id]: item.trade?.[0] === 'once' ? -1 : current.turn } };
  }
  return current;
}

/** Resolve the paid card and return that copy to its next pile. */
function resolvePaidCard(
  state: CombatState,
  paid: CombatState,
  cardId: CardId,
  plan: PlayPlan,
  imbues: readonly Imbue[],
  copy: number | undefined,
  ownedImbues: readonly Imbue[] = imbues,
  reportImpacts?: (states: readonly CombatState[]) => void,
  repeatSlot?: number,
  bossWaitRelease = false,
  onCurseRoll?: CurseRollObserver,
): CombatState {
  const cardDef = issuedCard(paid, cardId);
  const { states, lastChargeSlain } = cardBeats(paid, cardId, plan, undefined, undefined, onCurseRoll);
  const settled = states.at(-1) ?? paid;
  const lastBeat = bossWaitRelease || paid.equipmentResolvingManual ? bossAfterCard(state, settled, cardDef, plan.picks, bossWaitRelease) : settled;
  reportImpacts?.(lastBeat === settled ? states : [...states, lastBeat]);
  const spentMomentum = spendMomentum(lastBeat, cardDef);
  const charged = lastChargeSlain !== undefined ? grantMomentum(spentMomentum) : spentMomentum;
  // Momentum (or a Melee Charge) printed under the attack lands now, after this card's hits spent the old stack.
  const resolved = resolveTrailingLines(charged, cardDef.effects, cardDef.type);
  const kept = lapseActionBuffs(resolved, state.timedBuffs.length);
  const deferRecycle = state.player.deferLastingRecycle;
  const consumedAtCast = !!cardDef.lastingTurns &&
    (!deferRecycle || hasLimitedUses(cardId)) &&
    hasRunUses(cardId, state.player.legacyStoryPolish, state.player.runWideUses);
  const repeated = cardDef.lastingTurns ? undefined : repeatPlayedCard(kept, cardId, copy, ownedImbues, imbues, repeatSlot);
  const piled = cardDef.lastingTurns && !consumedAtCast ? kept
    : repeated ?? pileThePlayed(stowPlayedImbues(kept, cardId, imbues), cardId, imbues, copy);
  // Spend a genuine run-wide Consume now (even if combat ends while active),
  // but hold a surviving Lasting copy out of the discard/reshuffle until expiry.
  const recycleAtExpiry = deferRecycle && consumedAtCast && piled.discardPile.length > kept.discardPile.length;
  const cleared = removeFallen(recycleAtExpiry ? {
    ...piled,
    discardPile: kept.discardPile,
    ...(piled.copies && kept.copies && { copies: { ...piled.copies, discard: kept.copies.discard } }),
  } : piled);
  const outcome: PlayOutcome = {
    hasKilled: cleared.slain > state.slain,
    hasHit: plan.picks.includes(SELF_TARGET_UID)
      ? cleared.player.hp > 0 && villainWasHit(state.player, cleared.player)
      : hasLandedHit(state, cleared),
  };
  // BATTLE RUSH (skill): a kill made with Momentum gives energy back.
  const isMomentumKill = outcome.hasKilled && hasMomentumFor(state.player, cardDef.type);
  const raged = isMomentumKill
    ? gainEnergy(cleared, rageEnergyOf(cleared.player.skillPicks), cleared.player.legacyEnergyAccuracy ? Infinity : combatantBonuses(cleared.player).maxEnergy)
    : cleared;
  // Do not repeat a Charge for the same kill at the end of Cyclone Cleave.
  const moveOutcome = lastChargeSlain !== undefined ? { ...outcome, hasKilled: cleared.slain > lastChargeSlain } : outcome;
  const moved = moveOnTrigger(raged, cardId, imbues, moveOutcome);
  const previous = cardDef.lastingTurns ? moved.lastingPlays?.find(active => active.cardId === cardId) : undefined;
  const cycled = previous ? finishLastingPlay(moved, previous) : moved;
  const extraLasting = cardDef.lastingTurns && equipmentValue(state.player.equipment, 'lasting') && cycled.equipmentCounters?.lastingFight !== 1 ? 1 : 0;
  const choirPulse = cardDef.lastingTurns && plan.equipmentChoir ? equipmentValue(state.player.equipment, 'choir') : 0;
  const lastingPlays = cardDef.lastingTurns ? [
    ...(cycled.lastingPlays ?? []).filter(active => active.cardId !== cardId),
    { cardId, expiresOnTurn: state.turn + cardDef.lastingTurns + extraLasting + choirPulse, plan: { ...plan, hasCharge: false, imbued: [], ...(plan.curioMovement && { curioMovement: { ...plan.curioMovement, percent: 0 } }) }, imbues,
      ...(copy !== undefined && { copy }), ...(consumedAtCast && { consumedAtCast: true as const }),
      ...(recycleAtExpiry && { recycleAtExpiry: true as const }) },
  ] : cycled.lastingPlays;
  return recordEffects(state, {
    ...cycled,
    player: syncLastingAfflictionPower(moved.player, lastingPlays),
    ...(lastingPlays && { lastingPlays }),
    ...(extraLasting && { equipmentCounters: { ...cycled.equipmentCounters, lastingFight: 1 } }),
  });
}

/** The hand displays Uses for the selected copy only, not every duplicate ID. */
export function equipmentHandOwner(state: CombatState, handIndex: number, owner: Combatant = state.player): Combatant {
  if (state.copies?.hand[handIndex] === owner.equipmentUsesCopy) return owner;
  const { equipmentUsesCard, ...withoutCopyBonus } = owner;
  return withoutCopyBonus;
}

/** Remaining uses spent on the selected physical copy. */
export function equipmentHandUsesSpent(state: CombatState, handIndex: number): number {
  const id = state.hand[handIndex];
  return state.player.equipmentUsesCopy !== undefined && state.copies?.hand[handIndex] === state.player.equipmentUsesCopy ? state.equipmentUsesSpent ?? 0 : id ? state.usesSpent[id] ?? 0 : 0;
}

/** Remaining Energy needed to release a sealed spell immediately. */
export function waitSkipCost(state: CombatState, spell: PendingWaitPlay): number {
  return state.trainingInfiniteEnergy ? 0 : Math.max(0, spell.resolvesOnTurn - state.turn) * WAIT_SKIP_ENERGY_PER_TURN;
}

/** The same legal preview used for a manually aimed, already-paid spell. */
export function waitTargetsFor(state: CombatState, spell: PendingWaitPlay): HeroUnit[] {
  const position = positionAfterCharges(state, spell.cardId, spell.plan.hasCharge);
  const targets = aimedTargetsInPosition(position, spell.cardId);
  if (namesExecutionTarget(getCard(spell.cardId))) return targets.filter(unit => unit.uid === spell.plan.picks[0]);
  return !spell.plan.imbueAim && canAimAtRioSeal(position, spell.cardId) ? [...targets, ...rioSealTargets(position.heroes)] : targets;
}

/** Select the landing point(s) for presentation, including an engine fallback aim. */
export function waitLandingTargets(state: CombatState, spell: PendingWaitPlay, override?: number): number[] {
  if (placeEffectOf(getCard(spell.cardId))) return [];
  if (namesExecutionTarget(getCard(spell.cardId))) return waitTargetsFor(state, spell).map(unit => unit.uid);
  const positioned = positionAfterCharges(state, spell.cardId, spell.plan.hasCharge);
  if (targetRuleOf(spell.cardId) === 'none') {
    return cardAreaTargets(positioned.heroes, spell.cardId).map(unit => unit.uid);
  }
  const activeSeals = new Set(rioSealTargets(positioned.heroes).map(unit => unit.uid));
  return [...new Set((override === undefined ? spell.plan.picks : [override]).flatMap(uid =>
    isRioSealUid(uid) ? activeSeals.has(uid) ? [uid] : [] : [uid === SELF_TARGET_UID ? uid : aimCard(positioned, spell.cardId, uid)]))];
}

type WaitReleaseBeat = { state: CombatState; resolved: CombatState; spell: PendingWaitPlay; impacts?: readonly CombatState[] };
type LastingPulseBeat = { cardId: CardId; before: CombatState; impacts: readonly CombatState[] };
type ReportLastingPulse = (beat: LastingPulseBeat) => void;

/** Repeated strikes on a sealed or Lasting spell need real impact frames. */
export const hasStaggeredSpellHits = (id: CardId, previousRules?: boolean): boolean => {
  const card = cardForCombat(id, previousRules);
  if (!card.waitTurns && !card.lastingTurns) return false;
  return card.effects.some(effect =>
    (effect.kind === 'damage' && effect.hits > 1) ||
    ((effect.kind === 'shock' || effect.kind === 'hex') && effect.target === 'random' && (effect.hits ?? 1) > 1));
};
type ReportWaitRelease = (beat: WaitReleaseBeat) => void;

/** Preserve the chosen tile if open; otherwise summon on the closest free Frontline tile. */
function waitPlacementPicks(state: CombatState, spell: PendingWaitPlay): readonly number[] | null {
  const effect = placeEffectOf(getCard(spell.cardId));
  if (!effect) return spell.plan.picks;
  const seats = openPlacementSlots(state, effect);
  if (effect.object === 'iceWall') return seats.length ? seats.slice(0, effect.count) : null;
  if (seats.length < effect.count) return null;
  if (canPlaceFieldObjects(state, effect, spell.plan.picks)) return spell.plan.picks;
  const col = fieldSlotOf(spell.plan.picks[0] ?? -1)?.col ?? 1;
  return seats.sort((a, b) => Math.abs((fieldSlotOf(a)?.col ?? 0) - col) - Math.abs((fieldSlotOf(b)?.col ?? 0) - col) || a - b).slice(0, effect.count);
}

/** Used by the UI and engine before a sealed card can release. */
export function canReleaseWaitPlay(state: CombatState, spell: PendingWaitPlay): boolean {
  return waitPlacementPicks(state, spell) !== null && (!namesExecutionTarget(getCard(spell.cardId)) || waitTargetsFor(state, spell).length > 0);
}

/**
 * CHANNEL: x1.25 damage, compounding, for each turn a sealed card actually spent channeling
 * (a Magic spell, or any damage card given Channel by a wax).
 * Turns skipped with Haste add nothing, so Haste trades the bonus for speed.
 */
/** The stack-based effects that grow with Channel. */
const CHANNEL_GROWN_KINDS: ReadonlySet<CardEffect['kind']> = new Set(['burn', 'frost', 'shock', 'guard']);

/** Elemental stacks grown by a Channel bonus, rounded to the nearest stack. */
const channelStacks = (amount: number, percent: number): number => Math.round(amount * (1 + percent / 100));

/**
 * A channeled spell as it fires: healing, elemental stacks and Guard grow by
 * the same percent as its damage. Percentage heals keep their precision until
 * they are converted to HP. Damage itself is
 * boosted separately through the attack percent.
 */
export const channelBoostedCard = (card: CardDef, percent = 0): CardDef => {
  if (!percent) return card;
  const onHit = cardElementOnHit(card);
  return {
    ...card,
    effects: card.effects.map(effect => effect.kind === 'burn' && effect.recastBurn
      // GATHERED BURN: its X is read at release, so carry the growth and apply it there.
      ? { ...effect, channelPercent: percent }
      : effect.kind === 'heal'
      ? { ...effect, amount: effect.percentMaxHp ? effect.amount * (100 + percent) / 100 : channelStacks(effect.amount, percent) }
      : CHANNEL_GROWN_KINDS.has(effect.kind) && 'amount' in effect
      ? { ...effect, amount: channelStacks(effect.amount, percent) } : effect),
    ...(onHit && { elementOnHitAmount: channelStacks(onHit.amount, percent) }),
  };
};

/** The Burn a gathering card (Flamelance) would place now with this Channel growth, after the villain's Burn bonus. */
export const liveGatheredBurn = (cardId: CardId, state: CombatState, channelPercent = 0): number | undefined =>
  cardId === 'wraithFlamelance'
    ? elementalStacks(channelStacks(flamelanceBurnTotal(state.heroes), channelPercent), 'burn', state.player) : undefined;

/** The live X a card prints in a fight: Flamelance's board Burn, Dark Surge's active Channels. */
export const liveCardX = (cardId: CardId, state: CombatState): number | undefined =>
  cardId === 'wraithFlamelance' ? flamelanceBurnTotal(state.heroes)
    : cardId === 'darkSurge' || cardId === 'hexagonalMatrix' || cardId === 'protectionBarrier' ? activeChannelCount(state) : undefined;

/**
 * ACCELERATE: pull every active Channel N turns closer, but no sooner than next turn.
 * Growth counts sealed turns up to the current turn, so skipped turns add no Channel scaling.
 */
export const accelerateChannels = (state: CombatState, turns: number): CombatState => ({
  ...state,
  pendingWaitPlays: (state.pendingWaitPlays ?? []).map(spell => cardHasKeyword(spell.cardId, spell.imbues, 'channel')
    ? { ...spell, resolvesOnTurn: Math.max(state.turn + 1, Math.min(spell.resolvesOnTurn, spell.resolvesOnTurn - turns)) }
    : spell),
});

/** ACTIVE CHANNELS: your sealed Channel spells still charging (plain Waits don't count). */
export const activeChannelCount = (state: CombatState): number =>
  (state.pendingWaitPlays ?? []).filter(spell => cardHasKeyword(spell.cardId, spell.imbues, 'channel')).length;

export function channelPercentOf(spell: PendingWaitPlay, turn: number): number {
  if (!isChannelSpell(spell)) return 0;
  return channelPercentForTurns(sealedTurnsOf(spell, turn), spell.channelGrowth);
}

/** Turns a sealed Wait or Channel spell has counted down so far, capped at its full delay. */
export function sealedTurnsOf(spell: PendingWaitPlay, turn: number): number {
  const castTurn = spell.castTurn ?? Number(spell.id.split(':')[0]);
  const sealed = Math.min(turn, spell.resolvesOnTurn) - castTurn;
  return Number.isFinite(sealed) ? Math.max(0, sealed) : 0;
}

/** Take a queued spell out of the seal and resolve it without charging its original cost again. */
function releaseWaitPlay(state: CombatState, spell: PendingWaitPlay, extraCost: number, targetUid?: number, reportImpacts?: (states: readonly CombatState[]) => void, natural = false): CombatState {
  const picks = waitPlacementPicks(state, spell);
  if (!picks) return state;
  const pendingWaitPlays = state.pendingWaitPlays?.filter(play => play.id !== spell.id) ?? [];
  const glacier = natural && equipmentValue(state.player.equipment, 'glacierGlass') > 0 && getCard(spell.cardId).effects.some(effect => effect.kind === 'frost');
  const paid = { ...state, equipmentNaturalFrost: glacier, equipmentResolvingManual: false, energy: state.energy - extraCost, ...(extraCost > 0 && { energySpent: (state.energySpent ?? 0) + extraCost }), pendingWaitPlays, player: revealCloak(state.player) };
  // A manual aimed drop can redirect the first pick without changing the cast's other picks.
  const channelPercent = channelPercentOf(spell, state.turn);
  const plan = { ...spell.plan, picks: targetUid === undefined ? picks : [targetUid, ...picks.slice(1)], ...(channelPercent && { channelPercent }) };
  const released = resolvePaidCard(state, paid, spell.cardId, plan, spell.imbues, spell.copy, spell.imbues, reportImpacts, undefined, true);
  const credited = creditCardDamage(released, record => 'waitId' in record && record.waitId === spell.id, damageDealtToHeroes(state, released));
  const fatigue = getCard(spell.cardId).releaseFatigue ?? 0;
  const resolved = fatigue > 0 ? { ...credited, player: applyDrawFatigue(credited.player, fatigue) } : credited;
  if (!glacier || !resolved.player.equipment) return { ...resolved, equipmentNaturalFrost: false };
  const equipment = resolved.player.equipment;
  const remaining = Math.max(0, (equipment.charges?.['vr-r062'] ?? 2) - 1);
  const charged = { ...equipment, charges: { ...equipment.charges, 'vr-r062': remaining } };
  return { ...resolved, equipmentNaturalFrost: false, player: { ...resolved.player, equipment: remaining ? charged : breakEquipment(charged, 'vr-r062') } };
}

/** Pay to skip a live countdown; replay derives the price from the current turn. */
export function skipWait(state: CombatState, waitId: string, targetUid?: number, reportImpacts?: (states: readonly CombatState[]) => void): CombatState {
  if (combatOutcome(state) !== 'ongoing') return state;
  const spell = state.pendingWaitPlays?.find(queued => queued.id === waitId);
  if (!spell || (spell.resolvesOnTurn <= state.turn && !placeEffectOf(getCard(spell.cardId)))) return state;
  if (namesExecutionTarget(getCard(spell.cardId)) && !waitTargetsFor(state, spell).length) return state;
  if (targetUid !== undefined && (targetRuleOf(spell.cardId) === 'none' ||
    !waitTargetsFor(state, spell).some(unit => unit.uid === targetUid))) return state;
  const cost = waitSkipCost(state, spell);
  if (cost > state.energy) return state;
  const released = releaseWaitPlay(state, spell, cost, targetUid, reportImpacts);
  return released === state ? state : thawAfterPlayerAction(state, released);
}

/** Resolve ready spells in the order played, after the new hand has been dealt. */
function resolveWaitPlays(state: CombatState, report?: ReportWaitRelease): CombatState {
  let current = state;
  for (const queued of state.pendingWaitPlays ?? []) {
    if (combatOutcome(current) !== 'ongoing') break;
    if (queued.resolvesOnTurn > current.turn) continue;
    let impacts: readonly CombatState[] | undefined;
    const capture = report && hasStaggeredSpellHits(queued.cardId, state.player.legacyEnergyAccuracy) ? (states: readonly CombatState[]) => { impacts = states; } : undefined;
    let resolved = releaseWaitPlay(current, queued, 0, undefined, capture, true);
    if (resolved !== current && equipmentReady(resolved, 'waitReward')) {
      resolved = drawCards(gainEnergy(spendEquipmentRule(resolved, 'waitReward'), 1, combatantBonuses(resolved.player).maxEnergy), 1);
    }
    if (resolved === current) continue;
    report?.({ state: current, resolved, spell: queued, ...(impacts && { impacts }) });
    current = resolved;
  }
  return current;
}

// --- FREE MOVES (RAMPAGE ON KILL, DISTANCE ON HIT) ---
/** What a play did to the heroes: slew one, or landed a hit at all. */
type PlayOutcome = { hasKilled: boolean; hasHit: boolean };

/**
 * The keywords that make the villain move for free, what sets each off
 * and the move: Rampage Charges on a kill, Distance Back Steps on a hit.
 */
const FREE_MOVES: readonly {
  keyword: CardKeyword;
  trigger: keyof PlayOutcome;
  move: MovementId;
}[] = [
  { keyword: 'rampage', trigger: 'hasKilled', move: 'charge' },
  { keyword: 'distance', trigger: 'hasHit', move: 'backStep' },
];

/**
 * True when a play landed a hit on some hero: one fell, lost HP or lost
 * Guard to it. A shot that missed (Out of Range) is no hit.
 */
const hasLandedHit = (before: CombatState, after: CombatState): boolean =>
  after.slain > before.slain ||
  before.heroes.some((unit) => {
    const now = after.heroes.find((hero) => hero.uid === unit.uid);
    return (
      now !== undefined &&
      (now.damageTaken > unit.damageTaken || now.guard < unit.guard)
    );
  });

/**
 * After a card resolves, each free-move keyword it has (printed or
 * imbued) whose trigger it met makes its move for free, when there's
 * room (see moveFree).
 */
const moveOnTrigger = (
  state: CombatState,
  cardId: CardId,
  imbues: readonly Imbue[],
  outcome: PlayOutcome
): CombatState =>
  FREE_MOVES.filter(
    ({ keyword, trigger }) =>
      outcome[trigger] && cardHasKeyword(cardId, imbues, keyword)
  ).reduce((current, free) => {
    const moved = moveFree(current, free.move);
    return free.keyword === 'rampage' && moved === current ? grantMomentum(current) : moved;
  }, state);

/**
 * Outcomes from playing the card with exactly these picks, without
 * padding out a partial Target N play. Reuse this preview for every
 * arrow in a piercing chain. Guard, buffs, range, and hits resolve as in play.
 */
export const previewCardPlay = (
  state: CombatState,
  handIndex: number,
  picks: readonly number[]
) => {
  const felled = new Set<number>();
  const bleedDamage = new Map<number, number>();
  const preview = { felled, bleedDamage };
  const cardId = state.hand[handIndex];
  if (cardId === undefined || playWaits(state, handIndex) || !canPlayCard(state, handIndex)) return preview;
  const plan = {
    picks,
    imbueAim: imbueAimOf(state, handIndex),
    imbued: imbuedEffects(imbuesAt(state, handIndex)),
    directDamagePercent: imbueDamageTrade(imbuesAt(state, handIndex))?.damagePercent,
    slot: -1,
    pierceCount: piercingCountOf(cardId, cardImbuesAt(state, handIndex)),
    penetrates: isPlayWith(state, handIndex, 'penetrate'),
    hasAccuracyBonus: hasCardAccuracy(state, handIndex),
    isRampage: isPlayWith(state, handIndex, 'rampage'),
    hasCharge: isPlayWith(state, handIndex, 'charge'),
    extraHit: isPlayWith(state, handIndex, 'extraHit'),
  };
  const { states: beats } = cardBeats(payForCard(state, handIndex), cardId, plan);
  const last = beats.at(-1);
  if (!last) return preview;
  for (const unit of last.heroes) if (isDefeated(unit)) felled.add(unit.uid);
  for (const unit of last.fallen.slice(state.fallen.length)) felled.add(unit.uid);
  for (const unit of state.fieldObjects ?? []) {
    if (!last.fieldObjects?.some(next => next.uid === unit.uid)) felled.add(unit.uid);
  }
  const beforeByUid = new Map(state.heroes.map(unit => [unit.uid, unit]));
  for (const unit of [...last.heroes, ...last.fallen.slice(state.fallen.length)]) {
    const before = beforeByUid.get(unit.uid);
    if (!before) continue;
    // This is the same separate post-mitigation amount the hit pop displays.
    const damage = (unit.bleedTaken ?? 0) - (before.bleedTaken ?? 0);
    if (damage > 0) bleedDamage.set(unit.uid, damage);
  }
  return preview;
};

export const felledByPlay = (
  state: CombatState,
  handIndex: number,
  picks: readonly number[]
): ReadonlySet<number> => previewCardPlay(state, handIndex, picks).felled;

export const wouldFell = (
  state: CombatState,
  handIndex: number,
  picks: readonly number[],
  uid: number
): boolean => felledByPlay(state, handIndex, picks).has(uid);

/** The sum of this unit's announced attack hits, using the same numbers as its intent chips. */
const announcedAttackDamage = (unit: HeroUnit, field: readonly HeroUnit[], legacyRangeRules = false): number =>
  plannedHeroMoves(unit, field).reduce((total, { move }) =>
    total + move.effects.reduce((damage, effect) =>
      effect.kind === 'attack' ? damage + heroAttackOf(unit, effect, 0, legacyRangeRules).perHit * effect.hits : damage, 0), 0);

/**
 * Every hero a card would be played at when the player lets the game
 * choose (tapping a held card again), one per pick. Heroes the card
 * would kill come first, toughest first; then the rest, weakest first.
 * Attack-reducing cards instead prioritize the largest announced attack total,
 * using the same lethal/HP rules for ties. Picks the
 * player already made (`chosen`) stay first; the rest are filled with
 * heroes not yet picked, wrapping round if there are too few. Empty
 * when nothing can be hit.
 */
export const autoTargets = (
  state: CombatState,
  handIndex: number,
  chosen: readonly number[] = []
): number[] => {
  const cardId = state.hand[handIndex];
  if (cardId === undefined) return [];
  const card = issuedCard(state, cardId);
  const positionedForAim = positionForCard(state, cardId, handIndex);
  if (hasShuffle(card)) {
    const choices = shuffleTargets(positionedForAim);
    const first = chosen[0] ?? choices[0]?.uid;
    if (first === undefined || !choices.some(unit => unit.uid === first)) return [];
    if (cardPicksRequired(positionedForAim, cardId) === 1) return [first];
    const partners = shuffleTargets(positionedForAim, first);
    const second = chosen[1] ?? partners[0]?.uid;
    return partners.some(unit => unit.uid === second) ? [first, second!] : [];
  }
  const legal = card.effects.some(effect => effect.kind === 'repair') ? alliedTargetsInPosition(positionedForAim, cardId) : targetsInPosition(positionedForAim, cardId);
  if (legal.length === 0) return [...chosen];
  const weaknesses = [...card.effects, ...imbuedEffects(imbuesAt(state, handIndex))]
    .some(effect => effect.kind === 'enfeeble' || effect.kind === 'weaken' || effect.kind === 'frost');
  const frostOnHit = cardElementOnHit(card)?.status === 'frost';
  const prioritizesThreat = weaknesses || frostOnHit;
  const prefersNearest = piercingCountOf(cardId, cardImbuesAt(state, handIndex)) > 0;
  const positioned = prioritizesThreat ? positionForCard(state, cardId, handIndex) : state;
  const ranked = legal.map(unit => ({
    unit,
    lethal: wouldFell(state, handIndex, [unit.uid], unit.uid),
    threat: prioritizesThreat ? announcedAttackDamage(unit, positioned.heroes, state.player.legacyRangeRules) : 0,
  })).sort((a, b) =>
    (prefersNearest ? rowDepth(combatRowOf(a.unit)) - rowDepth(combatRowOf(b.unit)) : 0) ||
    b.threat - a.threat || Number(b.lethal) - Number(a.lethal) ||
    (a.lethal ? b.unit.hp - a.unit.hp : a.unit.hp - b.unit.hp)
  ).map(({ unit }) => unit);
  const fresh = ranked.filter((unit) => !chosen.includes(unit.uid));
  const pool = fresh.length > 0 ? fresh : ranked;
  const missing = Math.max(0, cardPicksRequired(state, cardId) - chosen.length);
  const fill = Array.from(
    { length: missing },
    (_, pick) => pool[pick % pool.length]?.uid ?? -1
  );
  return [...chosen, ...fill];
};

/**
 * Plays a card beat by beat, so the view can show each hit (of each
 * pick) land on its own: one state per beat, then exactly playCard()'s
 * result, which is what the server replays. The beats are for display
 * only (a felled hero still stands at 0 HP, so its overkill can show).
 * Empty when the play is illegal.
 */
export const playCardSteps = (
  state: CombatState,
  handIndex: number,
  targetUid: number,
  targetUids?: readonly number[],
  imbueIndex?: number,
  onKnockbackImpact?: KnockbackImpactObserver,
  onDisplacementStep?: (beatIndex: number) => void
): CombatState[] => {
  const cardId = state.hand[handIndex];
  const plan = planPlay(state, handIndex, targetUid, targetUids, imbueIndex);
  if (cardId === undefined || !plan) return [];
  if (playWaits(state, handIndex)) return [playCard(state, handIndex, targetUid, targetUids, imbueIndex)];
  const { states: beats } = cardBeats(payForCard(state, handIndex), cardId, plan, onKnockbackImpact, onDisplacementStep);
  const final = playCard(state, handIndex, targetUid, targetUids, imbueIndex);
  // playCard() resolves the card again, minting a fresh freeMove for the same Charge.
  // The view bursts once per new freeMove object, so hand back the beats' one.
  const beatMove = beats.at(-1)?.freeMove;
  const sameMove = beatMove && final.freeMove && beatMove.move === final.freeMove.move;
  return [...beats, sameMove ? { ...final, freeMove: beatMove } : final];
};

// --- HERO TURN ---

/** Returns the uids a hero's self/allies effect applies to. */
const heroTargets = (
  state: CombatState,
  actorUid: number,
  who: 'self' | 'allies'
) => (who === 'self' ? [actorUid] : state.heroes.map((unit) => unit.uid));

/**
 * Brings summoned heroes onto the field beside the summoner, as strong
 * as it is (same might), bound to it. Each gets a fresh uid.
 */
const summonHeroes = (
  state: CombatState,
  summoner: HeroUnit,
  effect: Extract<HeroEffect, { kind: 'summon' }>
): CombatState => {
  const seats = summonSpots(fieldWithObjects(state), summoner, effect);
  if (seats.length === 0) return state;
  const marked = effect.onceAt ? updateHeroes(state, [summoner.uid], unit => ({
    ...unit, summonedOnceIds: [...(unit.summonedOnceIds ?? []), effect.heroId],
  })) : state;
  // The Queen's summoned saplings are weaker than full road units.
  const groveSapling = summoner.tunedRegion === VEILED_WILDS_REGION && summoner.heroId === 'elfQueen' && effect.heroId === 'entSapling';
  const summonMight = groveSapling ? .55 : summonedMightOf(summoner.heroId, effect.heroId, summoner.might, state.campaignRules);
  const summoned = seats.map(({ row, col }, index): HeroUnit => ({
    ...(state.player.legacyFrostPenalty && { legacyFrostPenalty: true as const }),
    ...(state.player.legacyArmorBreak && { legacyArmorBreak: true as const }),
    ...(state.player.legacyHalfArmorRecovery && { legacyHalfArmorRecovery: true as const }),
    ...(summoner.legacyWideUnits && { legacyWideUnits: true as const }),
    ...createHeroUnit(effect.heroId, state.nextUid + index, summonMight, false, summoner.legacyInquisitor, summoner.legacyFormation, summoner.legacyUnitStats, groveSapling ? VEILED_WILDS_REGION : undefined, false, summoner.legacyTierGrowth, summoner.legacyOfficerGrowth, summoner.legacySteadyGrowth),
    ...(state.unifiedAloftHeight !== undefined && { unifiedAloft: true as const, aloftHeight: state.unifiedAloftHeight }),
    ...(groveSapling && { regionalMoveRegion: VEILED_WILDS_REGION }),
    ...(effect.heroId === TYRELL_ID && summoner.tyrellSwordsman && { tyrellSwordsman: true as const }),
    ...(effect.artusPriest && { nickname: ARTUS_PRIEST_NAME, artusPriest: true as const, hp: Math.max(1, Math.round(summoner.maxHp * .47)), maxHp: Math.max(1, Math.round(summoner.maxHp * .47)), rangedHomeRow: 'horizon' as const }),
    row,
    col,
    summonerUid: summoner.uid,
    ...(summoner.boltReloads && { boltReloads: true as const }),
    ...(summoner.siegeCloseKnockback && { siegeCloseKnockback: true as const }),
    ...(summoner.legacySiegePull && { legacySiegePull: true as const }),
    joinedMidFight: true,
    ...(effect.onceAt ? { onceSummoned: true as const } : {}),
  }));
  return {
    ...state,
    heroes: [...marked.heroes, ...summoned],
    nextUid: state.nextUid + summoned.length,
  };
};

/**
 * Brings every fallen ally back at full HP, each into the spot it fell
 * in when that spot is free (the rest stay fallen). Each comes back
 * with a fresh uid, still bound to its summoner if that one stands.
 * Imperative: each return changes the room left for the next.
 */
const reviveFallen = (state: CombatState): CombatState => {
  let heroes = state.heroes;
  let nextUid = state.nextUid;
  const stillFallen: HeroUnit[] = [];
  const anchors = fieldUnitAnchors(state);
  for (const ghost of state.fallen) {
    if (ghost.onceSummoned || ghost.phase === 2) { stillFallen.push(ghost); continue; }
    const isFull = cellCountOf(ghost) > freeHeroCells(heroes);
    if (isFull || !cellsOf(ghost).every((cell) => isCellOpen(heroes, cell) && isCellOpen(anchors, cell))) {
      stillFallen.push(ghost);
      continue;
    }
    const { summonerUid } = ghost;
    const isBound =
      summonerUid !== undefined &&
      heroes.some((unit) => unit.uid === summonerUid);
    const revived: HeroUnit = {
      ...(ghost.legacyFrostPenalty && { legacyFrostPenalty: true as const }),
      ...(state.player.legacyArmorBreak && { legacyArmorBreak: true as const }),
    ...(state.player.legacyHalfArmorRecovery && { legacyHalfArmorRecovery: true as const }),
      ...(ghost.legacyWideUnits && { legacyWideUnits: true as const }),
      ...createHeroUnit(ghost.heroId, nextUid, ghost.might, true, ghost.legacyInquisitor, ghost.legacyFormation, ghost.legacyUnitStats, ghost.tunedRegion, ghost.legacyOfficerScale, ghost.legacyTierGrowth, ghost.legacyOfficerGrowth, ghost.legacySteadyGrowth),
      ...(state.unifiedAloftHeight !== undefined && { unifiedAloft: true as const, aloftHeight: state.unifiedAloftHeight }),
      row: ghost.row,
      col: ghost.col,
      ...(ghost.regionalMoveRegion !== undefined && { regionalMoveRegion: ghost.regionalMoveRegion }),
      ...(ghost.rangedHomeRow && { rangedHomeRow: ghost.rangedHomeRow }),
      ...(ghost.trainingSniper && { trainingSniper: true as const }),
      ...(ghost.boltReloads && { boltReloads: true as const }),
      ...(ghost.siegeCloseKnockback && { siegeCloseKnockback: true as const }),
      ...(ghost.legacySiegePull && { legacySiegePull: true as const }),
      joinedMidFight: true,
      ...(isBound ? { summonerUid } : {}),
    };
    heroes = [...heroes, revived];
    nextUid += 1;
  }
  return { ...state, heroes, nextUid, fallen: stillFallen };
};

/** Amount reduced by Disrupt after the effect's normal scaling. */
export function heroOutput(unit: HeroUnit, original: number) {
  return { original, amount: Math.max(0, original - (unit.disruptedOutput ?? 0)) };
}

/** Scale native support and affliction effects shared by intents and the enemy turn. */
export function heroSupportOutput(unit: HeroUnit, effect: HeroEffect) {
  switch (effect.kind) {
    case 'hex': case 'poison': case 'burn': case 'frost': case 'bleed': case 'shock':
      return heroOutput(unit, scaleByMight(effect.amount, unit.might));
    case 'stoneSleep':
      return heroOutput(unit, Math.round(unit.hp * effect.currentHpFraction));
    case 'absorbPain':
      return heroOutput(unit, 2 * inertiaTurnLoss(unit));
    case 'basaltLayer':
      return heroOutput(unit, Math.floor(Math.max(0, unit.maxHp - unit.hp) / 2) + inertiaTurnLoss(unit));
    case 'guard':
      return heroOutput(unit, effect.maxHpFraction === undefined
        ? scaleByMight(effect.amount, unit.might) : Math.round(unit.maxHp * effect.maxHpFraction));
    case 'heal':
      return heroOutput(unit, scaleByMight(effect.amount, unit.might));
    case 'weaken': case 'malaise': case 'pin': case 'scramble': case 'fatigue': case 'wrath': case 'hone': case 'might': case 'cloak': case 'brace': case 'armor': case 'parry':
      return heroOutput(unit, effect.amount);
    case 'protect':
      return heroOutput(unit, 1);
    default:
      return undefined;
  }
}

/** On-hit afflictions use the same scaling and reduction as the damage resolver. */
export function heroProcOutput(unit: HeroUnit, { status, amount, fixed }: HeroHitProc) {
  return heroOutput(unit, fixed || status === 'weaken' ? amount : scaleByMight(amount, unit.might));
}

/** Per-attack state shared across all hits in a hero's move. */
type HeroAttackBlock = { invincible: boolean; bleedHits: number; reflectedTotal?: number; interceptedUid?: number };

/** Resolves one effect of a hero's move. */
const applyHeroEffect = (
  state: CombatState,
  actor: HeroUnit,
  effect: HeroEffect,
  attackBlock: HeroAttackBlock,
  forecast: boolean,
  recordPulse?: (state: CombatState) => void,
  recordRio?: (state: CombatState, cue?: RioAirCue) => void,
  twinSkies = false,
): CombatState => {
  const support = heroSupportOutput(actor, effect);
  if (support && support.amount <= 0 && support.original > support.amount) return state;
  const power = support?.amount ?? 0;
  switch (effect.kind) {
    case 'attack':
      if (effect.artusExecution && (actor.row !== 'front' || rosterVillainLine(state) !== 0)) return state;
      return heroShoots(state, actor, effect, attackBlock, forecast, undefined, recordPulse, recordRio, twinSkies);
    case 'rioTwinLightning':
      if (effect.small) return updateHeroes(state, [actor.uid], unit => ({ ...unit,
        rioSkiesCast: { turns: RIO_LIGHTNING_LINGER_TURNS, castTurn: state.turn } }));
      return updateHeroes(state, [actor.uid], unit => ({ ...unit, rioTwinLightningUsed: true,
        rioTwinLightning: { turns: unit.rioLingeringLightning ? RIO_LIGHTNING_LINGER_TURNS : RIO_LIGHTNING_TURNS, castTurn: state.turn } }));
    case 'stoneSleep':
      return updateHeroes(state, [actor.uid], unit => ({
        ...addFixedGuard(unit, power),
        ...(effect.pulses > 1 && { stoneSleep: { currentHpFraction: effect.currentHpFraction, remaining: effect.pulses - 1 } }),
      }));
    case 'basaltLayer':
      return power <= 0 ? state : updateHeroes(state, [actor.uid], unit => {
        const granted = addFixedGuard(unit, power);
        return { ...granted, basaltLayerGuard: (unit.basaltLayerGuard ?? 0) + granted.guard - unit.guard };
      });
    case 'absorbPain':
      return power <= 0 ? state : updateHeroes(state, [actor.uid], unit => addFixedGuard(unit, power));
    case 'armor':
      return power > 0 ? updateHeroes(state, [actor.uid], unit => refreshArmor(
        addStatus(unit, 'armor', effect.cap ? Math.max(0, power - unit.statuses.armor) : power))) : state;
    case 'stagSpendArmor':
      return updateHeroes(state, [actor.uid], unit => ({ ...refreshArmor(unit), stagIronAvalancheUsed: true,
        statuses: { ...unit.statuses, armor: Math.floor(armorOf(unit) / 2) },
      }));
    case 'brace':
      return power > 0 ? updateHeroes(state, [actor.uid], unit => addStatus(unit, 'brace', power)) : state;
    case 'inertiaGather':
      return updateHeroes(state, [actor.uid], unit => ({ ...addFixedGuard(unit, inertiaGuardGain(unit)), inertiaReady: true }));
    case 'inertiaShatter': {
      const broken = updateHeroes(state, [actor.uid], unit => {
        const { inertiaReady, ...rest } = unit;
        return { ...rest, guard: 0, basaltLayerGuard: undefined, adaptiveStoneskinGuard: undefined };
      });
      const damage = inertiaShatterDamage(actor);
      if (damage <= 0) return broken;
      const hit = takeHit(broken.player, damage, 'magic');
      const blocked = hit.statuses.invincible < broken.player.statuses.invincible;
      if (blocked) return { ...broken, player: hit };
      const scorched = { ...broken, player: applyBurn(hit, inertiaShatterBurn(actor.guard, effect.burnPercent), actor) };
      return isDefeated(scorched.player) ? scorched : forcePlayerMovement(scorched, false, effect.knockback, true, true);
    }
    case 'burn':
      return afflictVillain(state, 'burn', power, accuracyBonusOf(actor, 'magic'), forecast);
    case 'hex':
    case 'poison':
    case 'frost':
    case 'bleed':
    case 'shock':
      return afflictVillain(state, effect.kind, power, accuracyBonusOf(actor, 'magic'), forecast, false, actor);
    case 'weaken':
      return afflictVillain(state, 'weaken', power, accuracyBonusOf(actor, 'magic'), forecast);
    case 'malaise':
      return afflictVillain(state, 'malaise', power, accuracyBonusOf(actor, 'magic'), forecast);
    case 'pin': {
      const pinned = afflictVillain(state, 'pin', power, accuracyBonusOf(actor, 'magic'), forecast);
      if (actor.artusPriest && pinned.player.statuses.pin > state.player.statuses.pin)
        return updateHeroes(pinned, [actor.uid], unit => ({ ...unit, artusPinTurn: state.turn }));
      return effect.basaltCage && power > 0 && pinned.player.statuses.pin > 0 &&
        pinned.player.dodgedHits === state.player.dodgedHits
        ? { ...pinned, player: { ...pinned.player, basaltCageTurns: pinned.player.statuses.pin } }
        : pinned;
    }
    case 'scramble':
      return afflictVillain(state, effect.kind, power, accuracyBonusOf(actor, 'magic'), forecast);
    case 'fatigue': {
      if (!effect.all) return afflictVillain(state, 'fatigue', power, accuracyBonusOf(actor, 'magic'), forecast);
      // FATIGUE ALL: the newest one sets which card type it raises.
      const laid = afflictVillain(state, 'fatigueAll', power, accuracyBonusOf(actor, 'magic'), forecast);
      return laid.player.statuses.fatigueAll === state.player.statuses.fatigueAll
        ? laid
        : { ...laid, player: { ...laid.player, fatigueAllType: effect.cardType } };
    }
    case 'guard':
      return updateHeroes(
        state,
        effect.sameLine ? state.heroes.filter(unit => unit.hp > 0 && unit.row === actor.row && !unit.isFieldObject).map(unit => unit.uid) : heroTargets(state, actor.uid, effect.who),
        (unit) => addGuard(unit, power)
      );
    case 'wrath':
      return updateHeroes(
        state,
        heroTargets(state, actor.uid, effect.who),
        (unit) => addStatus(unit, 'wrath', power)
      );
    // HONE (reworked Ranger): a self buff to its own Range hits, never a mark on the villain.
    case 'hone':
      return updateHeroes(state, [actor.uid], (unit) => addStatus(unit, 'hone', power));
    case 'might':
      return updateHeroes(
        state,
        state.heroes.filter(unit => unit.hp > 0 && !unit.isFieldObject).map(unit => unit.uid),
        (unit) => unit.statuses.might < power ? addStatus(unit, 'might', power - unit.statuses.might) : unit
      );
    case 'heal':
      return updateHeroes(
        state,
        heroTargets(state, actor.uid, effect.who),
        (unit) => heal(unit, power)
      );
    case 'protect':
      return updateHeroes(
        state,
        heroTargets(state, actor.uid, effect.who),
        (unit) => effect.tier !== undefined ? castRankedProtection(unit, effect.tier, effect.turns ?? 1)
          : effect.turns === undefined ? castProtection(unit) : castTimedProtection(unit, effect.turns)
      );
    case 'cleanse':
      return cleanseHeroes(state, heroTargets(state, actor.uid, effect.who), effect.amount ?? 1);
    case 'dispel': {
      const [player, rng, removed] = dispelBuffs(state.player, effect.amount, state.rng);
      return {
        ...state, player: markDispel(player), rng,
        timedBuffs: state.timedBuffs.filter(buff => !removed.includes(buff.buff)),
      };
    }
    case 'disrupt': {
      const [player, rng, changed] = disruptStatus(hexBurst(state.player), effect.amount, state.rng);
      const timedBuffs = changed === undefined ? state.timedBuffs :
        state.timedBuffs.filter(buff => buff.buff !== changed || player.statuses[changed] > 0);
      return { ...state, player: markDisrupt(player), rng, timedBuffs };
    }
    case 'artusOrder': {
      const subject = tyrellOf(actor, state.heroes);
      if (!subject) return state;
      const amount = heroOutput(actor, effect.amount).amount;
      if (amount <= 0) return state;
      if (effect.buff === 'cleanse') return cleanseHeroes(state, [subject.uid], amount);
      if (effect.buff === 'move') return triggerEnteredTraps(state, { ...state,
        heroes: moveAroundFieldObjects(state, field => advanceHeroBy(field, subject, amount)),
      });
      const buff = effect.buff;
      return updateHeroes(state, [subject.uid], unit => buff === 'guard' ? addGuard(unit, amount)
        : addStatus(unit, buff, buff === 'invincible' ? Math.max(0, amount - unit.statuses.invincible) : amount));
    }
    case 'artusPriestAid': {
      const subject = effect.aid === 'selfInvincible' ? actor : leoKingOf(actor, state.heroes);
      if (!subject) return state;
      const power = heroOutput(actor, effect.amount).amount;
      if (power <= 0) return state;
      if (effect.aid === 'cleanse') return cleanseHeroes(state, [subject.uid], power);
      if (effect.aid === 'reflect' || effect.aid === 'thorns') {
        const ward = effect.aid;
        // Refresh to the spell's strength, never stack past it on later rotations.
        return updateHeroes(state, [subject.uid], unit => addStatus(unit, ward, Math.max(0, power - unit.statuses[ward])));
      }
      return updateHeroes(state, [subject.uid], unit => effect.aid === 'heal' ? heal(unit, Math.max(1, Math.round(unit.maxHp * power / 100)))
        : effect.aid === 'guard' ? addGuard(unit, power)
        : addStatus(unit, 'invincible', Math.max(0, power - unit.statuses.invincible)));
    }
    case 'artusRecovery':
      return updateHeroes(state, [actor.uid], unit => unit.artusRecovery ? unit : {
        ...heal(unit, artusRecoveryHeal(unit)), artusRecovery: ARTUS_RECOVERY_TURNS - 1,
      });
    case 'artusTakeover': {
      const advanced = isPinned(actor) ? state : triggerEnteredTraps(state, { ...state,
        heroes: moveAroundFieldObjects(state, field => advanceHeroBy(field, actor, 2)),
      });
      return updateHeroes(advanced, [actor.uid], unit => {
        const { rangedHomeRow: _backline, ...king } = addStatus(unit, 'might', 3);
        return { ...king, artusTookOver: true };
      });
    }
    case 'summon':
      return summonHeroes(state, actor, effect);
    case 'revive':
      return reviveFallen(state);
    case 'angelBarrier':
      return updateHeroes(state, [actor.uid], unit => unit.yulaelBarrierUsed ? unit
        : { ...addStatus(unit, 'invincible', effect.amount), yulaelBarrierUsed: true });
    case 'demonBarrier':
      return updateHeroes(state, [actor.uid], unit => ({ ...addStatus(unit, 'invincible', effect.amount), demonBarrierCast: true }));
    case 'ruthlessSun': {
      const charging = updateHeroes(state, [actor.uid], unit => {
        const airborne = { ...withAloft(unit, 0), ruthlessSun: effect.stage, ruthlessSunPower: effect.power };
        // Repeat throws grant normal Invincible charges, not temporary charge-phase ward.
        if (effect.stage === 3) return effect.ward
          ? addStatus(airborne, 'invincible', effect.ward)
          : airborne;
        const ward = effect.ward ?? ruthlessSunWard(undefined, 0);
        return {
          ...addStatus(airborne, 'invincible', ward),
          ruthlessSunTurns: effect.holdTurn ?? effect.stage,
          ruthlessSunWardSize: ward,
          ruthlessSunWardRemaining: sunWardRemaining(unit) + ward,
        };
      });
      // Back off once. Later stages preserve any ground the player has closed.
      return actor.ruthlessSun === undefined ? { ...charging, heroes: moveAroundFieldObjects(charging,
        field => pushHero(field, actor.uid, activeRows().length - 1, false, true)) } : charging;
    }
    case 'raptureWindup':
      return updateHeroes(state, [actor.uid], unit => ({ ...unit, raptureReady: true }));
    case 'apostlesGate':
      return actor.apostlesGateCast ? state : updateHeroes({
        ...state,
        apostlesGate: { actorUid: actor.uid, remaining: APOSTLES_GATE_COUNT,
          seed: hashSeed(`apostles:${state.rng}:${actor.uid}:${state.turn}`) },
      }, [actor.uid], unit => ({ ...unit, apostlesGateCast: true }));
    case 'heavenGates':
      return state.heavenGates || !isAloft(actor) ? state : {
        ...state,
        heavenGates: { actorUid: actor.uid, firesOnTurn: state.turn + HEAVEN_GATES_DELAY,
          seed: hashSeed(`heaven:${state.rng}:${actor.uid}:${state.turn}`) },
      };
    case 'cloak':
      return updateHeroes(state, [actor.uid], (unit) => addStatus(unit, 'cloak', power));
    case 'parry':
      return updateHeroes(state, [actor.uid], (unit) => addStatus(unit, 'parry', power));
    case 'concentratePower':
      return updateHeroes(state, [actor.uid], unit => unit.yulaelParryUsed ? unit
        : { ...addStatus(unit, 'parry', YULAEL_CONCENTRATE_PARRY), yulaelParryUsed: true, yulaelFocusTurns: 2 });
    case 'angelParry':
      return updateHeroes(state, [actor.uid], unit => unit.yulaelParryUsed ? unit : { ...unit, yulaelParryUsed: true, yulaelParryTurns: YULAEL_PARRY_TURNS });
    case 'soar':
      return updateHeroes(state, [actor.uid], unit => {
        const flying = withAloft(unit.heroId === YULAEL_BOSS_ID
          ? repositionYulael(fieldWithObjects(state), unit, 'takeoff') : unit, ALOFT_HORIZON_LEVEL);
        if (unit.unifiedAloft) return { ...flying, aloftBaseRow: effect.airRow,
          aloftFlightHeight: effect.height === undefined ? undefined : clampAloftHeight(effect.height) };
        return unit.rioMidlineFlight ? { ...flying, approachedAloft: activeRows().length - 1 - rowDepth('back') } : flying;
      });
    case 'advanceSelf': {
      const withMomentum = (next: CombatState) => {
        const unit = next.heroes.find(hero => hero.uid === actor.uid);
        if (!effect.mountedCharge || !unit || isDefeated(unit) || isPinned(actor) ||
            (actor.row !== 'front' && actor.row === unit.row && !isAloft(actor))) return next;
        const stacks = unit.statuses.momentum > 0 ? 2 : 1;
        return updateHeroes(next, [unit.uid], hero => ({ ...addStatus(hero, 'momentum', stacks - hero.statuses.momentum), stackedMomentum: stacks }));
      };
      if (actor.row === 'front') return withMomentum(state);
      if (!state.fieldObjects?.some(object => isTrap(object.kind))) {
        return withMomentum({ ...state, heroes: moveAroundFieldObjects(state, field => advanceHeroBy(field, withAloft(actor, 0), effect.lines)) });
      }
      let current = state;
      for (let step = 0; step < effect.lines; step++) {
        const unit = current.heroes.find(hero => hero.uid === actor.uid);
        if (!unit || isDefeated(unit) || isPinned(unit) || unit.row === 'front') break;
        const heroes = moveAroundFieldObjects(current, field => advanceHeroBy(field, withAloft(unit, 0), 1));
        current = triggerEnteredTraps(current, { ...current, heroes });
      }
      return withMomentum(current);
    }
    case 'retreatSelf': {
      if (actor.heroId === YULAEL_BOSS_ID) return triggerEnteredTraps(state, updateHeroes(state, [actor.uid],
        unit => {
          const moved = retreatYulael(fieldWithObjects(state), unit, effect.lines, effect.side);
          return moved.row === unit.row || effect.fullDistance ? moved : { ...moved, yulaelStepDodgeTurns: 1 };
        }));
      if (effect.fullDistance && (isAnchored(actor) || isPinned(actor) || isAloft(actor))) return state;
      const heroes = moveAroundFieldObjects(state, field => effect.fullDistance
        ? pushHero(field, actor.uid, effect.lines, false, true)
        : retreatHeroToMidline(field, actor.uid));
      return triggerEnteredTraps(state, { ...state, heroes });
    }
    case 'knockBack':
    case 'pullPlayer': {
      if (effect.kind === 'pullPlayer' && isSiegeHero(actor.heroId) && !actor.legacySiegePull) return state;
      // A DIVE LANDS BEFORE IT SHOVES: the formation slide skips Aloft units,
      // so a diving striker would stay put and block its own Knockback.
      const grounded = isAloft(actor) ? updateHeroes(state, [actor.uid], (unit) => withAloft(unit, 0)) : state;
      return forcePlayerMovement(grounded, effect.kind === 'pullPlayer', effect.lines);
    }
    case 'detonate':
      return grantLightningAspect(state.player, { ...state, player: burstShock(state.player) }, actor);
  }
};

/** Forced movement changes the shared relative formation and grants no movement buffs. */
const forcePlayerMovement = (state: CombatState, pulling: boolean, lines: number, shatters = !pulling, ignoreEnemyHeavy = false, followThroughUid?: number): CombatState => {
  // PIN only stops the villain moving itself: enemies can still knock it around.
  const player = shatters ? shatterFrost(state.player, undefined, 0, lines) : state.player;
  // The displacement targets the player, not the allies they placed on the board.
  const shifted = moveAroundFieldObjects(state, field => pulling ? stepForward(field, lines) : fallBack(field, lines, undefined, ignoreEnemyHeavy, true));
  const distance = Math.max(0, ...shifted.map((unit, i) => Math.abs(rowDepth(unit.row) - rowDepth(state.heroes[i]!.row))));
  // Keep the victim's full displacement, but let a charging attacker follow
  // through rather than being carried backward by its own hit.
  const charging = followThroughUid === undefined ? undefined : state.heroes.find(unit => unit.uid === followThroughUid);
  const followed = shifted.find(unit => unit.uid === followThroughUid);
  const returnLanes = charging && followed ? rowDepth(followed.row) - rowDepth(charging.row) : 0;
  const heroes = followed && returnLanes > 0
    ? moveAroundFieldObjects({ ...state, heroes: shifted }, field => advanceHeroBy(field, followed, returnLanes))
    : shifted;
  return {
    ...state, heroes,
    player: distance > 0 ? hexBurst(player) : player,
    travelRows: (state.travelRows ?? 0) + (pulling ? distance : -distance),
    ...(state.heroes.some(unit => unit.taxiarch) && { taxiarchLine: Math.max(0, Math.min(2, taxiarchPlayerLine(state) + (pulling ? -lines : lines))) }),
    forcedMovement: { count: (state.forcedMovement?.count ?? 0) + 1, move: pulling ? 'charge' : 'backStep', distance },
  };
};

/** Sixfold opens at most one ward per target each player turn. */
function breachEnemyWard(unit: HeroUnit, amount: number, state: CombatState): HeroUnit {
  if (state.player.legacyCombatSkills || amount < SIXFOLD_BREACH_MIN || !hasHexSixOf(state.player.skillPicks) || unit.wardBreachedTurn === state.turn) return unit;
  if (haloWardsCurses(unit)) return crackHalo({ ...unit, wardBreachedTurn: state.turn });
  const protection = unit.statuses.protection;
  if (protection <= 0) return unit;
  return {
    ...unit, wardBreachedTurn: state.turn,
    statuses: { ...unit.statuses, protection: protection - 1 },
    ...(protection === 1 && { cardProtectionTurns: 0, cardProtectionDuration: 0 }),
  };
}

/** Track valid Disrupt recipients for the combat effect, even if output was already zero. */
const markDisrupt = <T extends Combatant>(target: T): T => ({
  ...target, disruptCasts: (target.disruptCasts ?? 0) + 1,
});

// --- DODGE ---
/** The chance (0..1) to dodge at `stacks` of Instinct. */
export const dodgeChanceOf = (stacks: number): number =>
  tierCut(stacks);

/** Record the spell on its recipient without changing buff selection or damage. */
/** Count Cleanse once per affected unit, not once per affliction removed. */
const markCleanse = <T extends Combatant>(target: T): T => ({
  ...target, cleanseCasts: (target.cleanseCasts ?? 0) + 1,
});

const markDispel = <T extends Combatant>(target: T): T => ({
  ...target, dispelCasts: (target.dispelCasts ?? 0) + 1,
});

/** Bonus Accuracy subtracts percentage points before bounding the probability. */
export const dodgeChanceAgainst = (target: Combatant, bonusAccuracy = 0): number => {
  const dodge = dodgeChanceOf(target.statuses.instinct) + (equipmentValue(target.equipment, 'dodgePercent') + storyCurioModifierPercent(target.storyCurioFight, 'dodge')) / 100 + (target.statuses.reflex > 0 ? reflexDodgeOf(target) : 0) +
    (target.yulaelParryTurns ? YULAEL_PARRY_DODGE : 0) + (target.yulaelStepDodgeTurns ? YULAEL_STARSTEP_DODGE : 0);
  return Math.min(1, Math.max(0, dodge - Math.max(0, bonusAccuracy)));
};

/** No chance to dodge means no RNG roll. */
const rollDodge = (state: CombatState, bonusAccuracy = 0, forecast = false): [boolean, CombatState] => {
  const chance = dodgeChanceAgainst(state.player, bonusAccuracy);
  if (forecast) return [chance >= 1, state];
  if (chance <= 0) return [false, state];
  const [roll, rng] = nextFloat(state.rng);
  return [roll < chance, { ...state, rng }];
};

/**
 * Lays a hero's affliction on the villain unless it is dodged
 * (counted for the "Dodge" pop). Hex can't be dodged.
 */
// Keep attribution on enemy resolution: weather, player moves and other owners do not feed Rio.
const grantLightningAspect = (before: Combatant, after: CombatState, actor?: HeroUnit, directLightning = false): CombatState => {
  if (actor?.heroId !== 'grandGriffon' || !actor.lightningAspect) return after;
  const guard = lightningAspectGuard(before, after.player, directLightning);
  return guard > 0 ? updateHeroes(after, [actor.uid], unit => unit.hp > 0 ? addFixedGuard(unit, guard) : unit) : after;
};

const afflictVillain = (
  state: CombatState,
  status: StatusId,
  amount: number,
  bonusAccuracy: number,
  forecast: boolean,
  usesLandedHit = false,
  shockActor?: HeroUnit,
): CombatState => {
  const [dodged, rolled] = status === 'hex' || usesLandedHit ? [false, state] : rollDodge(state, bonusAccuracy, forecast);
  const afflicted = {
    ...rolled,
    player: dodged
      ? dodge(rolled.player)
      : status === 'burn' ? applyBurn(rolled.player, amount)
        : status === 'hex' ? applyHex(rolled.player, amount) : addStatus(rolled.player, status, amount),
  };
  return status === 'shock' ? grantLightningAspect(rolled.player, afflicted, shockActor) : afflicted;
};

/** True for a hero whose shots have Longrange. */
export const hasLongRangePassive = (unit: Pick<HeroUnit, 'heroId' | 'regionalMoveRegion' | 'trainingSniper'>): boolean =>
  passivesOf(unit).includes('longRange');

/**
 * LONGRANGE (ENEMY): the player's keyword mirrored. Your villain never stands in
 * a Backline, so an enemy's Longrange shot gets its bonus when fired from the Backline.
 */
const heroLongRangeFromBackline = (actor: HeroUnit, effect: Extract<HeroEffect, { kind: 'attack' }>): boolean =>
  effect.type === 'range' && (!!effect.longshot || hasLongRangePassive(actor)) && actor.row === OUT_OF_RANGE_ROW;

/** Enemy Longrange's Accuracy bonus (see heroLongRangeFromBackline). */
const heroLongRangeAccuracy = (actor: HeroUnit, effect: Extract<HeroEffect, { kind: 'attack' }>): number =>
  heroLongRangeFromBackline(actor, effect) ? CARD_ACCURACY_BONUS : 0;

/** The chance one enemy attack hit lands, before Guard. */
export const heroAttackHitChance = (
  actor: HeroUnit,
  effect: Extract<HeroEffect, { kind: 'attack' }>,
  target: Combatant
): number => {
  const rangeChance = legacyDistanceChance(effect.type, actor.row, !!effect.longshot || hasLongRangePassive(actor), target.legacyRangeRules);
  const dodge = effect.isHoming ? 0 : dodgeChanceAgainst(target, accuracyBonusOf(actor, effect.type) + heroLongRangeAccuracy(actor, effect));
  return rangeChance * (1 - dodge);
};

/** Applies each enemy hit, including independent dodge and legacy distance rolls. */
const heroShoots = (
  state: CombatState,
  actor: HeroUnit,
  effect: Extract<HeroEffect, { kind: 'attack' }>,
  attackBlock: HeroAttackBlock,
  forecast: boolean,
  gateHit?: { amount: number; burn: number },
  recordPulse?: (state: CombatState) => void,
  recordRio?: (state: CombatState, cue?: RioAirCue) => void,
  twinSkies = false,
): CombatState => {
  const spotter = effect.weapon === 'gun' && rosterAllyAlive(state.heroes, 'hildeBrassbeard');
  const { type, perHit: baseHit } = gateHit === undefined
    ? heroAttackOf(actor, effect, debuffPowerOf(state.player.skillPicks), state.player.legacyRangeRules, spotter)
    : { type: 'magic' as const, perHit: gateHit.amount };
  const hunt = state.lysaHunt;
  const marked = type === 'range' && hunt && hunt.throughTurn >= state.turn &&
    state.player.statuses.weaken > 0 && (state.player.cleanseCasts ?? 0) === hunt.cleanseCount &&
    state.heroes.some(unit => unit.uid === hunt.ownerUid && !isDefeated(unit));
  const fixedStars = actor.heroId === 'orreryKeeperAldric' ? aldricDamageFactor(state, actor) : 1;
  const perHit = Math.round((baseHit + (marked && baseHit > 0 ? 2 : 0)) * fixedStars *
    (100 + (pandoraTrade(state.pandoraEffect).enemyAttackPercent ?? 0)) / 100);
  const shotChance = gateHit === undefined ? legacyDistanceChance(type, actor.row, spotter || !!effect.longshot || hasLongRangePassive(actor), state.player.legacyRangeRules) : 1;
  const isBurn = effect.damageKind === 'burn';
  const shockAttack = state.player.shockPerAttack ? newShockAttack() : undefined;
  const dealHit = (player: Combatant, amount: number, spendsTotality = false): Combatant => {
    if (isBurn) return hurtByBurn(player, amount, actor);
    const target = spendsTotality ? { ...player, statuses: { ...player.statuses, burn: 0, frost: 0 } } : player;
    const struck = takeHit(target, amount, type, effect.penetrates ? 'penetrate' : false,
      !player.legacyCombatSkills && (effect.weapon === 'blunt' || effect.weapon === 'gun') ? effect.weapon : undefined, actor, shockAttack && (() => shockAttack(SELF_TARGET_UID)));
    // The statuses are the fuel, not an additional Frost vulnerability multiplier.
    return spendsTotality && !villainWasHit(player, struck)
      ? { ...struck, statuses: { ...struck.statuses, burn: player.statuses.burn, frost: player.statuses.frost } } : struck;
  };
  const bonusAccuracy = accuracyBonusOf(actor, type) + (gateHit === undefined ? heroLongRangeAccuracy(actor, effect) : 0);
  const counterAttacker = (ready: CombatState, source: Combatant, returned: ReturnType<typeof retaliationOnHit>): CombatState => {
    if (!(returned.damage > 0 || returned.burn > 0 || returned.bleed > 0)) return ready;
    return updateHeroes(ready, [actor.uid], unit => {
      const hit = returned.damage > 0 ? takeHit(unit, returned.damage, 'utility') : unit;
      const burned = returned.burn > 0 ? applyBurn(hit, elementalStacks(returned.burn, 'burn', source), source) : hit;
      return returned.bleed > 0 ? addStatus(burned, 'bleed', returned.bleed) : burned;
    });
  };
  const retaliateAgainstBlocked = (ready: CombatState) =>
    counterAttacker(ready, ready.player, retaliationOnHit(ready.player, ready.player));
  let current = state;
  const boltsFired = { lightning: 0, skies: 0 };
  for (let hit = 0; hit < disruptedHitCount(effect.hits, actor); hit += 1) {
    const attacker = current.heroes.find(unit => unit.uid === actor.uid);
    if (attacker && isDefeated(attacker)) { recordPulse?.(current); continue; }
    if (recordPulse && isDefeated(current.player)) { recordPulse(current); continue; }
    if ((twinSkies || actor.rioTwinLightning || actor.rioSkiesCast) && isDefeated(current.player)) break;
    if (twinSkies) recordRio?.(current, { kind: 'charge', side: hit === 0 ? 'left' : 'right' });
    const [lands, rolled] = shotChance < 1 && !forecast
      ? rollShot(current, shotChance)
      : [true, current];
    const wall = lands && perHit > 0 && !isBurn && (type === 'range' || type === 'magic')
      ? activeGolemInterceptor(rolled, actor) ?? (type === 'range' ? interceptingFieldObject(rolled, actor) : undefined)
      : undefined;
    if (wall) {
      attackBlock.interceptedUid = wall.uid;
      current = hitFieldObject(rolled, wall.uid, { kind: 'enemy', type, shooterUid: actor.uid, ...(wall.interceptActive && { intercepted: true }) }, perHit);
      recordPulse?.(current);
      recordRio?.(current);
      continue;
    }
    // A hit that would land may still be dodged, unless Homing.
    const mayDodge = lands && !effect.isHoming && !(actor.heroId === 'orreryKeeperAldric' && isAloft(rolled.player));
    const [naturalEvasion, evasive] = mayDodge
      ? rollAttackEvasion(rolled, dodgeChanceAgainst(rolled.player, bonusAccuracy), forecast)
      : ['hit', rolled] as const;
    const isStruck = lands && naturalEvasion !== 'miss';
    let ready = evasive;
    if (isStruck && perHit > 0 && !isBurn && !effect.penetrates) {
      if (attackBlock.invincible) {
        current = retaliateAgainstBlocked(ready);
        recordPulse?.(current);
        recordRio?.(current);
        continue;
      }
      if (ready.player.statuses.invincible > 0) {
        attackBlock.invincible = true;
        current = retaliateAgainstBlocked({ ...ready, player: spendInvincible(ready.player) });
        recordPulse?.(current);
        recordRio?.(current);
        continue;
      }
    }
    let evasion = naturalEvasion;
    const eclipseChance = equipmentValue(ready.player.equipment, 'eclipseShellGraze') / 100;
    if (isStruck && !isBurn && perHit > 0 && eclipseChance > 0 && !ready.player.eclipseShellSpent) {
      // A miss, intercept, or invincible block never spends the first hit taken.
      const [shellGrazes, spent] = naturalEvasion === 'hit' && !forecast
        ? rollShot(ready, Math.min(1, eclipseChance)) : [false, ready];
      ready = { ...spent, player: { ...spent.player, eclipseShellSpent: true } };
      if (shellGrazes) evasion = 'graze';
    }
    const bonus = !isBurn && perHit > 0 ? totalityBonus(actor, ready.player) : 0;
    const struck = {
      ...ready,
      player: !lands
        ? missShot(ready.player)
        : evasion === 'miss'
          ? dodge(ready.player)
          : evasion === 'graze'
            ? markGraze(dealHit(ready.player, Math.round((perHit + bonus) * GRAZE_DAMAGE_FACTOR), bonus > 0))
            : dealHit(ready.player, perHit + bonus, bonus > 0),
    };
    // PER HIT: a landed hit (one that took HP or Guard; a hit for 0
    // procs nothing) lays the attack's afflictions too.
    const hasLanded = isStruck && villainWasHit(ready.player, struck.player);
    if (hasLanded && bonus > 0) struck.rosterSiphonBurn = undefined;
    if (!isBurn && perHit > 0 && (hasLanded || ready.player.statuses.retaliate > 0
      || (struck.player.parryBlocks ?? 0) > (ready.player.parryBlocks ?? 0))) {
      const returned = retaliationOnHit(ready.player, struck.player, attackBlock.reflectedTotal);
      struck.player = returned.defender;
      if (returned.reflectedTotal !== undefined) attackBlock.reflectedTotal = returned.reflectedTotal;
      struck.heroes = counterAttacker(struck, ready.player, returned).heroes;
    }
    if (hasLanded && PHYSICAL_TYPES.has(type)) attackBlock.bleedHits++;
    const activeHit = hasLanded ? grantLightningAspect(ready.player, struck, actor, effect.element === 'lightning') : struck;
    current = hasLanded
      ? (effect.perHit ?? []).reduce(
          (laid, proc) => {
            const { amount, original } = heroProcOutput(actor, proc);
            return amount <= 0 && original > amount ? laid : afflictVillain(laid, proc.status, amount, bonusAccuracy, forecast, effect.penetrates, actor);
          },
          activeHit
        )
      : activeHit;
    if (!ready.player.legacyCombatSkills && hasLanded && effect.weapon === 'sharp' && struck.player.damageTaken > ready.player.damageTaken) {
      const { amount } = heroOutput(actor, 1);
      if (amount > 0) current = { ...current, player: addStatus(current.player, 'bleed', amount) };
    }
    if (hasLanded && actor.heroId === 'dragonfireSiphon') {
      const added = current.player.statuses.burn - ready.player.statuses.burn;
      if (added > 0) current = { ...current, rosterSiphonBurn: (current.rosterSiphonBurn ?? 0) + added };
    }
    // Burn rides a landed gate projectile; it does not make a second hit roll.
    if (hasLanded && gateHit && gateHit.burn > 0) {
      current = { ...current, player: applyBurn(current.player, gateHit.burn) };
    }
    recordPulse?.(current);
    recordRio?.(current);
    const attackerWithSeals = current.heroes.find(unit => unit.uid === actor.uid && unit.hp > 0);
    if (hasLanded && attackerWithSeals && !isDefeated(current.player)) for (const pair of RIO_SEAL_PAIRS) {
      if (pair === 'skies' && (rioSealCastOf(attackerWithSeals, pair)?.castTurn ?? state.turn) >= state.turn) continue;
      const intact = rioIntactSeals(attackerWithSeals, pair);
      // A single surviving seal responds once per attack, not in place of both.
      const fired = boltsFired[pair];
      const side = intact.length < 2 ? (fired === 0 ? intact[0] : undefined) : intact[fired % intact.length];
      if (!side || isDefeated(current.player)) continue;
      boltsFired[pair] += 1;
      current = afflictVillain(current, 'shock', pair === 'skies' ? RIO_SKIES_SHOCK : RIO_LIGHTNING_SHOCK, 0, forecast, true, actor);
      recordRio?.(current, { kind: 'bolt', side, ...(pair === 'skies' && { pair }) });
    }
  }
  return current;
};

/** Set flight distance: zero lands the hero after its dive. */
const withAloft = (unit: HeroUnit, aloft: number): HeroUnit => ({
  ...unit,
  approachedAloft: 0,
  ...(unit.unifiedAloft && { aloftBaseRow: undefined, aloftFlightHeight: undefined }),
  ...(!aloft && unit.rioAloftLightning && !unit.rioLingeringLightning && { rioTwinLightning: undefined }),
  statuses: { ...unit.statuses, aloft },
});

/**
 * One hero takes one action: performs its planned move (if it has one
 * it can make from where it stands) and moves on in its cycle past it;
 * after its last action of the turn (`isLast`) its own upkeep runs too.
 * A move made from Aloft is the dive: the hero lands once it is done.
 * The actor is re-read after each effect so a wrath gained mid-move
 * applies to the attacks that follow it.
 */
const heroActs = (
  state: CombatState,
  uid: number,
  isLast: boolean,
  forecast: boolean,
  planned: PlannedMove | null,
  recordAttack?: (state: CombatState) => void,
  beforeRetreat?: (state: CombatState) => void,
  afterAdvance?: (state: CombatState) => void,
  recordRio?: (state: CombatState, cue?: RioAirCue) => void,
): CombatState => {
  const actor = state.heroes.find((unit) => unit.uid === uid);
  if (!actor || isDefeated(state.player)) return state;
  if (planned?.fieldTargetUid !== undefined) return hitBlockingBarrel(state, actor, planned, isLast);

  // A move's afflictions ride its attack: one proc per landed hit.
  const name = planned?.move.name;
  const line = taxiarchPlayerLine(state);
  const effects = foldPerHitAfflictions(planned?.move.effects ?? []);
  const hasAttack = effects.some((effect) => effect.kind === 'attack');
  const judgment = hasAttack && name === MIKHAEL_FINAL_JUDGMENT;
  const tyrellDouble = actor.heroId === TYRELL_ID && name === TYRELL_MOVES.doubleSwing;
  const recordPerHit = judgment || tyrellDouble || name === TAXIARCH_STORM;
  // A HIT FOR 0 PROCS NOTHING: a move whose attacks all came to 0 (missed,
  // dodged, or stopped by Armor) lays none of its effects on the villain.
  let hasLanded = false;
  let firedBolt = false;
  let attacked = false;
  const attackBlock: HeroAttackBlock = { invincible: false, bleedHits: 0 };
  const acted = effects.reduce<CombatState>((current, effect, index) => {
    if (actor.taxiarch && name === TAXIARCH_STRIDE && line >= 2) return current;
    if (actor.taxiarch && name === MIKHAEL_SKY_CHARGE) {
      const col = index === 0 ? 0 : index === 1 ? 2 : actor.taxiarch.landingCol ?? 1;
      current = updateHeroes(current, [uid], unit => ({ ...unit, col }));
      if ((index < 2 && line !== index) || (index === 2 && actor.taxiarch.rubbleCol === col)) {
        recordAttack?.(current);
        return current;
      }
      if (index === 2 && effect.kind === 'attack') {
        const shock = Math.min(12, current.player.statuses.shock);
        current = { ...current, player: { ...current.player, statuses: { ...current.player.statuses, shock: 0 } } };
        effect = { ...effect, amount: effect.amount + Math.round(6 * actor.might) * shock / actor.might };
      }
    }
    const freshActor = current.heroes.find((unit) => unit.uid === uid);
    const resonance = actor.heroId === 'hymnEngine' && name === 'Hymn Blast';
    if (!freshActor || isDefeated(freshActor) || isDefeated(current.player) ||
        (isCloaked(current.player) && !resonance && isDirectHeroTarget(effect) && name !== 'Sixfold Verdict')) {
      if (effect.kind === 'attack' && recordAttack) {
        for (let hit = 0; hit < (judgment || tyrellDouble ? effect.hits : 1); hit++) recordAttack(current);
      }
      return current;
    }
    if (effect.kind === 'knockBack' && !hasLanded && attackBlock.interceptedUid !== undefined) {
      return knockSummonFromEnemy(current, attackBlock.interceptedUid, effect.lines);
    }
    // A pull or Vault Charge can only land its melee hit if it closed the gap.
    if ((effects[0]?.kind === 'pullPlayer' || isTyrellClosingAttack(actor.heroId, name) || name === YULAEL_CHARGE && effects[0]?.kind === 'advanceSelf') &&
        effect.kind === 'attack' && effect.type === 'melee' &&
        freshActor.row !== 'front' && !isAloft(freshActor)) return current;
    const isSkipped = hasAttack && !hasLanded && isOnVillain(effect);
    if (isSkipped) return current;
    if (effect.kind === 'attack' && planned?.move.element) effect = { ...effect, element: planned.move.element };
    firedBolt ||= spendsBolt(freshActor, effect);
    attacked ||= effect.kind === 'attack';
    // This shoves the player, so the Colossus's own Heavy cannot absorb its setup.
    const vaultCharge = actor.heroId === YULAEL_BOSS_ID && name === YULAEL_CHARGE;
    const effectResult = effect.kind === 'knockBack' && (planned?.move.colossusCombo === 'setup' || actor.heroId === WINTERFALL_BOSS_ID || vaultCharge)
      ? forcePlayerMovement(current, false, effect.lines, true, true,
        (actor.heroId === WINTERFALL_BOSS_ID && name === STAG_ANTLER_CHARGE) || vaultCharge ? uid : undefined)
      : applyHeroEffect(current, freshActor, effect, attackBlock, forecast, recordPerHit ? recordAttack : undefined, recordRio, name === RIO_TWIN_SKIES);
    const next = flushEquipmentDraw(effectResult);
    if (effect.kind === 'advanceSelf') afterAdvance?.(next);
    if (effect.kind === 'soar' && name === RIO_TWIN_LIGHTNING && actor.rioMidlinePhase)
      recordRio?.(next, { kind: 'lightning-reposition' });
    if (effect.kind === 'retreatSelf' && next.heroes.find(unit => unit.uid === uid)?.row !== freshActor.row)
      beforeRetreat?.(current);
    if (effect.kind === 'soar' && actor.taxiarch && name === TAXIARCH_STORM) {
      return updateHeroes(next, [uid], unit => unit.taxiarch ? { ...unit, row: 'horizon', col: 1, taxiarch: { ...unit.taxiarch, landingCol: 1 } } : unit);
    }
    if (effect.kind === 'attack') {
      const connected = villainWasHit(current.player, next.player);
      hasLanded ||= connected;
      if (!recordPerHit) recordAttack?.(next);
      if (connected && actor.heroId === 'sunMirror' && name === 'Solar Lance') return { ...next, rosterGlareTurn: state.turn + 1 };
    }
    return next;
  }, hasAttack ? updateHeroes(state, [uid], revealCloak) : state);

  const afterBleed = acted.player.hp > 0 ? bleedOnAttack(acted.player, state.player.statuses.bleed, actor, attackBlock.bleedHits) : acted.player;
  const flyby = actor.heroId === YULAEL_BOSS_ID && isAloft(actor) && isYulaelFlyby(planned?.yulaelCombo);
  const isDiving = !flyby && !(actor.rioHalfRotation && name === RIO_TWIN_SKIES) && !(actor.rioAloftLightning && name === RIO_TWIN_LIGHTNING) && planned !== null && isAloft(actor) && !effects.some(effect => effect.kind === 'heavenGates' || effect.kind === 'raptureWindup' || effect.kind === 'demonBarrier');
  const settled = updateHeroes({ ...acted, player: afterBleed }, [uid], (unit) => {
    // FROST AND SHOCK RUN AFTER EVERY ACTION, UPKEEP AFTER THE LAST ONE
    const grounded = isDiving ? withAloft(unit, 0) : unit;
    const positioned = isDiving && unit.heroId === YULAEL_BOSS_ID
      ? repositionYulael(fieldWithObjects(acted), grounded, 'landing')
      : flyby ? bankYulael(fieldWithObjects(acted), grounded, grounded.row) : grounded;
    const moved = hasAttack && keepsComboGuard(positioned) && !positioned.bracedTemporaryGuard ? expireGuard(positioned) : positioned;
    const usedMomentum = moved.mountedTactics && moved.statuses.momentum > 0 && effects.some(effect => effect.kind === 'attack' && effect.type === 'melee');
    const landed = afterAction(usedMomentum ? { ...moved, stackedMomentum: undefined, statuses: { ...moved.statuses, momentum: 0 } } : moved);
    const { boltReloadPending, bowlingReady: _bowlingReady, colossusChargeReady: _colossusChargeReady, stagClampReady: _stagClampReady, ...ready } = isLast ? endOfTurnUpkeep(landed, state.player.legacyRushNightshade) : landed;
    const updated: HeroUnit = {
      ...ready,
      ...(planned?.move.signatureCombo === 'setup' && { signatureCombo: { readyTurn: state.turn + 1, lane: acted.travelRows ?? 0 } }),
      ...(planned?.move.signatureCombo === 'payoff' && unit.signatureCombo && { signatureCombo: { ...unit.signatureCombo, spent: true as const } }),
      ...(planned?.move.signatureCombo === 'setup' && actor.heroId === 'ivoryWerewolf' && acted.player.statuses.bleed > state.player.statuses.bleed && { bloodHunt: true as const }),
      ...(planned?.move.bowlingCombo === 'setup' && { bowlingReady: true as const }),
      ...(name === STAG_LOCK && { stagClampReady: true as const }),
      ...(planned?.move.colossusCombo === 'setup' && hasLanded && unit.row === 'horizon' && { colossusChargeReady: true as const }),
      ...((firedBolt || (boltReloadPending && name !== 'Reload')) && { boltReloadPending: true as const }),
      ...(isLast && actor.yulaelFocusTurns === 1 && { yulaelFocusTurns: undefined }),
      ...(isLast && unit.disruptedOutput && { disruptedOutput: 0 }),
      ...(judgment && { finalJudgmentCast: true, raptureReady: false }),
      ...(isLast && unit.rioAirKit && { rioLightningReady: true as const }),
      ...(name === RIO_TWIN_SKIES && { rioTwinSkiesUsed: true as const }),
      ...(planned?.rioHalfNext && { rioHalfRotation: planned.rioHalfNext }),
      ...(isLast && unit.rioSkiesCast && { rioSkiesCast: rioLightningAfterTurn(unit, state.turn, 'skies') }),
      ...(isLast && unit.rioTwinLightning && (unit.rioLingeringLightning || (hasAttack && !unit.rioAloftLightning)) && {
        rioTwinLightning: rioLightningAfterTurn(unit, state.turn),
      }),
      ...(name === ARTUS_EXECUTION_WINDUP.name && {
        artusExecutionReady: true,
        artusExecutionPinTurn: state.heroes.find(ally => ally.hp > 0 && ally.artusPriest && ally.summonerUid === unit.uid)?.artusPinTurn,
      }),
      ...(name === ARTUS_EXECUTION.name && { artusExecutionReady: false }),
      moveIndex: planned ? planned.index + 1 : unit.moveIndex,
      ...(planned?.yulaelCombo && { yulaelCombo: planned.yulaelCombo, yulaelScrambledMove: undefined }),
      ...((name === YULAEL_BACKSTEP && !effects.length || actor.yulaelCombo?.followUp === 'chargeStrike') &&
        { yulaelBackstepSide: undefined }),
      ...(unit.heroId === 'orreryKeeperAldric' && name === 'Align the Stars' && { rosterMarkedLine: rosterVillainLine(state) }),
      ...(unit.heroId === 'orreryKeeperAldric' && name === 'Conjunction' && unit.rosterMarkedLine !== undefined && { rosterMarkedLine: undefined }),
      ...(unit.heroId === 'judgmentEngine' && planned && { judgmentSpearReady: name === JUDGMENT_HALO_CHARGE ? true as const : undefined }),
      ...((name === TAXIARCH_STORM) && { row: 'horizon' as const }),
    };
    return settleTaxiarch(attacked ? recordTyrellAttack(updated) : updated, name, state.turn, line);
  });
  const drained = Math.max(0, acted.player.hp - afterBleed.hp);
  const wolf = settled.heroes.find(unit => unit.bloodHunt && !isDefeated(unit));
  const sated = drained && wolf ? updateHeroes(settled, [wolf.uid], unit => heal(unit, drained)) : settled;
  const armed = planned?.move.signatureCombo === 'setup' && actor.heroId === 'lysa' &&
    acted.player.statuses.weaken > state.player.statuses.weaken
    ? { ...sated, lysaHunt: { ownerUid: uid, throughTurn: state.turn + 1, cleanseCount: acted.player.cleanseCasts ?? 0 } }
    : sated;
  const sling = actor.taxiarch && name === TAXIARCH_SLING;
  const withStar: CombatState = sling ? {
    ...armed, nextUid: armed.nextUid + 1,
    heroes: [...armed.heroes, {
      ...(settled.player.legacyFrostPenalty && { legacyFrostPenalty: true as const }),
      ...(settled.player.legacyArmorBreak && { legacyArmorBreak: true as const }),
      ...(settled.player.legacyHalfArmorRecovery && { legacyHalfArmorRecovery: true as const }),
      ...createHeroUnit('zeruelRedSun', settled.nextUid, actor.might, true),
      ...(state.unifiedAloftHeight !== undefined && { unifiedAloft: true as const, aloftHeight: state.unifiedAloftHeight }),
      row: 'horizon', col: actor.col === 1 ? 2 : 1, taxiarchStar: { ownerUid: uid },
    }],
  } : armed;
  // SCRAMBLE 2+: still scrambled after its turn, so its next move re-rolls too.
  const stillScrambled = (withStar.heroes.find((unit) => unit.uid === uid)?.statuses.scramble ?? 0) > 0;
  const landed = triggerEnteredTraps(acted, withStar);
  return removeFallen(stillScrambled ? scrambleHero(landed, uid) : landed);
};

/** Move only the summon struck by enemy Knockback; one landing counts as one extra hit. */
function knockSummonFromEnemy(state: CombatState, uid: number, lines: number): CombatState {
  const displaced = shoveFieldObject(state, uid, lines, -1);
  return displaced === state ? state : hitFieldObject(displaced, uid, { kind: 'knockback' });
}

/** Spend the attack on the blocking summon, with no overflow to the player. */
function recordTyrellAttack(unit: HeroUnit): HeroUnit {
  if (unit.heroId !== TYRELL_ID || !unit.tyrellSwordsman || isDefeated(unit)) return unit;
  const progress = ((unit.tyrellAttackProgress ?? 0) + 1) % TYRELL_SWORDSMAN_PERIOD;
  const tracked = { ...unit, tyrellAttackProgress: progress };
  return progress === 0 ? addStatus(tracked, 'parry', 1) : tracked;
}

function hitBlockingBarrel(state: CombatState, actor: HeroUnit, plan: PlannedMove, isLast: boolean): CombatState {
  const target = plan.fieldTargetUid;
  if (target === undefined) return state;
  let current = updateHeroes(state, [actor.uid], revealCloak);
  for (const effect of plan.move.effects) {
    if (effect.kind === 'knockBack' && current.fieldHits !== state.fieldHits) {
      current = knockSummonFromEnemy(current, target, effect.lines);
      continue;
    }
    if (effect.kind !== 'attack') continue;
    const perHit = heroAttackOf(actor, effect, debuffPowerOf(state.player.skillPicks), state.player.legacyRangeRules).perHit;
    if (perHit <= 0) continue;
    const edge = effect.weapon === 'blunt' ? 'blunt' : effect.type === 'melee' ? 'sharp' : undefined;
    for (let i = 0; i < disruptedHitCount(effect.hits, actor); i += 1) current = hitFieldObject(current, target, { kind: 'enemy', type: effect.type, edge }, perHit);
  }
  current = updateHeroes(current, [actor.uid], unit => {
    const { bowlingReady: _bowlingReady, colossusChargeReady: _colossusChargeReady, ...settled } = afterAction(keepsComboGuard(unit) && !unit.bracedTemporaryGuard ? expireGuard(unit) : unit);
    return {
    ...(isLast ? endOfTurnUpkeep(settled, state.player.legacyRushNightshade) : settled),
    ...(isLast && unit.disruptedOutput && { disruptedOutput: 0 }),
    ...(isLast && unit.rioAirKit && { rioLightningReady: true as const }),
    ...(isLast && unit.rioSkiesCast && { rioSkiesCast: rioLightningAfterTurn(unit, state.turn, 'skies') }),
    ...(isLast && unit.rioLingeringLightning && unit.rioTwinLightning && { rioTwinLightning: rioLightningAfterTurn(unit, state.turn) }),
    ...(isLast && !unit.rioLingeringLightning && !unit.rioAloftLightning && unit.rioTwinLightning && { rioTwinLightning: unit.rioTwinLightning.turns <= 1
      ? undefined : { ...unit.rioTwinLightning, turns: unit.rioTwinLightning.turns - 1 } }),
    moveIndex: plan.index + 1,
    };
  });
  return removeFallen(updateHeroes(current, [actor.uid], recordTyrellAttack));
}

/** Hero effects that land on the villain (afflictions, Knockback). */
const VILLAIN_EFFECT_KINDS: ReadonlySet<HeroEffect['kind']> = new Set([
  'hex',
  'poison',
  'burn',
  'frost',
  'bleed',
  'shock',
  'weaken',
  'malaise',
  'pin',
  'fatigue',
  'scramble',
  'knockBack',
  'detonate',
]);

/** True for a hero effect that lands on the villain. */
const isOnVillain = (effect: HeroEffect): boolean =>
  VILLAIN_EFFECT_KINDS.has(effect.kind);

/** Cloak prevents aiming at the villain, not an existing Shock from detonating. */
const isDirectHeroTarget = (effect: HeroEffect): boolean =>
  effect.kind === 'attack' || effect.kind === 'dispel' || effect.kind === 'disrupt' ||
  effect.kind === 'pullPlayer' || (effect.kind !== 'detonate' && isOnVillain(effect));

/** True when the villain lost HP or Guard between two looks. */
const villainWasHit = (before: Combatant, after: Combatant): boolean =>
  after.damageTaken > before.damageTaken || after.guard < before.guard;

/**
 * The order heroes act in: fastest first; equal speeds go by uid (the
 * order they joined the fight), so the order is always the same and the
 * server's replay matches the player's screen.
 */
export const heroTurnOrder = (heroes: readonly HeroUnit[]): HeroUnit[] =>
  [...heroes].sort(
    (a, b) => getHero(b.heroId).speed - getHero(a.heroId).speed || a.uid - b.uid
  );

// --- VILLAIN TURN ---

/** Opening upkeep is shared by the actual turn and the Burn preview. */
const beforePlayerUpkeep = (player: CombatState['player']) =>
  dropRoundBuffs(expireGuard(tickCloak(player)));

/**
 * Begins a villain turn: guard and last round's buffs fade,
 * Burn and Poison tick (once each),
 * energy refills (plus whatever the reserve kept), new hand.
 */
/** Send the exact sealed card back to the normal card cycle when its spell expires. */
function finishLastingPlay(state: CombatState, play: LastingPlay): CombatState {
  if (play.recycleAtExpiry) return pileFreePlay(state, play.cardId, play.imbues, play.copy);
  return play.consumedAtCast ? state
    : pileThePlayed(stowPlayedImbues(state, play.cardId, play.imbues), play.cardId, play.imbues, play.copy);
}

function syncLastingAfflictionPower(player: Combatant, plays?: readonly LastingPlay[]): Combatant {
  const percent = (plays ?? []).reduce((sum, play) => sum + (getCard(play.cardId).lastingAfflictionDamagePercent ?? 0), 0);
  if (percent === (player.lastingAfflictionDamagePercent ?? 0)) return player;
  const { lastingAfflictionDamagePercent: _expired, ...rest } = player;
  return percent ? { ...rest, lastingAfflictionDamagePercent: percent } : rest;
}

/** Pulse active effects once at turn start, before resolving Wait cards. */
function tickLastingPlays(state: CombatState, report?: ReportLastingPulse): CombatState {
  if (!state.lastingPlays?.length) return state;
  const active = state.lastingPlays.filter(play => play.expiresOnTurn > state.turn);
  const expired = state.lastingPlays.filter(play => play.expiresOnTurn <= state.turn);
  const settled = expired.reduce(finishLastingPlay, { ...state, lastingPlays: active, player: syncLastingAfflictionPower(state.player, active) });
  return active.reduce<CombatState>((current, play) => {
    if (combatOutcome(current) !== 'ongoing') return current;
    const impacts = cardBeats(current, play.cardId, play.plan).states;
    // Curse cards always report their pulse, so the view can send banshees
    // and play their pulse sounds (Cursed Doll, Calamity, Panic).
    const pulseCard = getCard(play.cardId);
    const isCurse = pulseCard.type === 'curse' || pulseCard.effects.some(effect => effect.kind === 'hex');
    if (report && impacts.length && (isCurse || play.cardId === 'cataclysm' || (impacts.length > 1 && hasStaggeredSpellHits(play.cardId)))) report({ cardId: play.cardId, before: current, impacts });
    const pulsed = impacts.at(-1);
    return pulsed ? removeFallen(recordLastingPulse(current, pulsed, play.cardId)) : current;
  }, settled);
}

/** LASTING HISTORY: each pulse gets its own history card, carrying the damage it dealt. */
function recordLastingPulse(before: CombatState, pulsed: CombatState, cardId: CardId): CombatState {
  const card = getCard(cardId);
  const damage = damageDealtToHeroes(before, pulsed);
  // Same rule as card plays: only attacks print "0"; status-only pulses stay clean.
  const showsDamage = damage > 0 || card.effects.some(effect => effect.kind === 'damage');
  const record: CombatHistoryRecord = { turn: pulsed.turn, cost: card.cost, cardId, lastingPulse: true, ...(showsDamage && { damage }) };
  return { ...pulsed, playHistory: appendCombatHistory(pulsed.playHistory, record) };
}

export const startPlayerTurn = (state: CombatState, reportWaitRelease?: ReportWaitRelease, reportLastingPulse?: ReportLastingPulse, openingCount = 0, storyCurioFightOpening = false): CombatState => {
  const { startingEnergy, maxEnergy, cardsPerTurn } = combatantBonuses(state.player);
  const opening = state.turn === 0 && !state.worldCurseContinuation ? state.player.worldCurse : undefined;
  const legacyOpening = state.turn === 0 && !state.worldCurseContinuation && !worldCurseRules(state.pandoraEffect) ? pandoraTrade(state.pandoraEffect) : undefined;
  const trial = state.surviveUntilTurn !== undefined;
  const strained = advanceStrain(refreshArmor(state.player));
  const upkeep = beforePlayerUpkeep(trial ? applyBurn(strained, SUN_TRIAL_BURN) : strained);
  const carry = Math.min(state.player.guard, equipmentValue(state.player.equipment, 'guardCarry'));
  const ready = carry > upkeep.guard ? { ...upkeep, guard: carry } : upkeep;
  // A closing fallback and the next opening share one transition. Don't
  // immediately halve the same Burn twice before the player can act.
  const burnsOnOpen = ready.hp > 0 && ready.statuses.burn > 0 &&
    (trial || state.playerBurnFallbackTurn !== state.turn);
  const trumpet = state.turn === 0 && storyCurioFightOpening && state.player.storyCurioRelics?.includes('muteTrumpet')
    ? STORY_CURIO_RELICS.muteTrumpet : undefined;
  const upkeepPlayer = poisonTick(burnsOnOpen ? tickRosterBurn(ready, state.rosterSiphonBurn) : ready);
  const openingPlayer = trumpet && upkeepPlayer.hp > 0 ? addFixedGuard(upkeepPlayer, trumpet.openingGuard) : upkeepPlayer;
  const curioRushTurn = state.storyCurioRushTurnsOpened === undefined ? undefined : state.storyCurioRushTurnsOpened + 1;
  const openedRaw: CombatState = {
    ...state,
    heroes: state.heroes.map(unit => {
      const refreshed = refreshArmor(unit);
      const reset = refreshed.shockHits ? { ...refreshed, shockHits: 0 } : refreshed;
      if (unit.heroId !== 'sloth') return reset;
      const { inertiaDamageLocked, bracedTemporaryGuard: _braceSpent, ...rest } = reset;
      const opened = { ...rest, inertiaDamageStart: unit.damageTaken,
        inertiaDamageRecord: Math.max(unit.inertiaDamageRecord ?? 0, inertiaDamageLocked ?? 0) };
      const amount = Math.floor((inertiaDamageLocked ?? 0) / 2);
      if (amount <= 0 || unit.hp <= 0 || !passivesOf(unit).includes('adaptiveStoneskin')) return opened;
      const guarded = addFixedGuard(opened, amount);
      return { ...guarded, adaptiveStoneskinGuard: (opened.adaptiveStoneskinGuard ?? 0) + guarded.guard - opened.guard };
    }),
    ...(curioRushTurn !== undefined && { storyCurioRushTurnsOpened: curioRushTurn }),
    ...(burnsOnOpen && { playerBurnTickTurn: state.turn + 1 }),
    ...(state.rosterSiphonBurn && { rosterSiphonBurn: undefined }),
    player: { ...openingPlayer, shockHits: 0, equipmentDetonated: false,
      // Wave restarts are not the first player turn of the encounter.
      ...(state.turn === 0 && storyCurioFightOpening &&
        storyCurioModifierPercent(state.player.storyCurioFight, 'openingTurnDamage') > 0 &&
        { storyCurioOpeningTurn: true as const }) },
    ...(state.trainingDamage && { trainingDamage: closeTrainingDamageRound(state) }),
    energy: Math.min(maxEnergy, state.reserve),
    reserve: 0,
    turn: state.turn + 1,
    ...(state.storyCurioMovementWindow && { storyCurioMovementWindow: 'unarmed' as const }),
    killsThisTurn: 0,
    followUpReady: false,
  };
  const rush = (openedRaw.player.borrowedStats?.rushPerTurn ?? 0) + (curioRushTurn === undefined || openedRaw.player.hp <= 0 ? 0 : storyCurioOpeningRushAmount(openedRaw.player.storyCurioFight, curioRushTurn));
  const opened = flushEquipmentDraw(openFieldGuardTurn(rush ? { ...openedRaw, player: addStatus(openedRaw.player, 'rush', rush) } : openedRaw));
  const { pendingFieldSupply, manaWellEnergy, ...withoutSupply } = opened;
  const refilled = gainEnergy(withoutSupply, startingEnergy + (state.turn === 0 ? equipmentValue(state.player.equipment, 'openingEnergy') : 0) + (opening?.openingEnergy ?? 0) + (legacyOpening?.openingEnergy ?? 0) + (pendingFieldSupply?.energy ?? 0), maxEnergy, startingEnergy);
  // MANA WELL: banked Energy lands on top of the refill, past the usual cap.
  const energized = manaWellEnergy ? gainEnergy(refilled, manaWellEnergy) : refilled;
  const queuedFatigue = energized.player.statuses.fatigue;
  const readyToDraw = queuedFatigue || energized.player.fatigueDrawLoss ? {
    ...energized, player: { ...energized.player, fatigueDrawLoss: 0,
      statuses: { ...energized.player.statuses, fatigue: 0 } },
  } : energized;
  const guaranteed = Array.from({ length: openingCount }).reduce<CombatState>(current => drawOne(current, true), readyToDraw);
  const drawCount = cardsPerTurn + (state.turn === 0 ? equipmentValue(state.player.equipment, 'openingDraw') - equipmentValue(state.player.equipment, 'waitReward') : 0)
    + (opening?.openingDraw ?? 0) + (legacyOpening?.openingDraw ?? 0) + (pendingFieldSupply?.draw ?? 0) - queuedFatigue - (state.legendaryGiftDrawPenalty ?? 0) - (trumpet?.openingDrawPenalty ?? 0);
  const dealt = applyFatigueAll(drawCards(guaranteed, Math.max(0, drawCount - openingCount)));
  return autoPlayScrambled(resolveWaitPlays(tickLastingPlays(dealt, reportLastingPulse), reportWaitRelease));
};

/** Expire temporary buffs before end-of-turn afflictions tick. */
const playerAfterTimedBuffs = (state: Pick<CombatState, 'player' | 'timedBuffs'>) => {
  const player = takeBackBuffs(state.player, state.timedBuffs);
  if (player.turnAccuracy === undefined && !player.storyCurioOpeningTurn) return player;
  const { turnAccuracy: _expired, storyCurioOpeningTurn: _openingTurnExpired, ...rest } = player;
  return rest;
};

/** Whether the current player turn needs its fallback periodic tick. */
const playerBurnFallsBack = (state: Pick<CombatState, 'player' | 'turn' | 'playerBurnTickTurn' | 'surviveUntilTurn'>): boolean =>
  !state.player.legacyCombatSkills && state.surviveUntilTurn === undefined &&
  state.player.hp > 0 && state.player.statuses.burn > 0 && state.playerBurnTickTurn !== state.turn;

/** Equipment adds flat healing once per play, before ordinary scaling. */
function cardHealBase(state: CombatState, card: CardDef, effect: Extract<CardEffect, { kind: 'heal' }>, alreadyHealed = !!state.equipmentResolution?.heal): number {
  const flat = alreadyHealed ? 0 : equipmentValue(state.player.equipment, 'heal');
  return Math.floor((healEffectBase(effect, state.player.maxHp) + flat) * (equipmentSignatureKinds(state, card).includes('mercySeat') ? .8 : 1));
}

const HEAL_PREVIEW_EFFECTS = new Set<CardEffect['kind']>(['heal', 'guard', 'brace', 'protect', 'draw', 'energy', 'cleanse', 'fatigue', 'buff']);

/** Only preview independent heals. Attacks, on-hit heals and random/mixed cards are not simulated. */
function forecastDirectHeal(state: CombatState, card: CardDef, effects: readonly CardEffect[]): number | undefined {
  if (!effects.some(effect => effect.kind === 'heal') || effects.some(effect => !HEAL_PREVIEW_EFFECTS.has(effect.kind))) return;
  let player = state.player;
  let addedFlat = false;
  for (const effect of effects) {
    if (effect.kind !== 'heal') continue;
    player = heal(player, cardHealBase(state, card, effect, addedFlat));
    addedFlat = true;
  }
  return Math.max(0, player.hp - state.player.hp);
}

/** Net HP gained by this independently computable, immediate card if played now. */
export function forecastImmediateHeal(state: CombatState, handIndex: number): number | undefined {
  const cardId = state.hand[handIndex];
  if (!cardId || combatOutcome(state) !== 'ongoing' || playWaits(state, handIndex)) return;
  const card = issuedCard(state, cardId);
  const effects = [...card.effects, ...imbuedEffects(imbuesAt(state, handIndex))];
  if (!effects.some(effect => effect.kind === 'heal') || !canPlayCard(state, handIndex)) return;
  const hpCost = cardHpPayment(getCard(cardId), state.player.maxHp) + (state.equipmentAutomatic ? 0 : equipmentValue(state.player.equipment, 'bloodToll'));
  const player = hpCost > 0 ? loseHp(state.player, hpCost, true) : state.player;
  const gain = forecastDirectHeal({ ...state, player, equipmentResolvingManual: !state.equipmentAutomatic }, card, effects);
  return gain === undefined ? undefined : Math.max(0, player.hp + gain - state.player.hp);
}

/** Independently scheduled healing at next turn's opening, capped by current missing HP.
 * Does not predict enemy actions, random effects or heals contingent on future card plays.
 */
export function forecastNextTurnHeal(state: CombatState): number {
  const nextTurn = state.turn + 1;
  if (combatOutcome(state) !== 'ongoing' || state.player.hp >= state.player.maxHp || state.surviveUntilTurn === nextTurn) return 0;
  let player = state.player;
  const add = (cardId: CardId, imbued: readonly CardEffect[], channelPercent = 0) => {
    const card = channelBoostedCard(issuedCard(state, cardId), channelPercent);
    const gain = forecastDirectHeal({ ...state, player, equipmentResolvingManual: false }, card, [...card.effects, ...imbued]);
    if (gain) player = { ...player, hp: player.hp + gain };
  };
  for (const play of state.lastingPlays ?? []) {
    if (play.expiresOnTurn > nextTurn) add(play.cardId, play.plan.imbued);
  }
  for (const play of state.pendingWaitPlays ?? []) {
    if (play.resolvesOnTurn <= nextTurn) add(play.cardId, play.plan.imbued, channelPercentOf(play, nextTurn));
  }
  return player.hp - state.player.hp;
}

/** HP the player's active Burn will cost before they can act again. */
export function pendingPlayerBurnDamage(state: Pick<CombatState, 'player' | 'timedBuffs' | 'turn' | 'playerBurnTickTurn' | 'surviveUntilTurn'>): number {
  if (state.player.hp <= 0 || state.player.statuses.burn <= 0) return 0;
  // Mirror the turn end and the next opening (round buffs such as
  // Protection drop before the tick), but leave out Hex and enemy hits.
  const ended = endOfTurnUpkeep(afterPlayerTurnAfflictions(playerAfterTimedBuffs(state)));
  if (playerBurnFallsBack(state)) return ended.hp - burnTick(ended).hp;
  const opening = beforePlayerUpkeep(expirePlayerRoundStacks(ended));
  return opening.hp - burnTick(opening).hp;
}

/** Reduce an Energy gain without affecting existing or reserved Energy. */
const gainEnergy = (state: CombatState, amount: number, cap = Infinity, baseRefill = 0): CombatState => {
  if (amount <= 0) return state;
  const penalty = state.player.statuses.strained ?? 0;
  const energyAfter = (gain: number) => Math.min(cap, state.energy + Math.max(0, gain - penalty));
  const energy = energyAfter(amount);
  const bonus = Math.max(0, energy - (baseRefill ? energyAfter(baseRefill) : state.energy));
  const gained = { ...state, energy, ...(bonus > 0 && { bonusEnergyGained: (state.bonusEnergyGained ?? 0) + bonus }) };
  return penalty > 0 && state.player.strainedTurns === undefined ? { ...gained, player: {
    ...state.player, statuses: { ...state.player.statuses, strained: 0 },
  } } : gained;
};

/** Timed Strained affects the next N openings, then expires before the next refill. */
const advanceStrain = (player: Combatant): Combatant => {
  if (player.strainedTurns === undefined) return player;
  if (player.strainedTurns > 0 && player.statuses.strained > 0)
    return { ...player, strainedTurns: player.strainedTurns - 1 };
  return { ...player, strainedTurns: undefined, statuses: { ...player.statuses, strained: 0 } };
};

/** Closes the player turn, including discards, reserve and status upkeep. */
export const finishPlayerTurn = (state: CombatState): CombatState => {
  // Timed buffs ("this turn", "this action") lapse first.
  const lapsed: CombatState = {
    ...state,
    player: playerAfterTimedBuffs(state),
    timedBuffs: [],
  };
  const burnFallback = playerBurnFallsBack(lapsed);
  const player = endOfTurnUpkeep(afterPlayerTurnAfflictions(lapsed.player));
  const iceGolemIsBlocked = lapsed.hand.includes('iceGolem') && openPlacementSlots(lapsed).length === 0;
  return flushEquipmentDraw({
    ...discardHand(lapsed, iceGolemIsBlocked ? cardId => cardId === 'iceGolem' : undefined),
    ...(burnFallback && { playerBurnTickTurn: state.turn, playerBurnFallbackTurn: state.turn }),
    // RESERVE ENERGY: unspent energy fills the reserve slots; the rest is lost.
    energy: 0,
    reserve: pandoraTrade(lapsed.pandoraEffect).noReserve || lapsed.equipmentCounters?.bossNoReserveTurn === lapsed.turn ? 0 : Math.min(lapsed.energy, combatantBonuses(lapsed.player).retainEnergy),
    // MANA WELL: ending the turn on 0 Energy banks extra Energy for the next turn, above the cap.
    manaWellEnergy: lapsed.energy === 0 ? lapsed.player.statuses.manaWell ?? 0 : 0,
    player: burnFallback ? tickRosterBurn(player, state.rosterSiphonBurn) : player,
    ...(burnFallback && state.rosterSiphonBurn && { rosterSiphonBurn: undefined }),
  });
};

/**
 * One beat of the end of a turn: the state right after it, the hero who
 * just made a move (null for upkeep, a hero with no move, and the new
 * turn), and how that move's attacks landed (null if it had none).
 */
export type TurnStep = {
  fieldAction?: 'move' | 'windup' | 'attack' | 'intercept' | 'taunt';
  fieldCastUid?: number;
  fieldWindupUids?: readonly number[];
  waitReleases?: readonly WaitReleaseBeat[];
  lastingPulses?: readonly LastingPulseBeat[];
  /** The enemy whose periodic Burn just resolved. */
  burnUpkeepUid?: number;
  heavenVolley?: HeavenVolley;
  skyChargeBeat?: -1 | 0 | 1 | 2;
  rioAirCue?: RioAirCue;
  rioAttackHit?: true;
  tyrellAttackHit?: 0 | 1;
  tyrellAdvance?: true;
  stormBeat?: number;
  bowlingRollBeat?: 'tuck' | 'roll' | 'impact';
  colossusChargeBeat?: 'advance' | 'impact';
  judgmentBeat?: number;
  actorUid: number | null;
  attackType: HeroAttackType | null;
  /** The move just made (null when `actorUid` is). */
  move: HeroMove | null;
  state: CombatState;
};

const simulatedDamage = (before: Combatant, after: Combatant) => before.trainingImmortal
  ? { simulatedDamage: Math.max(0, after.damageTaken - before.damageTaken) }
  : {};

/** Resolve one beat per gate so guard, dodge and HP land with the projectiles. */
const heavenVolleySteps = (state: CombatState, actor: HeroUnit, forecast: boolean, apostles = false): TurnStep[] => {
  const gate = apostles ? state.apostlesGate : state.heavenGates;
  if (!gate) return [];
  const { seed } = gate;
  const remaining = apostles ? state.apostlesGate?.remaining ?? 0 : HEAVEN_GATES_PROJECTILE_COUNT;
  const count = apostles ? APOSTLES_SPEARS_PER_VOLLEY : HEAVEN_GATES_PROJECTILE_COUNT;
  const volley = (index: number): HeavenVolley => ({
    seed, index, ...(apostles && { sealOffset: APOSTLES_GATE_COUNT - remaining }),
  });
  const { heavenGates, apostlesGate, ...withoutGates } = state;
  let current: CombatState = apostles ? state : { ...withoutGates, ...(apostlesGate && { apostlesGate }) };
  const steps: TurnStep[] = [{ actorUid: actor.uid, attackType: null, move: null,
    heavenVolley: volley(-1), state: current }];
  const defense = { invincible: false, bleedHits: 0 };
  for (let index = 0; index < count; index++) {
    if (current.player.hp > 0 && (!apostles || !isCloaked(current.player))) {
      const [roll, rng] = apostles ? [0, current.rng] : nextInt(current.rng, HEAVEN_GATES_MAX_DAMAGE - HEAVEN_GATES_MIN_DAMAGE + 1);
      const damage = apostles ? APOSTLES_SPEAR_DAMAGE : forecast ? HEAVEN_GATES_MAX_DAMAGE : HEAVEN_GATES_MIN_DAMAGE + roll;
      current = heroShoots({ ...current, rng }, actor,
        { kind: 'attack', type: 'magic', amount: damage, hits: 1 }, defense, forecast,
        { amount: damage, burn: apostles ? 0 : HEAVEN_GATES_BURN_PER_HIT });
    }
    if (!apostles && index === count - 1 && actor.heroId === 'archangelMikhael' && actor.phase !== 2) {
      current = updateHeroes(current, [actor.uid], unit => ({ ...unit, moveIndex: 0 }));
    }
    if (apostles && index === count - 1) {
      const { apostlesGate: fired, ...settled } = current;
      current = fired && remaining > count ? { ...settled, apostlesGate: { ...fired, remaining: remaining - count } } : settled;
    }
    if (!forecast && index === count - 1) current = {
      ...current, playHistory: appendCombatHistory(current.playHistory, {
        heroId: actor.heroId, turn: current.turn, attackName: apostles ? APOSTLES_GATE_NAME : HEAVEN_GATES_NAME, attackType: 'magic',
        ...(!apostles && { element: HEAVEN_GATES_ELEMENT }),
        hpLost: state.player.hp - current.player.hp, guardLost: state.player.guard - current.player.guard,
        ...simulatedDamage(state.player, current.player),
      }),
    };
    steps.push({ actorUid: actor.uid, attackType: 'magic', move: null,
      heavenVolley: volley(index), state: current });
  }
  return steps;
};

/** How a hero's planned move attacks from where it stands, if it does. */
const plannedAttackType = (
  unit: HeroUnit,
  planned: PlannedMove | null
): HeroAttackType | null => {
  if (planned?.move.effects.some(effect => effect.kind === 'inertiaShatter')) return 'melee';
  const attack = planned?.move.effects.find(
    (effect) => effect.kind === 'attack'
  );
  return attack?.kind === 'attack' ? heroAttackOf(unit, attack).type : null;
};

/** Resolve the held star and temporary burning line through the normal damage engine. */
function fallingTaxiarchStar(state: CombatState, uid: number, forecast: boolean): TurnStep | undefined {
  const actor = state.heroes.find(unit => unit.uid === uid);
  if (!actor?.taxiarch) return undefined;
  const halo = actor.taxiarch;
  const line = taxiarchPlayerLine(state);
  if (halo.star && state.turn >= halo.star.readyTurn) {
    const { star, ...rest } = halo;
    const cleared = updateHeroes({ ...state, heroes: state.heroes.filter(unit => unit.taxiarchStar?.ownerUid !== uid) }, [uid], unit =>
      ({ ...unit, taxiarch: { ...rest, scorched: { row: star.row, endsOnTurn: state.turn + 2 } } }));
    const attack = FALLING_STAR.effects[0];
    const landed = line === star.row && attack?.kind === 'attack'
      ? heroShoots(cleared, actor, attack, { invincible: false, bleedHits: 0 }, forecast) : cleared;
    return { actorUid: uid, attackType: 'magic', move: FALLING_STAR, state: landed };
  }
  if (!halo.scorched || state.turn > halo.scorched.endsOnTurn || line !== halo.scorched.row) return undefined;
  const player = applyBurn(state.player, 4);
  return { actorUid: uid, attackType: null, move: { name: 'Burning Ground', effects: [] }, state: { ...state, player } };
}

/** A hero's Poison tick before an action, as a separate beat. */
const poisonStep = (state: CombatState, uid: number): TurnStep | null => {
  const unit = state.heroes.find((hero) => hero.uid === uid);
  if (!unit || unit.statuses.poison <= 0) return null;
  const next = removeFallen(updateHeroes(state, [uid], hero => poisonTick(hero, state.player)));
  return { actorUid: null, attackType: null, move: null, state: next };
};

/**
 * A hero's periodic Burn tick, shown as its own beat.
 */
const burnStep = (state: CombatState, uid: number): TurnStep | null => {
  const unit = state.heroes.find((hero) => hero.uid === uid);
  if (!unit || unit.statuses.burn <= 0) return null;
  const next = removeFallen(updateHeroes(state, [uid], hero => burnTick(hero, state.player)));
  return { burnUpkeepUid: uid, actorUid: null, attackType: null, move: null, state: next };
};

const applyMalaise = <T extends Combatant>(unit: T): T =>
  addStatus(unit, 'malaise', MALAISE_TURNS);

const expireStackedBuffs = <T extends Combatant>(unit: T, countProtection = true): T => {
  const next = tickStackingBuffs(unit, countProtection);
  return tierIVExpires(unit, countProtection) ? applyMalaise(next) : next;
};

/** Resolve tile entries before opening the next player turn. */
function enterTrapsAfterAdvance(state: CombatState, hold?: ReadonlySet<number>): CombatState {
  const advanced = { ...state, heroes: moveAroundFieldObjects(state, heroes => advanceHeroes(heroes, hold)) };
  const triggered = triggerEnteredTraps(state, advanced);
  return triggered === advanced ? advanced : removeFallen(triggered);
}

/**
 * Age the player's stacked buffs at the normal round boundary. Reflex clears, and
 * the villain's Invincible (Hexagonal Matrix) loses 1 stack, on top of any attacks it blocked.
 */
const expirePlayerRoundStacks = (player: CombatState['player']) =>
  expireStackedBuffs({ ...player, statuses: { ...player.statuses, reflex: 0, invincible: Math.max(0, player.statuses.invincible - 1) } });

/** Open the next round after enemy actions, including a wave that ended in upkeep. */
export function openPlayerRound(state: CombatState, reportWaitRelease?: ReportWaitRelease, reportLastingPulse?: ReportLastingPulse): CombatState {
  return startPlayerTurn({
    ...state,
    player: expirePlayerRoundStacks(state.player.parryDecay ? decayParry(state.player) : state.player),
    heroes: state.heroes.map(unit => expireStackedBuffs(unit, false)),
  }, reportWaitRelease, reportLastingPulse);
}

/** Give skipped turns and late Burn one tick, but never a second one. */
const endEnemyBurnSteps = (state: CombatState, alreadyTicked: ReadonlySet<number>): TurnStep[] => {
  if (state.player.legacyCombatSkills) return [];
  let current = state;
  const steps: TurnStep[] = [];
  for (const { uid } of state.heroes) {
    if (alreadyTicked.has(uid)) continue;
    const step = burnStep(current, uid);
    if (!step) continue;
    steps.push(step);
    current = step.state;
    if (combatOutcome(current) !== 'ongoing') break;
  }
  return steps;
};

/** Only an upcoming enemy action can put Hex damage in the health forecast. */
export const pendingPlayerHexDamage = (state: CombatState): number => forecastEnemyDamage(state).hex;

function interceptThreatsFor(state: CombatState): HeroUnit[] {
  return state.heroes.filter(hero => {
    if (hero.inReserve || isDefeated(hero)) return false;
    const planned = plannedHeroMove(hero, state.heroes, state.fieldObjects, state);
    return planned?.fieldTargetUid === undefined && !!planned?.move.effects.some(effect =>
      effect.kind === 'attack' && (effect.type === 'magic' ||
        (effect.type === 'range' && !interceptingFieldObject(state, hero))));
  });
}

function tauntTargetsFor(state: CombatState, object: FieldObject): Set<number> {
  return new Set(state.heroes.filter(unit => {
    if (unit.summonTaunt || !inSummonTauntReach(unit, object)) return false;
    const plan = plannedHeroMoveInFormation(unit, state.heroes);
    if (plan?.move.effects.some(effect => effect.kind === 'attack' && effect.type !== 'melee')) return false;
    return !!(plan?.move.effects.some(effect => effect.kind === 'attack' && effect.type === 'melee') ||
      plannedHeroMoveInFormation({ ...unit, row: 'front' }, state.heroes)?.move.effects.some(effect => effect.kind === 'attack' && effect.type === 'melee'));
  }).map(unit => unit.uid));
}

function applySummonTaunt(state: CombatState, uid: number, targets: ReadonlySet<number>): CombatState {
  if (!targets.size) return state;
  return { ...state, heroes: state.heroes.map(unit => targets.has(unit.uid)
    ? { ...unit, summonTaunt: { sourceUid: uid, turns: 3 } } : unit) };
}

/** The Ice Golem can protect the player as soon as Wait releases it onto the board. */
function placeWithSummonOpening(
  state: CombatState, effect: Parameters<typeof placeFieldObjects>[1], slots: readonly number[],
): CombatState {
  const placed = placeFieldObjects(state, effect, slots);
  if (placed === state || effect.object !== 'iceGolem' || state.player.legacyIceSummonDurability) return placed;
  const golem = placed.fieldObjects?.find(object => object.kind === 'iceGolem' && object.uid >= state.nextUid);
  if (!golem?.hp) return placed;
  if (!activeGolemInterceptor(placed) && interceptThreatsFor(placed).some(hero => fieldObjectInShotPath(golem, hero)))
    return activateGolemIntercept(placed, golem.uid);
  return applySummonTaunt(placed, golem.uid, tauntTargetsFor(placed, golem));
}

const prepareSummonTurn = (state: CombatState) => {
  // 1. DISCARD THE HAND (HOLD CARDS STAY), THE VILLAIN'S UPKEEP, AND THE HEROES' GUARD FROM LAST ROUND FADES
  const closed: CombatState = {
    ...finishPlayerTurn(state),
    // The player has just finished their window to attack timed hero Protection.
    heroes: state.heroes.map((unit) => {
      const rooted = unit.heroId === 'thornpodBombard' && unit.hp > 0 && !unit.inReserve ? heal(unit, BOMBARD_ROOTED_HEAL) : unit;
      const uncloaked = tickCloak(rooted.heroId === 'sloth' ? { ...rooted, inertiaDamageLocked: inertiaTurnLoss(rooted) } : rooted);
      const { yulaelParryTurns, yulaelStepDodgeTurns, ...other } = uncloaked;
      const parryTicked = yulaelParryTurns || yulaelStepDodgeTurns ? { ...other,
        ...((yulaelParryTurns ?? 0) > 1 && { yulaelParryTurns: yulaelParryTurns! - 1 }),
        ...((yulaelStepDodgeTurns ?? 0) > 1 && { yulaelStepDodgeTurns: yulaelStepDodgeTurns! - 1 }),
      } : uncloaked;
      const refreshed = parryTicked.shockHits ? { ...parryTicked, shockHits: 0 } : parryTicked;
      const guardReady = settleTemporaryGuard(refreshed);
      const guarded = keepsComboGuard(unit) ? guardReady : expireGuard(guardReady);
      if (state.waveArrival) return guarded;
      const { stoneSleep, ...rest } = dropRoundBuffs(tickProtection(guarded));
      const active = stoneSleep && rest.hp > 0 ? {
        ...addFixedGuard(rest, Math.round(rest.hp * (stoneSleep.currentHpFraction ?? stoneSleep.maxHpFraction))),
        ...(stoneSleep.remaining > 1 && { stoneSleep: { ...stoneSleep, remaining: stoneSleep.remaining - 1 } }),
      } : rest;
      const focused = active.yulaelFocusTurns === 2 ? { ...active, yulaelFocusTurns: 1 as const } : active;
      return unit.statuses.protection === TIERED_MAX_TIER && !focused.statuses.protection
        ? applyMalaise(focused) : focused;
    }),
  };
  const canAct = !isDefeated(closed.player);
  const moved = canAct ? advanceFieldGolems(closed) : closed;
  const candidates = canAct && !state.waveArrival && !moved.player.legacyIceSummonDurability && !activeGolemInterceptor(moved)
    ? moved.fieldObjects?.filter(canActivateGolemIntercept) : undefined;
  const interceptThreats = candidates?.length ? interceptThreatsFor(moved) : [];
  const readyInterceptor = candidates?.find(object => interceptThreats.some(hero => fieldObjectInShotPath(object, hero)));
  // A separate seeded roll avoids changing subsequent shot and damage rolls.
  const caster = readyInterceptor &&
    nextFloat(hashSeed(`${moved.rng}:${moved.turn}:${readyInterceptor.uid}:intercept`))[0] < 0.5
      ? readyInterceptor : undefined;
  const taunt = canAct && !state.waveArrival && !moved.player.legacyIceSummonDurability ?
    moved.fieldObjects?.flatMap(object => {
      if (!isFrostSummon(object.kind) || !object.hp || object.hitsRemaining <= 1 || object.uid === caster?.uid) return [];
      const targets = tauntTargetsFor(moved, object);
      return targets.size ? [{ uid: object.uid, targets }] : [];
    })[0] : undefined;
  return { closed, canAct, moved, caster, taunt };
};

export function plannedSummonSkills(state: CombatState) {
  if (state.waveArrival || !state.fieldObjects?.some(object => canActivateGolemIntercept(object) || isFrostSummon(object.kind)) || combatOutcome(state) !== 'ongoing') return undefined;
  const { caster, taunt } = prepareSummonTurn(state);
  return { interceptUid: caster?.uid, tauntUid: taunt?.uid };
}

/** The summon that will cast Intercept if the player ends the turn now. */
export const plannedInterceptUid = (state: CombatState) => plannedSummonSkills(state)?.interceptUid;

/**
 * Ends the villain's turn, beat by beat, so the view can play the
 * heroes' attacks one at a time. The last step is the final state.
 * Empty when the fight is already over.
 */
const resolveTurnSteps = (raw: CombatState, forecast = false): TurnStep[] => {
  const state = raw.ambushStrike ? yieldAmbushHand(raw) : raw;
  if (combatOutcome(state) !== 'ongoing') return [];

  const { closed, canAct, moved, caster, taunt } = prepareSummonTurn(state);
  const cast = caster ? activateGolemIntercept(moved, caster.uid) : moved;
  const taunted = taunt ? applySummonTaunt(cast, taunt.uid, taunt.targets) : cast;
  const actedUids = [caster?.uid, taunt?.uid].filter((uid): uid is number => uid !== undefined);
  const attacked = canAct ? attackWithFieldGolems(taunted, actedUids) : taunted;
  const settled = attacked === taunted ? taunted : removeFallen(attacked);
  const ticked = canAct ? tickFieldTriggers(settled) : settled;
  const afterSummons = ticked.fieldExplosions !== settled.fieldExplosions ? removeFallen(ticked) : ticked;
  // End the enemy's Parry window only after the villain's summons finish attacking.
  const discarded = state.player.parryDecay
    ? { ...afterSummons, heroes: afterSummons.heroes.map(unit => unit.inReserve ? unit : decayParry(unit)) }
    : afterSummons;
  const steps: TurnStep[] = [];
  if (moved !== closed) steps.push({ actorUid: null, attackType: null, move: null, fieldAction: 'move', state: moved });
  if (caster) steps.push({ actorUid: null, attackType: null, move: { name: 'Intercept', effects: [] },
    fieldAction: 'intercept', fieldCastUid: caster.uid, state: cast });
  if (taunt) steps.push({ actorUid: null, attackType: null, move: { name: 'Taunt', effects: [] },
    fieldAction: 'taunt', fieldCastUid: taunt.uid, state: taunted });
  if (attacked !== taunted) {
    const fieldWindupUids = attacked.fieldExplosions?.filter(event => event.kind === 'iceGolem' && event.turn === cast.turn).map(event => event.uid) ?? [];
    steps.push({ actorUid: null, attackType: null, move: null, fieldAction: 'windup', fieldWindupUids, state: taunted });
    steps.push({ actorUid: null, attackType: null, move: null, fieldAction: 'attack', state: settled });
  }
  steps.push({ actorUid: null, attackType: null, move: null, state: discarded });
  if (combatOutcome(discarded) !== 'ongoing') return steps;
  // Capture pre-impact states for playback without changing the turn's final rules or history.
  const waitReleases: WaitReleaseBeat[] = [];
  const lastingPulses: LastingPulseBeat[] = [];
  const reportLastingPulse = forecast ? undefined : (beat: LastingPulseBeat) => { lastingPulses.push(beat); };
  const reportWaitRelease = forecast ? undefined : (beat: WaitReleaseBeat) => { waitReleases.push(beat); };
  const burnedHeroes = new Set<number>();
  if (state.waveArrival) {
    const ticks = endEnemyBurnSteps(discarded, burnedHeroes);
    steps.push(...ticks);
    const after = ticks.at(-1)?.state ?? discarded;
    if (combatOutcome(after) !== 'ongoing') return steps;
    const advanced = enterTrapsAfterAdvance(after);
    const opened = combatOutcome(advanced) === 'ongoing' ? startPlayerTurn({
      ...advanced,
      waveArrival: false,
      player: advanced.player.parryDecay ? decayParry(advanced.player) : advanced.player,
    }, reportWaitRelease, reportLastingPulse) : advanced;
    steps.push({ actorUid: null, attackType: null, move: null, state: opened,
      ...(waitReleases.length > 0 && { waitReleases }),
      ...(lastingPulses.length > 0 && { lastingPulses }),
    });
    return steps;
  }

  // 2. THE HORDE ACTS, FASTEST FIRST, EACH HERO ALL ITS ACTIONS IN A
  //    ROW (imperative: each step builds on the last, and fallen heroes
  //    or a fallen villain end it early)
  let current = discarded;
  const kemor = current.heroes.find(unit => unit.hp > 0 && passivesOf(unit).includes('hellsDomain'));
  if (kemor) {
    const burn = nextHellsDomainBurn(kemor.hellsDomainBurn);
    current = updateHeroes({ ...current, player: applyBurn(current.player, burn, kemor) }, [kemor.uid],
      unit => ({ ...unit, hellsDomainBurn: burn }));
    steps.push({ actorUid: null, attackType: null, move: { name: HELLS_DOMAIN, effects: [] }, state: current });
    if (combatOutcome(current) !== 'ongoing') return steps;
  }
  const holdFormation = new Set<number>();
  for (const { uid, heroId } of heroTurnOrder(discarded.heroes.filter(hero => !hero.taxiarchStar && !isObstacle(hero)))) {
    if (heroId === 'kemor' && current.heroes.some(unit => unit.uid === uid && unit.ruthlessSun === 3)) {
      const over = current.heroes.find(unit => unit.uid === uid);
      // Resume his normal footprint in the Midline if the player never closed the gap.
      if (over?.row === 'horizon') {
        current = { ...current, heroes: moveAroundFieldObjects(current, field => advanceHeroBy(field, over, 1)) };
      }
      current = updateHeroes(current, [uid], unit => ({
        ...unit, ruthlessSun: 4, ruthlessSunWardRemaining: 0,
      }));
    }
    if (heroId === YULAEL_BOSS_ID && current.heroes.some(unit => unit.uid === uid && unit.yulaelFocusTurns === 1)) {
      current = cleanseHeroes(current, [uid], YULAEL_CONCENTRATE_CLEANSE);
      steps.push({ actorUid: null, attackType: null, move: { name: 'Concentrate Power: Cleanse 3', effects: [] }, state: current });
    }
    const recovering = current.heroes.find(unit => unit.uid === uid && unit.hp > 0 && unit.artusRecovery);
    if (recovering) {
      current = updateHeroes(current, [uid], unit => ({ ...heal(unit, artusRecoveryHeal(unit)),
        artusRecovery: (unit.artusRecovery ?? 1) > 1 ? unit.artusRecovery! - 1 : undefined,
      }));
      steps.push({ actorUid: null, attackType: null, move: null, state: current });
    }
    const halted = current.heroes.find(unit => unit.uid === uid);
    const stunned = (halted?.stunTurns ?? 0) > 0;
    if (stunned || (halted?.frozenTurns ?? 0) > 0) {
      const burn = burnStep(current, uid);
      if (burn) { burnedHeroes.add(uid); steps.push(burn); current = burn.state; }
      if (combatOutcome(current) !== 'ongoing') return steps;
      const poison = poisonStep(current, uid);
      if (poison) { steps.push(poison); current = poison.state; }
      if (combatOutcome(current) !== 'ongoing') return steps;
      current = updateHeroes(current, [uid], unit => {
        const { stunTurns, inertiaReady, bowlingReady: _bowlingReady, colossusChargeReady: _colossusChargeReady, stagClampReady: _stagClampReady, ...rest } = endOfTurnUpkeep(unit, current.player.legacyRushNightshade);
        return {
          ...rest,
          ...(unit.frozenTurns && { frozenTurns: unit.frozenTurns - 1 }),
          ...(unit.rioSkiesCast && { rioSkiesCast: rioLightningAfterTurn(unit, current.turn, 'skies') }),
          ...(unit.rioLingeringLightning && unit.rioTwinLightning && { rioTwinLightning: rioLightningAfterTurn(unit, current.turn) }),
          ...(stunTurns && stunTurns > 1 && { stunTurns: stunTurns - 1 }),
          ...(unit.yulaelFocusTurns === 1 && { yulaelFocusTurns: undefined, yulaelCombo: { recent: 'sky' as const } }),
          ...(inertiaReady && (stunned ? { moveIndex: unit.moveIndex + 1 } : { inertiaReady })),
        };
      });
      holdFormation.add(uid);
      steps.push({ actorUid: uid, attackType: null, move: { name: stunned ? 'Stunned' : 'Frozen', effects: [] }, state: current });
      continue;
    }
    const star = fallingTaxiarchStar(current, uid, forecast);
    if (star) {
      steps.push(star);
      current = star.state;
      if (combatOutcome(current) !== 'ongoing') return steps;
    }
    const legacyActions = actionsOf({ heroId, ...(halted?.yulaelFocusTurns === 1 && { yulaelFocusTurns: 1 as const }) });
    const blessed = updateHeroes(current, [uid], unit => unit.hp < unit.maxHp ? taxiarchBlessing(unit) : unit);
    if (blessed !== current && blessed.heroes.some((hero, index) => hero.hp !== current.heroes[index]?.hp)) {
      current = blessed;
      steps.push({ actorUid: uid, attackType: null, move: { name: 'Blessing of Light', effects: [] }, state: current });
    }
    // Burn resolves before the first action, once even for Vigor.
    const burned = burnStep(current, uid);
    if (burned) {
      burnedHeroes.add(uid);
      steps.push(burned);
      current = burned.state;
      if (combatOutcome(current) !== 'ongoing') return steps;
      // A unit killed by Burn never gets an action or an end-of-action volley.
      if (!current.heroes.some(unit => unit.uid === uid && unit.hp > 0)) continue;
    }
    const afterBurn = current.heroes.find(unit => unit.uid === uid);
    const ordinaryActions = afterBurn?.yulaelLastStand ? actionsOf(afterBurn) : legacyActions;
    const actions = afterBurn ? withReveredSovereignActions(ordinaryActions, afterBurn, current.heroes, current.turn) : ordinaryActions;
    for (let action = 1; action <= actions; action += 1) {
      const poisoned = poisonStep(current, uid);
      if (poisoned) {
        steps.push(poisoned);
        current = poisoned.state;
        if (combatOutcome(current) !== 'ongoing') return steps;
      }
      const actor = current.heroes.find((unit) => unit.uid === uid);
      if (!actor) break;
      const artusContext = actor.artusSupport && state.player.statuses.pin > current.player.statuses.pin ? { ...current, player: state.player } : current;
      const planned = plannedHeroMove(actor, current.heroes, current.fieldObjects, artusContext);
      const hasMove = planned !== null;
      // Out of moves early, or flying up: this is its last action
      // (upkeep runs now).
      const isLast = action === actions || !hasMove || endsHeroActions(planned.move, actor);
      const executionMiss = planned?.move === ARTUS_EXECUTION && (actor.row !== 'front' || rosterVillainLine(current) !== 0);
      const attackType = executionMiss ? null : planned?.fieldTargetUid !== undefined ? 'melee' : plannedAttackType(actor, planned);
      const skyCharge = planned?.move.name === MIKHAEL_SKY_CHARGE;
      const taxiarchStorm = !!actor.taxiarch && planned?.move.name === TAXIARCH_STORM;
      const rapture = planned?.move.name === MIKHAEL_FINAL_JUDGMENT;
      const judgment = rapture && attackType !== null;
      const impacts: CombatState[] = [];
      const tyrellDouble = heroId === TYRELL_ID && planned?.move.name === TYRELL_MOVES.doubleSwing;
      const tyrellClosing = isTyrellClosingAttack(heroId, planned?.move.name);
      const rioSkies = planned?.move.name === RIO_TWIN_SKIES;
      const rioLightning = planned?.move.name === RIO_TWIN_LIGHTNING;
      const rioBeats: { state: CombatState; cue?: RioAirCue }[] = [];
      let beforeRetreat: CombatState | undefined;
      let afterComboAdvance: CombatState | undefined;
      const bowling = planned?.move.bowlingCombo === 'followUp' && !forecast;
      const colossusCharge = planned?.move.colossusCombo === 'followUp' && !forecast;
      const acted = heroActs(current, uid, isLast, forecast, planned,
        (skyCharge || judgment || taxiarchStorm || tyrellDouble) && !forecast ? beat => impacts.push(beat) : undefined,
        beat => { beforeRetreat = beat; },
        bowling || colossusCharge || tyrellClosing ? beat => { afterComboAdvance = beat; } : undefined,
        !forecast && (rioSkies || (rioLightning && actor.rioMidlinePhase) || (rioLightningCanFire(actor) && attackType && planned?.fieldTargetUid === undefined))
          ? (state, cue) => rioBeats.push({ state, ...(cue && { cue }) }) : undefined);
      // A combo setup (Pin Set, Inertia Shatter) holds its line so the follow-up Charge has room.
      const setsUpCombo = planned?.move.bowlingCombo === 'setup';
      // Upkeep consumes Pin 1, but the last automatic step is still part of that pinned turn.
      const pinnedForAdvance = state.player.pinHoldsFormation && isLast && isPinned(actor);
      if (setsUpCombo || beforeRetreat || pinnedForAdvance || ((heroId === 'rogue' || heroId === 'frostTrapper') &&
          planned?.move.effects.some(effect => effect.kind === 'advanceSelf') &&
          actor.row !== acted.heroes.find(unit => unit.uid === uid)?.row)) holdFormation.add(uid);
      if (acted !== current) {
        const next = !forecast && planned && attackType ? {
          ...acted,
          playHistory: appendCombatHistory(acted.playHistory, {
            heroId, turn: current.turn, attackName: planned.move.name, attackType,
            ...(planned.move.element && { element: planned.move.element }),
            hpLost: Math.max(0, current.player.hp - acted.player.hp),
            ...simulatedDamage(current.player, acted.player),
            guardLost: Math.max(0, current.player.guard - acted.player.guard),
          }),
        } : acted;
        // One planned move, one history entry, three independently timed contacts.
        if (colossusCharge && planned && afterComboAdvance) {
          steps.push(
            { actorUid: uid, attackType: null, move: planned.move, colossusChargeBeat: 'advance', state: afterComboAdvance },
            { actorUid: uid, attackType, move: planned.move, colossusChargeBeat: 'impact', state: next },
          );
        } else if (bowling && planned && afterComboAdvance) {
          steps.push(
            { actorUid: uid, attackType: null, move: null, bowlingRollBeat: 'tuck', state: current },
            { actorUid: uid, attackType: null, move: null, bowlingRollBeat: 'roll', state: afterComboAdvance },
            { actorUid: uid, attackType, move: planned.move, bowlingRollBeat: 'impact', state: next },
          );
        } else if (tyrellDouble && !forecast && planned && impacts.length) {
          impacts.forEach((state, index) => steps.push({ actorUid: uid, attackType, move: planned.move,
            tyrellAttackHit: index === 0 ? 0 : 1, state }));
          steps.push({ actorUid: null, attackType: null, move: null, state: next });
        } else if (tyrellClosing && !forecast && planned && afterComboAdvance &&
            afterComboAdvance.heroes.some(unit => unit.uid === uid && unit.row !== actor.row)) {
          steps.push(
            { actorUid: uid, attackType: null, move: planned.move, tyrellAdvance: true, state: afterComboAdvance },
            { actorUid: uid, attackType, move: planned.move, state: next },
          );
        } else if (rioLightning && !forecast && planned) {
          rioBeats.forEach(beat => steps.push({ actorUid: uid, attackType: null, move: planned.move,
            rioAirCue: { kind: 'lightning-reposition' }, state: beat.state }));
          steps.push({ actorUid: uid, attackType: null, move: planned.move, rioAirCue: { kind: 'lightning-open' }, state: next });
        } else if (!forecast && planned && (rioSkies || rioBeats.length)) {
          if (rioSkies) steps.push({ actorUid: uid, attackType: null, move: planned.move, rioAirCue: { kind: 'skies-open' }, state: current });
          rioBeats.forEach(({ state, cue }) => {
            steps.push({ actorUid: uid, attackType: cue ? null : attackType, move: planned.move,
              ...(cue ? { rioAirCue: cue } : { rioAttackHit: true }),
              state });
          });
          // Keep from folding action upkeep (landing, circle expiration, and any
          // separate upkeep damage) into the final hit or bolt animation.
          if (rioBeats.length) steps.push({ actorUid: null, attackType: null, move: null, state: next });
          else steps.push({ actorUid: uid, attackType, move: planned.move, state: next });
        } else if (skyCharge && !forecast && planned) {
          steps.push(
            { actorUid: uid, attackType: null, move: planned.move, skyChargeBeat: -1, state: current },
            { actorUid: uid, attackType, move: planned.move, skyChargeBeat: 0, state: impacts.length === 3 ? impacts[0]! : current },
            { actorUid: uid, attackType, move: planned.move, skyChargeBeat: 1, state: impacts.length === 3 ? impacts[1]! : current },
            { actorUid: uid, attackType, move: planned.move, skyChargeBeat: 2, state: next },
          );
        } else if (taxiarchStorm && !forecast && planned && impacts.length > 0) {
          impacts.forEach((impact, index) => steps.push({ actorUid: uid, attackType, move: planned.move,
            stormBeat: index, state: index === impacts.length - 1 ? next : impact }));
        } else if (rapture && !attackType && !forecast && planned) {
          steps.push({ actorUid: uid, attackType: null, move: planned.move, judgmentBeat: -1, state: next });
        } else if (judgment && !forecast && planned) {
          steps.push(
            { actorUid: uid, attackType: null, move: planned.move, judgmentBeat: MIKHAEL_RAPTURE_STAR_FLARE, state: current },
            { actorUid: uid, attackType: null, move: planned.move, judgmentBeat: MIKHAEL_RAPTURE_SKY_OPEN, state: current },
          );
          const pulses = Math.max(1, Math.min(MIKHAEL_JUDGMENT_PULSES, impacts.length));
          for (let index = 0; index < pulses; index++) steps.push({
            actorUid: uid, attackType, move: planned.move, judgmentBeat: index,
            state: index === pulses - 1 ? next : impacts[index] ?? current,
          });
        } else if (beforeRetreat && !forecast) {
          // Let the attack land before the figure changes lanes on screen.
          steps.push({ actorUid: uid, attackType, move: planned?.move ?? null,
            state: { ...beforeRetreat, player: next.player } },
          { actorUid: null, attackType: null, move: null, state: next });
        } else steps.push({
          actorUid: hasMove ? uid : null,
          attackType,
          move: planned?.move ?? null,
          state: next,
        });
        current = next;
        if (combatOutcome(current) !== 'ongoing') return steps;
      }
      // Only Mikhael's attack action spends seals. Multi-hits count as one attack.
      if (attackType && current.apostlesGate?.actorUid === uid) {
        const owner = current.heroes.find(unit => unit.uid === uid && unit.hp > 0);
        if (owner) {
          const volley = heavenVolleySteps(current, owner, forecast, true);
          steps.push(...volley);
          current = volley.at(-1)?.state ?? current;
          if (combatOutcome(current) !== 'ongoing') return steps;
        }
      }
      if (isLast) {
        const gates = current.heavenGates;
        const owner = gates?.actorUid === uid && current.turn >= gates.firesOnTurn
          ? current.heroes.find(unit => unit.uid === uid && unit.hp > 0) : undefined;
        if (owner) {
          const volley = heavenVolleySteps(current, owner, forecast);
          steps.push(...volley);
          current = volley.at(-1)?.state ?? current;
          if (combatOutcome(current) !== 'ongoing') return steps;
        }
        break;
      }
    }
  }

  const ticks = endEnemyBurnSteps(current, burnedHeroes);
  steps.push(...ticks);
  current = ticks.at(-1)?.state ?? current;
  if (forecast || combatOutcome(current) !== 'ongoing') return steps;

  // 3. HEROES BEHIND THEIR HOME ROW STEP ONE ROW TOWARD IT (MELEE CLOSE
  //    IN, ARCHERS COME IN OFF THE HORIZON), THEN THE NEXT VILLAIN TURN
  // Keep the distance set by enemy displacement through the end of the turn.
  const hadForcedMovement = steps.some((step) =>
    step.move?.effects.some((effect) => effect.kind === 'knockBack' || effect.kind === 'pullPlayer')
  );
  const advanced = hadForcedMovement
    ? current
    : enterTrapsAfterAdvance(current, holdFormation);

  const opened = combatOutcome(advanced) === 'ongoing' ? openPlayerRound(advanced, reportWaitRelease, reportLastingPulse) : advanced;
  steps.push({
    actorUid: null,
    attackType: null,
    move: null,
    state: opened,
    ...(waitReleases.length > 0 && { waitReleases }),
    ...(lastingPulses.length > 0 && { lastingPulses }),
  });
  return steps;
};

/** Split forecast enemy HP loss by whether a real action triggered Hex. */
export function forecastEnemyDamage(state: CombatState) {
  if (state.waveArrival || combatOutcome(state) !== 'ongoing') return { damage: 0, hex: 0 };
  let previous = state.player;
  let damage = 0;
  let hex = 0;
  for (const { actorUid, state: step } of resolveTurnSteps({ ...state, rng: 1 }, true)) {
    if (actorUid !== null) {
      const loss = Math.max(0, previous.hp - step.player.hp);
      const cursed = Math.min(loss, Math.max(0, (step.player.hexDamageTaken ?? 0) - (previous.hexDamageTaken ?? 0)));
      damage += loss - cursed;
      hex += cursed;
    }
    previous = step.player;
  }
  return { damage, hex };
}

/** Estimate total HP lost to enemy actions, including their Hex triggers. */
export function potentialEnemyHpLoss(state: CombatState): number {
  const { damage, hex } = forecastEnemyDamage(state);
  return damage + hex;
}

export function endTurnSteps(state: CombatState): TurnStep[] {
  let previous = state;
  let raw = state.playHistory;
  // Lasting pulses are appended to the engine history; carry each new one into the shown history once.
  const freshPulses = (history: CombatState['playHistory']) => {
    const seen = new Set(raw ?? []);
    return (history ?? []).filter(entry => 'lastingPulse' in entry && !seen.has(entry));
  };
  return resolveTurnSteps(state).map(step => {
    // Wait already records its own outcomes. Replay each visible boundary
    // against the accumulated history so deaths and status gains appear once.
    if (step.waitReleases?.length || step.lastingPulses?.length) {
      const captureImpact = (state: CombatState) => (previous = recordEffects(previous, { ...state, playHistory: previous.playHistory ?? [] }));
      const lastingPulses = step.lastingPulses?.map(pulse => ({ ...pulse, before: captureImpact(pulse.before), impacts: pulse.impacts.map(captureImpact) }));
      const waitReleases = step.waitReleases?.map(beat => {
        const before = recordEffects(previous, { ...beat.state, playHistory: previous.playHistory ?? [] });
        previous = before;
        const impacts = beat.impacts?.map(captureImpact);
        const resolved = captureImpact(beat.resolved);
        return { ...beat, state: before, resolved, ...(impacts && { impacts }) };
      });
      const scramble = step.state.scrambledPlay;
      const cast = scramble?.turn === step.state.turn
        ? step.state.playHistory?.findLast(entry => 'cardId' in entry && entry.turn === scramble.turn && entry.cardId === scramble.cardId)
        : undefined;
      const pulses = freshPulses(step.state.playHistory);
      const history = appendCombatHistory(previous.playHistory, ...pulses, ...(cast ? [cast] : []));
      raw = step.state.playHistory;
      previous = recordEffects(previous, { ...step.state, playHistory: history ?? [] });
      return { ...step, state: previous, ...(waitReleases && { waitReleases }), ...(lastingPulses && { lastingPulses }) };
    }
    const pulses = freshPulses(step.state.playHistory);
    const last = step.state.playHistory !== raw ? step.state.playHistory?.at(-1) : undefined;
    const record = last && !pulses.includes(last) ? last : undefined;
    raw = step.state.playHistory;
    const added = [...pulses, ...(record ? [record] : [])];
    const history = added.length ? appendCombatHistory(previous.playHistory, ...added) : previous.playHistory;
    previous = recordEffects(previous, { ...step.state, ...(history && { playHistory: history }) });
    return { ...step, state: previous };
  });
}

/**
 * AMBUSH: before the heroes' opening strike, your untouched opening hand goes
 * back on top of the draw pile (in order), so the next turn draws it again.
 */
const yieldAmbushHand = (state: CombatState): CombatState => {
  const { ambushStrike: _struck, ...rest } = state;
  return { ...rest, hand: [], drawPile: [...state.hand, ...state.drawPile],
    ...(state.copies && { copies: { ...state.copies, hand: [], draw: [...state.copies.hand, ...state.copies.draw] } }) };
};

/** Ends the villain's turn and plays out the heroes' turn. */
export const endTurn = (state: CombatState): CombatState =>
  endTurnSteps(state).at(-1)?.state ?? state;
