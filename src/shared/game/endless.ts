import { TYRELL_SWORDSMAN_ENDLESS_VERSION } from './tyrell.ts';
import { ARTUS_LEO_WARDS_ENDLESS_VERSION, ARTUS_EARLY_LEO_ENDLESS_VERSION, ARTUS_MIDLINE_ENDLESS_VERSION, ARTUS_SUPPORT_ENDLESS_VERSION } from './artusSupport.ts';
import { ATTACK_SHOCK_ENDLESS_VERSION, MOVEMENT_SHOCK_ENDLESS_VERSION } from './movementShock.ts';
import { PARRY_DECAY_ENDLESS_VERSION } from './parryDecay.ts';
import { LASTING_RECYCLE_ENDLESS_VERSION } from './lastingRecycle.ts';
import { REDUCED_RIO_DIVE_ENDLESS_VERSION } from './rioDive.ts';
import { RIO_TWIN_SKIES_SEALS_ENDLESS_VERSION, RIO_MIDLINE_PHASE_ENDLESS_VERSION, RIO_WATCHTOWER_ENDLESS_VERSION } from './rioAir.ts';
import { UNIFIED_ALOFT_ENDLESS_VERSION } from './unifiedAloft.ts';
import { RIO_THUNDERCRY_ENDLESS_VERSION } from './rioThundercry.ts';
import { LIGHTNING_ASPECT_ENDLESS_VERSION } from './lightningAspect.ts';
import { RIO_AIR_ENDLESS_VERSION, RIO_ALOFT_LIGHTNING_ENDLESS_VERSION, RIO_LINGERING_LIGHTNING_ENDLESS_VERSION } from './rioAir.ts';
import { RIO_DIVE_ENDLESS_VERSION } from './rioDive.ts';
import { GUARD_EXPANSION_ENDLESS_VERSION } from './guardExpansionAvailability.ts';
import { NO_SIEGE_PULL_ENDLESS_VERSION } from './siegePullRules.ts';
import { PAID_MOVES_ENDLESS_VERSION } from '../constants/paidMoves.ts';
import { DOUBLE_DAMAGE_ENDLESS_VERSION } from '../constants/doubleDamageMomentum.ts';
import { KEEPSAKE_ALL_ENDLESS_VERSION } from '../constants/keepsakeAllCards.ts';
import { HELD_CONSUMABLES_ENDLESS_VERSION } from '../constants/heldConsumables.ts';
import { EXPLORE_EVENTS_ENDLESS_VERSION } from '../constants/dailyExploreEvents.ts';
import { DAILY_REST_SITE_ENDLESS_VERSION } from '../constants/dailyRestSite.ts';
import { SINGLE_CELL_UNITS_ENDLESS_VERSION } from '../constants/singleCellUnits.ts';
import { STARTERS_APART_ENDLESS_VERSION } from '../constants/dailyStarterPack.ts';
import { VITAL_POWERS_ENDLESS_VERSION } from '../constants/vitalBoons.ts';
import { CLASS_POOL_OFFER_ENDLESS_VERSION } from '../constants/dailyClassPoolOffer.ts';
import { applyBorrowedPower, claimDailyPandoraPower, beginAreaBattle, createRun, isRunOver, runReducer, type RunAction, type RunState } from './run.ts';
import type { CardId } from './cards.ts';
import type { AreaSite } from './conquestAreas.ts';
import { buildEndlessWaves } from './endlessWaves.ts';
import { stopLocation } from './routeLocation.ts';
import { characterEdit, replayProfileEdits } from './playerBuild.ts';
import { isRunAction } from './run.ts';
import { isRingIndex, withCurrentTraitBoard, type RingProgress } from './character.ts';
import { shopRingIds, type ShopRingId } from './ringShop.ts';
import type { StarterName } from './starters.ts';
import { rollBorrowedPowers, rollDailyPandora } from './borrowedPowers.ts';
import { DRAFT_PANDORA_STAGE, DRAFT_POWER_STAGES, draftPandoraAt, draftPowerAt, draftPowerLiveCopies, type DraftPowerStage, type EndlessDraft } from './endlessDraft.ts';
import { combatantBonuses } from './combatant.ts';
import { drawCards } from './combat.ts';
import { cardOfferBonus } from './rewards.ts';

/** v21: the Daily Run uses the same trait board as the profile and new Story runs. */
export const CURRENT_BOARD_ENDLESS_VERSION = 21;
/** v22: Charge and Back Step cost 1. v20: Siege units no longer pull the villain. v19 introduced run-wide uses. */
/** v23: Double Damage Momentum. v24: Keepsake boosts every Consume 2+ card. v25: potions and food Hold. */
/** v26: Wild Imbue joins the seeded reward pool for newly issued Daily Runs. */
export const WILD_IMBUE_ENDLESS_VERSION = 26;
export const PRE_WILD_IMBUE_ENDLESS_VERSION = HELD_CONSUMABLES_ENDLESS_VERSION;
export { CLASS_POOL_OFFER_ENDLESS_VERSION, STARTERS_APART_ENDLESS_VERSION, VITAL_POWERS_ENDLESS_VERSION };
/** v27: Explore at a Respite can find a Story event from any biome. v28: Rest opens the campfire Rest Site. */
/** v29: every non-boss unit fills a single cell. v30: the class pack sits on top of the 10/20 drafted picks. */
/** v31: Sanctified Flesh and Dune Bulwark join the Borrowed Power pool (Rare+). */
/** v32: every class draft round offers at least one card from the class's deck pool. */
/** v33: the Dodge Roll skill gives Parry per Back Step instead of Invincible. */
export const PARRY_ROLL_ENDLESS_VERSION = 33;
export const CARD_TUNING_ENDLESS_VERSION = 34;
export const SCYTHE_EBB_ENDLESS_VERSION = 35;
export const ANGEL_HEART_TUNING_ENDLESS_VERSION = 36;
export const WHISPERBLADE_TUNING_ENDLESS_VERSION = 37;
export const FOLLOW_UP_TUNING_ENDLESS_VERSION = 38;
export const BASH_LEVELS_ENDLESS_VERSION = 39;
export const THIN_CUT_TUNING_ENDLESS_VERSION = 40;
export const RUSH_NIGHTSHADE_ENDLESS_VERSION = 41;
export const VEILBREAKER_ENDLESS_VERSION = 42;
export const FORTIFY_ENDLESS_VERSION = 43;
export const CAPSTONE_COST_ENDLESS_VERSION = 44;
export { GUARD_EXPANSION_ENDLESS_VERSION };
export const ENDLESS_BATTLE_VERSION = PARRY_DECAY_ENDLESS_VERSION;
export type EndlessBattleVersion = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | typeof NO_SIEGE_PULL_ENDLESS_VERSION | typeof CURRENT_BOARD_ENDLESS_VERSION | typeof PAID_MOVES_ENDLESS_VERSION | typeof DOUBLE_DAMAGE_ENDLESS_VERSION | typeof KEEPSAKE_ALL_ENDLESS_VERSION | typeof HELD_CONSUMABLES_ENDLESS_VERSION | typeof WILD_IMBUE_ENDLESS_VERSION | typeof EXPLORE_EVENTS_ENDLESS_VERSION | typeof DAILY_REST_SITE_ENDLESS_VERSION | typeof SINGLE_CELL_UNITS_ENDLESS_VERSION | typeof STARTERS_APART_ENDLESS_VERSION | typeof VITAL_POWERS_ENDLESS_VERSION | typeof CLASS_POOL_OFFER_ENDLESS_VERSION | typeof PARRY_ROLL_ENDLESS_VERSION | typeof CARD_TUNING_ENDLESS_VERSION | typeof SCYTHE_EBB_ENDLESS_VERSION | typeof ANGEL_HEART_TUNING_ENDLESS_VERSION | typeof WHISPERBLADE_TUNING_ENDLESS_VERSION | typeof FOLLOW_UP_TUNING_ENDLESS_VERSION | typeof BASH_LEVELS_ENDLESS_VERSION | typeof THIN_CUT_TUNING_ENDLESS_VERSION | typeof RUSH_NIGHTSHADE_ENDLESS_VERSION | typeof VEILBREAKER_ENDLESS_VERSION | typeof FORTIFY_ENDLESS_VERSION | typeof CAPSTONE_COST_ENDLESS_VERSION | typeof GUARD_EXPANSION_ENDLESS_VERSION | typeof RIO_DIVE_ENDLESS_VERSION | typeof RIO_AIR_ENDLESS_VERSION | typeof RIO_ALOFT_LIGHTNING_ENDLESS_VERSION | typeof LIGHTNING_ASPECT_ENDLESS_VERSION | typeof RIO_THUNDERCRY_ENDLESS_VERSION | typeof RIO_LINGERING_LIGHTNING_ENDLESS_VERSION | typeof UNIFIED_ALOFT_ENDLESS_VERSION | typeof RIO_WATCHTOWER_ENDLESS_VERSION | typeof REDUCED_RIO_DIVE_ENDLESS_VERSION | typeof RIO_MIDLINE_PHASE_ENDLESS_VERSION | typeof RIO_TWIN_SKIES_SEALS_ENDLESS_VERSION | typeof ARTUS_SUPPORT_ENDLESS_VERSION | typeof TYRELL_SWORDSMAN_ENDLESS_VERSION | typeof ARTUS_MIDLINE_ENDLESS_VERSION | typeof ARTUS_EARLY_LEO_ENDLESS_VERSION | typeof ARTUS_LEO_WARDS_ENDLESS_VERSION | typeof ATTACK_SHOCK_ENDLESS_VERSION | typeof ENDLESS_BATTLE_VERSION;

/** Accept every saved Endless version without upgrading an active run. */
export function isEndlessBattleVersion(value: unknown): value is EndlessBattleVersion {
  return value === 1 || value === 2 || value === 3 || value === 4 || value === 5 || value === 6 || value === 7 || value === 8 || value === 9 || value === 10 || value === 11 || value === 12 || value === 13 || value === 14 || value === 15 || value === 16 || value === 17 || value === 18 || value === 19 || value === NO_SIEGE_PULL_ENDLESS_VERSION || value === CURRENT_BOARD_ENDLESS_VERSION || value === PAID_MOVES_ENDLESS_VERSION || value === DOUBLE_DAMAGE_ENDLESS_VERSION || value === KEEPSAKE_ALL_ENDLESS_VERSION || value === HELD_CONSUMABLES_ENDLESS_VERSION || value === WILD_IMBUE_ENDLESS_VERSION || value === EXPLORE_EVENTS_ENDLESS_VERSION || value === DAILY_REST_SITE_ENDLESS_VERSION || value === SINGLE_CELL_UNITS_ENDLESS_VERSION || value === STARTERS_APART_ENDLESS_VERSION || value === VITAL_POWERS_ENDLESS_VERSION || value === CLASS_POOL_OFFER_ENDLESS_VERSION || value === PARRY_ROLL_ENDLESS_VERSION || value === CARD_TUNING_ENDLESS_VERSION || value === SCYTHE_EBB_ENDLESS_VERSION || value === ANGEL_HEART_TUNING_ENDLESS_VERSION || value === WHISPERBLADE_TUNING_ENDLESS_VERSION || value === FOLLOW_UP_TUNING_ENDLESS_VERSION || value === BASH_LEVELS_ENDLESS_VERSION || value === THIN_CUT_TUNING_ENDLESS_VERSION || value === RUSH_NIGHTSHADE_ENDLESS_VERSION || value === VEILBREAKER_ENDLESS_VERSION || value === FORTIFY_ENDLESS_VERSION || value === CAPSTONE_COST_ENDLESS_VERSION || value === GUARD_EXPANSION_ENDLESS_VERSION || value === RIO_DIVE_ENDLESS_VERSION || value === RIO_AIR_ENDLESS_VERSION || value === RIO_ALOFT_LIGHTNING_ENDLESS_VERSION || value === LIGHTNING_ASPECT_ENDLESS_VERSION || value === RIO_THUNDERCRY_ENDLESS_VERSION || value === RIO_LINGERING_LIGHTNING_ENDLESS_VERSION || value === UNIFIED_ALOFT_ENDLESS_VERSION || value === RIO_WATCHTOWER_ENDLESS_VERSION || value === REDUCED_RIO_DIVE_ENDLESS_VERSION || value === RIO_MIDLINE_PHASE_ENDLESS_VERSION || value === RIO_TWIN_SKIES_SEALS_ENDLESS_VERSION || value === ARTUS_SUPPORT_ENDLESS_VERSION || value === TYRELL_SWORDSMAN_ENDLESS_VERSION || value === ARTUS_MIDLINE_ENDLESS_VERSION || value === ARTUS_EARLY_LEO_ENDLESS_VERSION || value === ARTUS_LEO_WARDS_ENDLESS_VERSION || value === ATTACK_SHOCK_ENDLESS_VERSION || value === ENDLESS_BATTLE_VERSION;
}
export type EndlessProfile = { wins: number; xpStartWins?: number | undefined; bonusXp?: number | undefined;
  shopRings: ShopRingId[]; rings: RingProgress; edits: RunAction[] };

/** Read the profile baseline pinned at Wave 1, not any later changes to the account. */
export function restoreEndlessProfile(value: unknown): EndlessProfile | undefined {
  const counter = (n: unknown): n is number => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0;
  if (!value || typeof value !== 'object' || !('wins' in value) || !counter(value.wins) ||
      !('edits' in value) || !Array.isArray(value.edits) || value.edits.length > 1024 ||
      !value.edits.every(edit => isRunAction(edit) && characterEdit(edit))) return undefined;
  const rings = 'rings' in value && value.rings && typeof value.rings === 'object' ? value.rings : {};
  return { wins: value.wins, edits: value.edits,
    shopRings: shopRingIds('shopRings' in value ? value.shopRings : []),
    rings: { bossWins: 'bossWins' in rings && counter(rings.bossWins) ? rings.bossWins : 0,
      rareSlots: 'rareSlots' in rings && Array.isArray(rings.rareSlots) ? rings.rareSlots.filter(isRingIndex) : [] },
    xpStartWins: 'xpStartWins' in value && counter(value.xpStartWins) ? value.xpStartWins : undefined,
    bonusXp: 'bonusXp' in value && typeof value.bonusXp === 'number' && Number.isSafeInteger(value.bonusXp) ? value.bonusXp : undefined };
}

/** Legacy Endless logs keep their old stop-per-wave numbering. */
export function endlessWaveNumber(run: RunState): number {
  return run.area ? (run.area.waveBase ?? 0) + run.area.wave + 1 : run.stop;
}

/** Include finished reinforcements in the live score before the battle settles. */
export function endlessClearedWaves(run: RunState): number {
  return run.stats.wavesCleared + (run.phase.kind === 'combat' && run.area
    ? (run.area.waveBase ?? 0) + run.area.wave + Number(!!(run.area.wavePending || run.area.respite)) : 0);
}

/** Open one continuous arena; only the reinforcement queue is refilled. */
function startOnslaught(run: RunState): RunState {
  const map = stopLocation(1, 0, 'horde').name;
  const site: AreaSite = { name: map, map, kind: 'field', flavour: '' };
  const battle = buildEndlessWaves(run.dailyKey, 0);
  return beginAreaBattle(run, { site, stop: { kind: 'champion', heroIds: [] }, battles: [battle], battle: 0, wave: 0 });
}

/** Replay only saved build edits against the matching starting profile. */
function endlessBuild(day: string, battleVersion?: EndlessBattleVersion, profile?: EndlessProfile): RunState {
  // New Endless attempts use the original Vigor HP curve. Older logs must replay at their starting HP.
  const originalVigorHp = battleVersion !== undefined && battleVersion >= 2;
  const starter = createRun(day + ':endless', profile?.rings, 0, profile?.wins ?? 0, profile?.shopRings ?? [],
    undefined, 1, undefined, false, undefined, profile?.xpStartWins, originalVigorHp, profile?.bonusXp);
  const { legacyRetainNodes: _legacyRetainNodes, ...updated } = starter.character;
  const ready = (battleVersion ?? 0) >= CURRENT_BOARD_ENDLESS_VERSION ? { ...starter, character: withCurrentTraitBoard(starter.character) }
    : (battleVersion ?? 0) >= 10 ? { ...starter, character: { ...updated, ...((battleVersion ?? 0) >= 17 && { balancedTraitBoard: true as const }), ...((battleVersion ?? 0) < 16 && { legacyEnduranceDraw: true as const }) } } : starter;
  const priced = (battleVersion ?? 0) >= CAPSTONE_COST_ENDLESS_VERSION
    ? { ...ready, character: { ...ready.character, fivePointCapstones: true as const } } : ready;
  return profile ? replayProfileEdits(priced, profile.edits) : priced;
}

/** Pin the equipped amulet's card offer bonus when a new draft is created. */
export function endlessDraftCardChoiceBonus(day: string, profile: EndlessProfile): 1 | undefined {
  return cardOfferBonus(endlessBuild(day, ENDLESS_BATTLE_VERSION, profile).character.equipment) === 1 ? 1 : undefined;
}

/** Endless uses the day's seeded battles without campaign routing or a final stop. */
export function createEndless(day: string, deck?: readonly CardId[], battleVersion?: EndlessBattleVersion, profile?: EndlessProfile, starterClass?: StarterName): RunState {
  const built = endlessBuild(day, battleVersion, profile);
  // Restoring a saved build is not an in-battle respec: fill its final HP before applying starting powers.
  const fresh: RunState = battleVersion !== undefined && battleVersion >= 3
    ? { ...built, hp: built.maxHp, ...(battleVersion >= 4 && { currentEndlessEnergyAccuracy: true }), ...(battleVersion >= 5 && { currentMountedTactics: true }), ...(battleVersion >= 6 && { currentEndlessStoryPolish: true }), ...(battleVersion >= 7 && { currentEndlessRangeDamage: true }), ...(battleVersion >= 8 && { currentEndlessBoltReload: true }), ...(battleVersion >= 9 && { currentEndlessSixCardDraw: true }), ...(battleVersion >= 11 && { currentEndlessAttackBleed: true }), ...(battleVersion >= 12 && { currentEndlessFrostVulnerability: true }), ...(battleVersion >= 13 && { currentEndlessFrostSummons: true }), ...(battleVersion >= 14 && { currentEndlessMagicIceSummons: true }), ...(battleVersion >= 15 && { currentEndlessIceSummonHp: true }), ...(battleVersion >= 18 && { currentEndlessWaveTurns: true }), ...(battleVersion >= 19 && { runWideUses: true as const }), ...(battleVersion >= NO_SIEGE_PULL_ENDLESS_VERSION && { currentEndlessNoSiegePull: true }), ...(battleVersion >= PAID_MOVES_ENDLESS_VERSION && { currentEndlessPaidMoves: true }), ...(battleVersion >= DOUBLE_DAMAGE_ENDLESS_VERSION && { currentEndlessDoubleDamage: true }), ...(battleVersion >= KEEPSAKE_ALL_ENDLESS_VERSION && { currentEndlessKeepsakeAll: true }), ...(battleVersion >= HELD_CONSUMABLES_ENDLESS_VERSION && { currentEndlessHeldConsumables: true }), ...(battleVersion >= EXPLORE_EVENTS_ENDLESS_VERSION && { currentEndlessExploreEvents: true }), ...(battleVersion >= DAILY_REST_SITE_ENDLESS_VERSION && { currentEndlessRestSite: true }), ...(battleVersion >= SINGLE_CELL_UNITS_ENDLESS_VERSION && { currentEndlessSingleCellUnits: true }), ...(battleVersion >= PARRY_ROLL_ENDLESS_VERSION && { currentEndlessParryRoll: true }), ...(battleVersion >= CARD_TUNING_ENDLESS_VERSION && { currentEndlessCardTuning: true }), ...(battleVersion >= SCYTHE_EBB_ENDLESS_VERSION && { currentEndlessScytheEbb: true }), ...(battleVersion >= ANGEL_HEART_TUNING_ENDLESS_VERSION && { currentEndlessAngelHeart: true }), ...(battleVersion >= WHISPERBLADE_TUNING_ENDLESS_VERSION && { currentEndlessWhisperblade: true }), ...(battleVersion >= FOLLOW_UP_TUNING_ENDLESS_VERSION && { currentEndlessFollowUp: true }), ...(battleVersion >= BASH_LEVELS_ENDLESS_VERSION && { currentEndlessBash: true }), ...(battleVersion >= THIN_CUT_TUNING_ENDLESS_VERSION && { currentEndlessThinCut: true }), ...(battleVersion >= RUSH_NIGHTSHADE_ENDLESS_VERSION && { currentEndlessRushNightshade: true }), ...(battleVersion >= VEILBREAKER_ENDLESS_VERSION && { currentEndlessVeilbreaker: true }), ...(battleVersion >= FORTIFY_ENDLESS_VERSION && { currentEndlessFortify: true }) } : built;
  const run = { ...fresh, ...((battleVersion ?? 0) >= RIO_TWIN_SKIES_SEALS_ENDLESS_VERSION && { currentEndlessRioSkiesSeals: true as const }), ...((battleVersion ?? 0) >= RIO_MIDLINE_PHASE_ENDLESS_VERSION && { currentEndlessRioMidlinePhase: true as const }), ...((battleVersion ?? 0) >= REDUCED_RIO_DIVE_ENDLESS_VERSION && { currentEndlessReducedRioDive: true as const }), ...((battleVersion ?? 0) >= RIO_WATCHTOWER_ENDLESS_VERSION && { currentEndlessRioWatchtowerKit: true as const }), ...((battleVersion ?? 0) >= UNIFIED_ALOFT_ENDLESS_VERSION && { currentEndlessUnifiedAloft: true as const }), ...((battleVersion ?? 0) >= RIO_LINGERING_LIGHTNING_ENDLESS_VERSION && { currentEndlessRioLingeringLightning: true as const }), ...((battleVersion ?? 0) >= RIO_THUNDERCRY_ENDLESS_VERSION && { currentEndlessRioThundercry: true as const }), ...((battleVersion ?? 0) >= LIGHTNING_ASPECT_ENDLESS_VERSION && { currentEndlessLightningAspect: true as const }), ...((battleVersion ?? 0) >= RIO_ALOFT_LIGHTNING_ENDLESS_VERSION && { currentEndlessRioAloftLightning: true as const }), ...((battleVersion ?? 0) >= RIO_AIR_ENDLESS_VERSION && { currentEndlessRioAir: true as const }), ...((battleVersion ?? 0) >= RIO_DIVE_ENDLESS_VERSION && { currentEndlessRioDive: true as const }), ...((battleVersion ?? 0) >= GUARD_EXPANSION_ENDLESS_VERSION && { currentEndlessGuardExpansion: true as const }), ...(deck && { deck: [...deck], ...(starterClass && { rewardStarter: starterClass }) }),
    ...((battleVersion ?? 0) >= TYRELL_SWORDSMAN_ENDLESS_VERSION && { currentEndlessTyrellSwordsman: true as const }),
    ...((battleVersion ?? 0) >= ARTUS_LEO_WARDS_ENDLESS_VERSION && { currentEndlessArtusLeoWards: true as const }),
    ...((battleVersion ?? 0) >= ARTUS_EARLY_LEO_ENDLESS_VERSION && { currentEndlessArtusEarlyLeo: true as const }),
    ...((battleVersion ?? 0) >= ARTUS_MIDLINE_ENDLESS_VERSION && { currentEndlessArtusMidline: true as const }),
    ...((battleVersion ?? 0) >= ARTUS_SUPPORT_ENDLESS_VERSION && { currentEndlessArtusSupport: true as const }),
    ...((battleVersion ?? 0) >= MOVEMENT_SHOCK_ENDLESS_VERSION && { currentEndlessMovementShockShed: true as const }),
    ...((battleVersion ?? 0) >= LASTING_RECYCLE_ENDLESS_VERSION && { currentEndlessLastingRecycle: true as const }),
    ...((battleVersion ?? 0) >= PARRY_DECAY_ENDLESS_VERSION && { currentEndlessParryDecay: true as const }),
    ...((battleVersion ?? 0) >= ATTACK_SHOCK_ENDLESS_VERSION && { currentEndlessAttackShock: true as const }),
    ...((battleVersion ?? 0) >= WILD_IMBUE_ENDLESS_VERSION && { wildImbues: true as const }),
    ...((battleVersion ?? 0) >= VITAL_POWERS_ENDLESS_VERSION && { vitalPowers: true as const }) };
  return battleVersion !== undefined ? startOnslaught(run)
    : runReducer(run, { type: 'chooseStop', option: 0 });
}

/** Lock starting offers using only the cards and attempt present at that draft milestone. */
export function draftBorrowedOffers(day: string, draft: EndlessDraft, stage: DraftPowerStage) {
  // Power strength still rolls at the 10/20 stage, so a short draft gets the same quality of power.
  const cards = draft.cards.slice(0, draftPowerAt(draft, stage));
  const preview = createEndless(day, cards, ENDLESS_BATTLE_VERSION);
  // A reroll adds a suffix; drafts that never rerolled keep their original seed.
  const rerolls = draft.powerRerolls?.[stage] ?? 0;
  const key = day + ':starting:' + draft.number + ':' + cards.join(',') + (rerolls ? ':reroll:' + rerolls : '');
  return preview.phase.kind === 'combat' ? rollBorrowedPowers(key, stage, preview.phase.combat, cards, draft.starter, { legacyPool: !draft.wildImbues, vitalPowers: draft.vitalPowers === true, guardExpansion: draft.guardExpansion === true }) : [];
}

/** Draft positions the player may pick for a deck power at this stage. */
export function draftPowerTargets(day: string, draft: EndlessDraft, stage: DraftPowerStage): number[] {
  const earlier = DRAFT_POWER_STAGES.filter(other => other < stage).flatMap(other => {
    const power = draftBorrowedOffers(day, draft, other)[draft.powerPicks?.[other] ?? -1];
    return power?.benefit.kind === 'destroy' ? draft.powerTargets?.[other] ?? [] : [];
  });
  return draftPowerLiveCopies(draft, stage, earlier);
}

/** Derive the saved reveal from the cards held at the Pandora checkpoint, even after finishing the draft. */
export function draftPandoraReward(day: string, draft: EndlessDraft) {
  const at = draftPandoraAt(draft);
  const cards = draft.cards.slice(0, at);
  if (!draft.starter || cards.length !== at) return undefined;
  const preview = createEndless(day, cards, ENDLESS_BATTLE_VERSION, undefined, draft.starter);
  return preview.phase.kind === 'combat'
    ? rollDailyPandora(day + ':draft:' + draft.number + ':' + cards.join(','), DRAFT_PANDORA_STAGE, preview.phase.combat, cards, draft.wildImbues === true, draft.vitalPowers === true)
    : undefined;
}

/** Apply both starting powers before play without spending or restarting the first turn. */
export function withDraftBorrowedPowers(run: RunState, day: string, draft?: EndlessDraft | null): RunState {
  if (!draft || run.phase.kind !== 'combat' || (!draft.powerPicks && draft.pandora !== 'opened')) return run;
  const before = combatantBonuses(run.phase.combat.player);
  const pandora = draft.pandora === 'opened' ? draftPandoraReward(day, draft) : undefined;
  let next = pandora && run.area
    ? claimDailyPandoraPower({ ...run, area: { ...run.area, pandoraOpened: true } }, pandora)
    : run;
  for (const stage of DRAFT_POWER_STAGES) {
    const index = draft.powerPicks?.[stage];
    if (index === undefined) continue;
    const power = draftBorrowedOffers(day, draft, stage)[index];
    if (power) next = applyBorrowedPower(next, power, draft.powerTargets?.[stage]);
  }
  if (next.phase.kind !== 'combat') return next;
  const combat = next.phase.combat;
  const after = combatantBonuses(combat.player);
  const energy = Math.min(after.maxEnergy, combat.energy + after.startingEnergy - before.startingEnergy);
  return { ...next, phase: { ...next.phase, combat: drawCards({ ...combat, energy }, after.cardsPerTurn - before.cardsPerTurn) } };
}

/** The first seeded path is always a fight, including a champion every fifth wave. */
export function reduceEndless(run: RunState, action: RunAction): RunState {
  if (isRunOver(run) || action.type === 'chooseStop' || action.type === 'chooseRegion') return run;
  const next = runReducer(run, action);
  if (run.phase.kind === 'combat' && run.area && action.type === 'abandon') {
    return { ...next, stats: { ...next.stats, wavesCleared: endlessClearedWaves(run),
      heroesSlain: next.stats.heroesSlain + run.phase.combat.slain } };
  }
  return next !== run && next.phase.kind === 'route'
    ? runReducer(next, { type: 'chooseStop', option: 0 })
    : next;
}
