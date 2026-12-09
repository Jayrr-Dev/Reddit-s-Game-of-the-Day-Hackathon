import { AtlasArtifacts } from './AtlasArtifacts';
import { PlayerIceCrack } from './combat/PlayerIceCrack';
import type { CombatWaveProgress } from '../../lib/combatBattleTitle';
import { playerKnockbackCue, showPlayerIceCrack } from '../../lib/knockbackCue';
// ===================================================================
// COMBAT VIEW
// One fight, laid out like a mobile card battler and sized to the
// 512 px Reddit post. Layers, top to bottom:
//   TopBar        a thin strip: where you are, score, and the pause gear
//   Battlefield   3 x 2 parallax scene; every hero wears its own plate
//   HitNumbers    damage numbers that pop over the hero that was hit
// Charge (when the front row is empty) brings the back row up with a
// speed-lines burst (SpeedLines) and grants Momentum. A Rampage kill
// Charges on its own (a Distance kill Back Steps), with the same burst.
// End Turn plays the heroes' turn out (useHeroTurn): heroes attack in
// speed order, staggered, before the real state takes over.
//   Bottom band   PlayerCorner (portrait) | your HP,
//                 effects + energy, and card piles | End Turn,
//                 then the hand. A "+N" chip floats up when you gain
//                 Guard.
//   DraggedCard   the card under the finger while it is dragged
//   AimArrow      the targeting line from that card to its target
// All game state comes from the engine; this view only routes input.
// ===================================================================

import { startCurseClimb } from '../../lib/curseClimb';
import { equipmentHandOwner, equipmentHandUsesSpent } from '../../../shared/game/combat';
import './combat/dueling-table.css';
import { trainingTurnDamage } from '../../../shared/game/combatHistory';
import { armorOf, combatantBonuses, didTakeCriticalHit, invincibleImpactOf, isCloaked } from '../../../shared/game/combatant';
import { createKemorSunAmbience, getVolume, impactGain, playAfflictionBurst, playArmorCling, playCardSound, playCombatImpact, playCurseEchoes, playFireCue, playLastingPulseSound, playSoulDrain, holdPanicAmbience, playKnockbackImpact, playSlothChargeRumble, playSwordSwing, playUnitDeath, playSound, subscribeVolume, usesShockCue } from '../../lib/gameAudio';
import { useSpellAtmosphere } from '../../hooks/useSpellAtmosphere';
import { useMapAudio, type createBattleMusicContinuity } from '../../lib/mapAudio';
import { bossMusicLeadOf } from '../../lib/bossBattleMusic';
import { enemyGainCues } from '../../lib/enemyGainCues';
import type { BattleTerrain } from './combat/Backdrop';
import { bossArenaOf, type BossArena } from '../../content/bossArenas';
import { type HeroAction } from "../../content/heroLooks";
import { fallenWithDeathVoice } from '../../../shared/game/deathVoices';
import { DENSE_FIRE_TARGETS, fireballPowerOf } from '../../lib/effectScale';
import { isAreaFireSpell, isBarrelFireball } from '../../lib/combatFx';
import { useEffect, useLayoutEffect, useCallback, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { getCard, type CardId } from '../../../shared/game/cards';
import { isAloft, rowDepth } from '../../../shared/game/battlefield';
import { channelPercentOf, liveCardX, sealedTurnsOf, endTurn, handCapacity, forcedMoveResistersOf, pendingPlayerBurnDamage, forecastEnemyDamage, forecastImmediateHeal, forecastNextTurnHeal, plannedSummonSkills, SELF_TARGET_UID, hasStaggeredSpellHits, skipWait, waitLandingTargets, waitSkipCost, playCard, playWaits } from '../../../shared/game/combat';
import { cardHasKeyword, cardImbuesAt, imbueEffectOf, isChannelSpell } from '../../../shared/game/imbue';
import type { PendingWaitPlay } from '../../../shared/game/combat';
import type { LegendaryTollOf } from '../../../shared/game/hellArtifacts';
import type { RunAction, RunStats } from '../../../shared/game/run';
import type { CharacterState } from '../../../shared/game/character';
import type { QuestProgressRow } from '../../../shared/game/activeRunQuestlines';
import { BattleCharacterSheet } from './BattleCharacterSheet';
import type {
  CardType,
  CombatHistoryRecord,
  MagicElement,
  MeleeEdge,
  CombatState,
} from '../../../shared/game/types';
import type { CardBox, Point } from '../../hooks/useCardDrag';
import { BossEntrance } from './combat/BossEntrance';
import { useBossEntrance } from '../../hooks/useBossEntrance';
import { useFormationArrival } from '../../hooks/useFormationArrival';
import { useAutoEndTurn } from '../../hooks/useAutoEndTurn';
import { useAmbushOpening } from '../../hooks/useAmbushOpening';
import { AmbushBanner, WaveBanner } from './combat/FieldBanner';
import { useCombatControls } from '../../hooks/useCombatControls';
import { useCardFlights } from '../../hooks/useCardFlights';
import { useCardHits } from '../../hooks/useCardHits';
import { DWARF_CANNON_GRAPESHOT } from '../../../shared/game/regionUnits';
import { KEMOR_MOVES, queuesEarlyRuthlessSun, ruthlessSunThrowMs } from '../../../shared/game/kemor';
import { beatCueOf, GRIFFON_DIVE_LAND_MS, HERO_SHOT_FLIGHT_MS, HERO_SHOT_RELEASE_MS, useHeroTurn } from '../../hooks/useHeroTurn';
import { useEnemyDustTrail } from '../../hooks/useEnemyDustTrail';
import { useMoveFailPops } from '../../hooks/useMoveFailPops';
import { useMovementBurst } from '../../hooks/useMovementBurst';
import { useMomentumFeedback } from '../../hooks/useMomentumFeedback';
import {
  flightTimeOf,
  MELEE_SWEEP_MS,
  shotPlanOf,
  meteorTargetOrder,
  sweepPlanOf,
  usePlayerShots,
  type ShotPlan,
} from '../../hooks/usePlayerShots';
import {
  useHitPops,
  usePlayerHits,
  type HitPop,
  type PlayerHitPop,
} from '../../hooks/useHitPops';
import { useSmoothPoint } from '../../hooks/useSmoothPoint';
import { HitHistory } from '../../lib/popSize';
import { MIKHAEL_RAPTURE_SKY_OPEN, MIKHAEL_RAPTURE_STAR_FLARE } from '../../../shared/game/heroes';
import { APOSTLES_GATE_COUNT, HEAVEN_GATES_PROJECTILE_COUNT } from '../../../shared/game/heavenGates';
import { HeavenGatesLayer, useGateAfterglow } from './combat/HeavenGatesLayer';
import { AimArrow, PiercingLinks } from './combat/AimArrow';
import { AutoAimPreview } from './combat/AutoAimPreview';
import { CardFlights } from './combat/CardFlights';
import { BattlefieldView } from './combat/BattlefieldView';
import { BasaltCage } from './combat/BasaltCage';
import { HeroShots } from './combat/HeroShots';
import { RioTwinLightningLayer } from './combat/RioTwinMagic';
import { RioDiveClaw } from './combat/RioDiveClaw';
import { RIO_THUNDER_TALONS_FIRST_CONTACT_MS } from '../../content/rioThunderTalons';
import { MOVEMENT_LOOK } from '../../content/visuals';
import { EnemyDustTrail } from './combat/EnemyDustTrail';
import { MoveFailPops } from './combat/MoveFailPops';
import { movementAtSlot } from '../../hooks/useCardDrag';
import { movementCost, movementUsesRush } from '../../../shared/game/movement';
import { CardView, MovementCard } from './CardView';
import { WaitSeal } from './combat/WaitSeal';
import { FIELD_ATTR, HAND_SLOT_ATTR, HERO_ANCHOR_ATTR, HERO_UID_ATTR, VILLAIN_ANCHOR_ATTR } from '../../hooks/useCardDrag';
import { SpiritBombImpact } from './combat/SpiritBombImpact';
import { SelfChannelSeal } from './combat/SelfChannelSeal';
import { FuneralStarChannelGlow, FuneralStarImpact } from './combat/FuneralStarImpact';
import { CataclysmImpact, type CataclysmStrike } from './combat/CataclysmImpact';
import { cardAreaTargets } from '../../../shared/game/battlefield';
import { FuneralCrater } from './combat/FuneralCrater';
import { DragonfireLayer, dragonfireFlames } from './combat/DragonfireLayer';
import { DRAGONFIRE_CARD, dragonfireContact, dragonfireLanes } from '../../lib/dragonfire';
import { WaitRelease, type WaitFlight } from './combat/WaitRelease';
import { BlackNoteCast } from './combat/BlackNoteCast';
import { offscreenPoint } from '../../lib/hexVolley';
import { DEMON_ARROW_FALL_MS, demonArrowTarget, FUNERAL_LANDING, isBlackNoteCard, LASTING_IMPACT_MS, waitMotion, waitReleaseHoldMs } from '../../lib/waitMotion';
import { CATACLYSM_CARD, isBurnMeteorShower, meteorDelayOf, meteorImpactBeats } from '../../lib/meteorShower';
import { DraggedCard } from './combat/DraggedCard';
import { EnergyTray } from './combat/EnergyTray';
import { energyDetails } from '../../../shared/game/energyDetails';
import { handCardCost, positionForCard, soleTargetFor } from '../../../shared/game/combat';
import { ScrambleNotice } from './combat/ScrambleNotice';
import { CardPlayHistory } from './combat/CardPlayHistory';
import { FanHand } from './combat/FanHand';
import { KillBanner } from './combat/KillBanner';
import { deckWithout } from '../../../shared/game/uses';
import { useBuildPower } from '../../hooks/useBuildPower';
import { CardAsh, type CardAshCue } from './combat/CardAsh';
import { CardFlip } from './combat/CardFlip';
import { HitNumbers } from './combat/HitNumbers';
import { SkyLightningLayer } from './combat/SkyLightningLayer';
import { LightPillarLayer } from './combat/LightPillarLayer';
import { lightPillarModeOf, type LightPillarMode } from '../../lib/lightPillar';
import { channelHeatOf, spiritBombChargeOf } from '../../lib/channelHeat';
import { ChannelHeatContext } from './combat/channelTone';
import { channelSealAmountsOf, channelStatOf } from '../../lib/channelDamage';
import { TestCardDialog } from './combat/TestCardDialog';
import { useIsAdmin } from '../../lib/adminRole';
import { PileDialog, type CardBrowserView, type PileId } from './combat/PileDialog';
import { PileStack } from './combat/PileStack';
import { PlayerCorner } from './combat/PlayerCorner';
import { PlayerHealthBar, type HealthRecoveryPreview } from './combat/PlayerHealthBar';
import type { Health } from '../../lib/healthImpacts';
import { BorrowedPowerBuff } from './BorrowedPowerView';
import { TutorialSpotlight } from './combat/TutorialSpotlight';
import { PovImpact } from './combat/PovImpact';
import { InvincibleMatrix } from './combat/InvincibleMatrix';
import { SoulLanceBeam } from './combat/SoulLanceBeam';
import { MagmaSpear } from './combat/MagmaSpear';
import { MAGMA_SPEAR_CARD, planMagmaSpear, type SpearPlan } from '../../lib/magmaSpear';
import { CrimsonExplosionSky, CrimsonExplosionStrike } from './combat/CrimsonExplosion';
import { BlackHourVignette } from './combat/BlackHourVignette';
import { CRIMSON_EXPLOSION_CARD, crimsonCirclesOf } from '../../lib/crimsonExplosion';
import { PlayerShots } from './combat/PlayerShots';
import { MomentumFeedback } from './combat/MomentumFeedback';
import { SpeedLines } from './combat/SpeedLines';
import { MAP_NAMES } from './combat/Backdrop';
import { TopBar } from './combat/TopBar';
import { TurnCorner } from './combat/TurnCorner';
import { PauseSheet } from './combat/PauseSheet';
import { StatusRow } from './StatusRow';

import { useGameSettings, type TrainingSettings } from '../../hooks/useGameSettings';

/** Share of max HP a single heal needs to get the loud mighty-heal sound. */
const MIGHTY_HEAL_FRACTION = .2;

// --- TYPES ---
// BOLT SHOOTERS: ballistas and crossbows fire bolts, which share Sam's bolt release
// (the ballista pitched down for its heavier string).
/** Hedge Wizard moves that are spells (Mana Shield is only a Guard). */
const HEDGE_WIZARD_SPELLS: ReadonlySet<string> = new Set(['Arcane Bolts', 'Curse of Light']);
const BOLT_SHOOTERS: ReadonlySet<string> = new Set(['ballista', 'townCrossbowman', 'dwarfCrossbow']);
/** Pitch for enemy Guard and magic blocks, a deeper ring than the player's. */
const ENEMY_BLOCK_PITCH = .8;
const ENEMY_BLOCK_GAIN = .55;

export type CombatViewProps = {
  artifacts?: readonly import('../../../shared/game/hellArtifacts').RunArtifactId[] | undefined;
  /** Named event artifacts and Curio relics carried this run. */
  pandoraArtifact?: import('../../../shared/game/pandoraArtifacts').PandoraArtifact | undefined;
  dailyPandoraArtifactSeed?: number | undefined;
  curioArtifacts?: readonly import('../../../shared/game/storyCurioArtifacts').CurioArtifactView[] | undefined;
  /** Story runs only: active curses for the character sheet's Profile tab. */
  curses?: readonly import('../../../shared/game/runCurses').RunCurseView[] | undefined;
  standaloneArtifacts?: boolean;
  tutorialCue?: { selector: string; label: string };
  allowCombatAction?: (action: RunAction) => boolean;
  onPileClosed?: (pile: CardBrowserView) => void;
  levelGuide?: "spend" | "close" | undefined;
  onCharacterOpened?: () => void;
  onCharacterClosed?: () => void;
  manualTurns?: boolean;
  hasFollowingWave?: boolean;
  /** "Wave 2/5": shown as a later wave marches in. */
  waveProgress?: CombatWaveProgress | undefined;
  waveLabel?: string | undefined;
  formationKey?: string | undefined;
  reinforcementWave?: boolean;
  respiteActive?: boolean;
  wavePending?: boolean;
  character: CharacterState;
  onRespec?: (() => void) | undefined;
  /** Story runs only: Tomes of Regret left for an in-run respec. */
  runTomes?: number | undefined;
  combat: CombatState;
  deck: readonly CardId[];
  onChangeDeck?: () => void;
  onTestCard?: ((card: CardId) => void) | undefined;
  /** Terrain for this region or practice round. */
  terrainIndex: number;
  ambushRegion?: number | undefined;
  campaignLocation?: string;
  runQuests?: readonly QuestProgressRow[] | undefined;
  runStats?: RunStats | undefined;
  run?: import('../../../shared/game/run').RunState | undefined;
  trainingArenaOverride?: BossArena | null | undefined;
  cityBackdrop?: BattleTerrain | undefined;
  trainingSettings?: TrainingSettings | undefined;
  /** Silences this fight's music while the training menu previews a theme. */
  musicMuted?: boolean | undefined;
  musicContinuity?: ReturnType<typeof createBattleMusicContinuity> | undefined;
  where: string;
  score: number;
  scoreUnit?: string | undefined;
  runGold?: number | undefined;
  onAction: (action: RunAction) => void;
  /** Extra buttons for the pause menu (e.g. the sandbox's reshuffle). */
  pauseActions?: ReactNode;
  /** Shows an Exit Battle button in the top-left corner (Illusion Training). */
  onExitBattle?: (() => void) | undefined;
};

// --- SEAL SOUNDS ---
/** Playback rate of the seal's cast sound. */
/** How long a self Channel's circle stays open after the spell lands. */
const SELF_SEAL_LINGER_MS = 900;
const SEAL_CAST_RATE = 1.06;
/** How much deeper the countdown replay gets per turn charged, and where it stops. */
const COUNTDOWN_PITCH_DROP = .12;
const COUNTDOWN_MAX_LEVEL = 4;

/** In a fight the gift is already chosen, so its drawback is the one the run paid (fights saved before v80: Draw). */
const combatLegendaryToll = (combat: CombatState): LegendaryTollOf | undefined => {
  const toll = combat.legendaryGiftToll ?? (combat.legendaryGiftDrawPenalty ? 'draw' : undefined);
  return toll && (() => toll);
};


// --- HELPERS ---
/** Random volleys fly toward the units selected by the seeded resolve, not a guessed target. */
function presentationTargets(before: CombatState, resolved: CombatState, spell: PendingWaitPlay, override?: number): number[] {
  const normal = waitLandingTargets(before, spell, override).filter(uid => uid >= 0 || uid === SELF_TARGET_UID);
  if (normal.length) return normal;
  const card = getCard(spell.cardId);
  if (!card.effects.some(effect => effect.kind === 'damage' && effect.target === 'random')) return normal;
  return before.heroes.filter(unit => {
    const after = resolved.heroes.find(hero => hero.uid === unit.uid);
    return !after || unit.damageTaken !== after.damageTaken || unit.guard !== after.guard ||
      unit.missedShots !== after.missedShots || unit.armorSoaked !== after.armorSoaked;
  }).map(unit => unit.uid);
}

/**
 * The newest real hit (HP lost) on each hero whose number still floats,
 * by uid: they wince, and a new id flinches them again.
 */
// Keep memoized board and hand props stable without freezing event handlers.
function useCurrentEvent<Args extends unknown[], Result>(handler: (...args: Args) => Result) {
  const latest = useRef(handler);
  useLayoutEffect(() => { latest.current = handler; }, [handler]);
  return useCallback((...args: Args) => latest.current(...args), []);
}

const lastHitIdsOf = (pops: readonly HitPop[], tick: 'direct' | NonNullable<HitPop['tick']>): ReadonlyMap<number, number> =>
  new Map(
    pops
      .filter((pop) => pop.kind === 'hit' && (tick === 'direct'
        ? pop.tick === undefined && pop.amount + pop.blocked > 0
        : pop.tick === tick && pop.amount > 0))
      .map((pop) => [pop.uid, pop.id])
  );

/** The middle of a card's top edge, where the arrow leaves the card. */
const cardTop = ({ center, height }: CardBox): Point => ({
  x: center.x,
  y: center.y - height / 2,
});

/** Animate the arrow without refreshing the combat view on each easing step. */
const DragAim = ({ from, controls }: { from: Point; controls: ReturnType<typeof useCombatControls> }) => {
  const aim = useSmoothPoint(controls.aimPoint, from);
  if (!aim) return null;
  return <>
    {controls.isDropLive && <PiercingLinks from={aim} targets={controls.pierceAimPoints} />}
    <AimArrow from={from} to={aim} isLive={controls.isDropLive} isEnemyTarget={controls.hoverUid !== null}
      {...controls.aimModifiers} isLethal={controls.isLethal} retract={controls.arrowRetract} />
  </>;
};

/** Present each real curse roll on arrival without changing the combat clock. */
function climbRandomCurses(combat: CombatState, action: Extract<RunAction, { type: 'playCard' }>, plan: ShotPlan) {
  const rolls: CombatState['heroes'][number][] = [];
  playCard(combat, action.handIndex, action.targetUid, action.targetUids, action.imbueIndex, unit => rolls.push(unit));
  const flight = plan.flightMs ?? flightTimeOf(plan.kind);
  startCurseClimb(combat.heroes, rolls, flight, plan.landsAfterMs ?? flight);
}

/** The cards in each pile, by its id. */
const pileCards = (combat: CombatState, pile: PileId): readonly CardId[] =>
  ({
    draw: combat.drawPile,
    discard: combat.discardPile,
    removed: combat.removedPile,
  })[pile];

// --- SUBCOMPONENTS ---
type RecoveryCardHover = { index: number; cardId: string };

function recoveryCardAt(target: EventTarget | null): RecoveryCardHover | undefined {
  if (!(target instanceof Element)) return;
  const face = target.closest('.card-face[data-card-id]');
  const slot = face?.closest('[' + HAND_SLOT_ATTR + ']');
  const rawIndex = slot?.getAttribute(HAND_SLOT_ATTR);
  const cardId = face?.getAttribute('data-card-id');
  const index = Number(rawIndex);
  if (rawIndex != null && cardId && Number.isInteger(index) && index >= 0) return { index, cardId };
}

function nextRecoveryCard(previous: RecoveryCardHover | undefined, next: RecoveryCardHover | undefined) {
  return previous?.index === next?.index && previous?.cardId === next?.cardId ? previous : next;
}

/**
 * The row above the hand: portrait | health, energy and card piles |
 * End Turn. A 3-column grid whose side columns share the
 * leftover space equally. A second grid centers the energy tray on the
 * hand axis, independent of the pile widths.
 */
const PlayerBar = ({
  combat,
  health,
  recoveryPreview,
  incomingDamage,
  burnDamage,
  hexDamage,
  level,
  buildPower,
  lethal,
  hits,
  onEndTurn,
  onOpenPile,
  onOpenCharacter,
  onTargetSelf,
  selfTargetLocked,
  historyEntries,
  energyInspectable,
  energySpent,
  stagClampFrost,
}: {
  combat: CombatState;
  health: Health;
  recoveryPreview?: HealthRecoveryPreview | undefined;
  incomingDamage: number;
  burnDamage: number;
  hexDamage: number;
  level: number;
  /** Admin only: estimated power of the current build. */
  buildPower: number | undefined;
  lethal: boolean;
  hits: readonly PlayerHitPop[];
  onEndTurn: () => void;
  onOpenPile: (pile: PileId) => void;
  onOpenCharacter: () => void;
  onTargetSelf?: (() => void) | undefined;
  selfTargetLocked?: boolean;
  historyEntries: readonly CombatHistoryRecord[];
  energyInspectable: boolean;
  energySpent: number;
  stagClampFrost: boolean;
}) => {
  return (
    <div className="table-controls grid grid-cols-[minmax(max-content,1fr)_minmax(0,max-content)_minmax(max-content,1fr)] items-end gap-1 px-2">
      <div className="table-player flex items-end gap-2.5 justify-self-start">
        <PlayerCorner player={{ ...combat.player, ...health }} level={level} buildPower={buildPower} lethal={lethal} hits={hits} stagClampFrost={stagClampFrost} onOpenCharacter={onOpenCharacter} onTargetSelf={onTargetSelf} selfTargetLocked={!!selfTargetLocked}
          history={<CardPlayHistory entries={historyEntries} damage={combat.player.trainingImmortal ? {
            current: { turn: combat.turn, damage: trainingTurnDamage(combat) },
            completed: combat.trainingDamage?.completed ?? [],
          } : undefined} />} />
      </div>
      <div className="table-energy relative flex min-w-0 flex-col items-center gap-1 pb-1">
        <div className="table-health-tools">
          <div className="table-spent-counters">
            <PileStack
              count={combat.discardPile.length}
              label="Cards in the discard pile"
              tone="discard"
              side="left"
              pile="discard"
              onOpen={() => onOpenPile('discard')}
            />
            <PileStack
              count={combat.removedPile.length}
              label="Cards removed from play this fight"
              tone="removed"
              side="left"
              pile="removed"
              onOpen={() => onOpenPile('removed')}
            />
          </div>
          <div className="table-health-center">
            <div className="table-hand-resources">
          <EnergyTray manualPlays={combat.equipmentManualTurn === combat.turn ? combat.equipmentManualCount ?? 0 : 0} inspectable={energyInspectable} energy={combat.energy} energySpent={energySpent} bonusEnergyGained={combat.bonusEnergyGained ?? 0} infinite={!!combat.trainingInfiniteEnergy} reserve={combat.reserve} player={combat.player} details={energyDetails(combat)} />
            </div>
            <PlayerHealthBar {...health} recoveryPreview={recoveryPreview} guard={combat.player.guard} incomingDamage={incomingDamage} burnDamage={burnDamage} lethal={lethal} hexDamage={hexDamage} hits={hits} frost={combat.player.statuses.frost}
            />
          </div>
          <div className="table-draw-counter">
            <PileStack
              count={combat.drawPile.length}
              label="Cards left to draw"
              tone="deck"
              side="right"
              pile="draw"
              onOpen={() => onOpenPile('draw')}
            />
          </div>
        </div>
      </div>
      <div className="table-turn justify-self-end">
        <TurnCorner onEndTurn={onEndTurn} />
      </div>
    </div>
  );
};

// --- COMPONENT ---
/** Renders one fight. */
export const CombatView = ({
  artifacts,
  curioArtifacts,
  pandoraArtifact,
  dailyPandoraArtifactSeed,
  curses,
  standaloneArtifacts = false,
  combat: realCombat,
  character,
  onRespec,
  runTomes,
  deck,
  onChangeDeck,
  onTestCard,
  terrainIndex,
  ambushRegion,
  campaignLocation,
  runStats,
  run,
  runQuests,
  trainingArenaOverride,
  cityBackdrop,
  trainingSettings,
  musicMuted = false,
  musicContinuity,
  where,
  score,
  scoreUnit = 'pts',
  runGold,
  onAction,
  pauseActions,
  onExitBattle,
  manualTurns,
  hasFollowingWave = false,
  waveLabel,
  waveProgress,
  formationKey,
  reinforcementWave = false,
  respiteActive = false,
  wavePending = false,
  tutorialCue, levelGuide, onPileClosed, onCharacterOpened, onCharacterClosed, allowCombatAction,
}: CombatViewProps) => {
  // While the heroes' turn plays out, draw its beats instead of the
  // real state, and route End Turn to the playback.
  // Likewise a multi-hit card shows each hit before it is committed.
  const { delays: arrivalDelays, pending: formationPending, hasBoss: formationHasBoss } = useFormationArrival(formationKey, realCombat.heroes);
  const fieldLocked = wavePending || formationPending;
  // A later, boss-free wave plays the march-in (bosses have their own entrance).
  const isWaveMarchingIn = reinforcementWave && !formationHasBoss && formationKey !== undefined;
  const heroTurn = useHeroTurn(realCombat, onAction);
  const cardHits = useCardHits(realCombat, onAction, hasFollowingWave);
  const incomingImpactDelay = heroTurn.arrowStep || heroTurn.lightningStep || heroTurn.regionalMagicStep ? HERO_SHOT_RELEASE_MS + HERO_SHOT_FLIGHT_MS
    : heroTurn.angelMageCasting ? HERO_SHOT_RELEASE_MS
    : heroTurn.thunderTalons ? RIO_THUNDER_TALONS_FIRST_CONTACT_MS
    : Number(heroTurn.bossImpact?.impactDelayMs ?? (heroTurn.bossImpact?.sound === 'griffonDive' ? GRIFFON_DIVE_LAND_MS : 0));
  const { endTurn: playHeroTurn } = heroTurn;
  const { playCard: playCardHits } = cardHits;
  const [manualWaitFlight, setManualWaitFlight] = useState<WaitFlight>();
  const waitTimer = useRef<number | undefined>(undefined);
  const viewRef = useRef<HTMLDivElement>(null);
  const ashSequence = useRef(0);
  const [ashCues, setAshCues] = useState<readonly CardAshCue[]>([]);
  const clearAsh = useCallback((id: number) => setAshCues(cues => cues.filter(cue => cue.id !== id)), []);
  // A destroyed card's burn (or a removed card's flip), waiting for its play to resolve (playedFrom = the combat it was played in).
  const pendingAsh = useRef<{ cue: CardAshCue; playedFrom: CombatState } | undefined>(undefined);
  // BURN ON RESOLVE: the combat moving on means the play landed and the card left the hand.
  useEffect(() => {
    const pending = pendingAsh.current;
    if (!pending || pending.playedFrom === realCombat) return;
    pendingAsh.current = undefined;
    setAshCues(cues => [...cues, pending.cue]);
    // A quick card flick for a Removed card; the slow burn crackle for a Destroyed one.
    if (pending.cue.kind === 'flip') playSound('draw', 1.2, .8);
    else playSound('burnTickA', .86, .52);
  }, [realCombat]);
  useEffect(() => () => window.clearTimeout(waitTimer.current), []);
  const autoWaitFlight = useMemo(() => heroTurn.waitCast && {
    ...heroTurn.waitCast, before: heroTurn.waitCast.state,
    targets: presentationTargets(heroTurn.waitCast.state, heroTurn.waitCast.resolved, heroTurn.waitCast.spell),
  }, [heroTurn.waitCast]);
  const waitFlight = manualWaitFlight ?? autoWaitFlight;
  const [isPaused, setIsPaused] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const { raise: raiseSpellAtmosphere, layers: spellAtmosphere } = useSpellAtmosphere(
    realCombat.pendingWaitPlays, realCombat.turn, !isPaused && !isSettingsOpen);
  const [spiritBomb, setSpiritBomb] = useState<{ id: string; point: Point; turns: number; flight: number; reduced: boolean; grid: HTMLElement | null }>();
  /** The bomb clears itself once its explosion fades, so a finished one can never linger on the field. */
  const clearSpiritBomb = useCallback(() => setSpiritBomb(undefined), []);
  /** A Channel spell cast on yourself (no Damage, like Arcane Shell) opens its circle under the villain. */
  const [selfSeal, setSelfSeal] = useState<{ id: string; heat: number; ms: number }>();
  /** Soultraak's beam: a circle on the villain, firing through its farthest target. */
  const [soulBeam, setSoulBeam] = useState<{ id: string; from: Point; to: Point; flight: number; reduced: boolean }>();
  const clearSoulBeam = useCallback(() => setSoulBeam(undefined), []);
  const [magmaSpear, setMagmaSpear] = useState<{ id: string; plan: SpearPlan; reduced: boolean }>();
  const clearMagmaSpear = useCallback(() => setMagmaSpear(undefined), []);
  /** Crimson Explosion's strike: its sky circles flare and the laser drives down onto the field. */
  const [crimsonStrike, setCrimsonStrike] = useState<{ id: string; circles: number; isMaxed: boolean; flight: number; reduced: boolean; targets: readonly number[] }>();
  const clearCrimsonStrike = useCallback(() => setCrimsonStrike(undefined), []);
  const [funeralStar, setFuneralStar] = useState<{ id: string; point: Point; size: number; flight: number; reduced: boolean; channelLevel: number }>();
  const clearFuneralStar = useCallback(() => setFuneralStar(undefined), []);
  /** Funeral Star craters fade and remove themselves from the ground plane. */
  const [funeralCraters, setFuneralCraters] = useState<{ id: string; size: number; point?: Point; burning?: boolean }[]>([]);
  const addFuneralCrater = useCallback(() => setFuneralCraters(craters =>
    funeralStar ? [...craters, { id: funeralStar.id, size: funeralStar.size }] : craters), [funeralStar]);
  const removeFuneralCrater = useCallback((id: string) => setFuneralCraters(craters => craters.filter(crater => crater.id !== id)), []);
  const addCrimsonCrater = useCallback((point: Point, size: number) => setFuneralCraters(craters =>
    crimsonStrike ? [...craters, { id: crimsonStrike.id, point, size, burning: true }] : craters), [crimsonStrike]);
  const [cataclysm, setCataclysm] = useState<{ id: string; strikes: CataclysmStrike[]; flight: number; reduced: boolean }>();
  const clearCataclysm = useCallback(() => setCataclysm(undefined), []);
  const addCataclysmCrater = useCallback((strike: CataclysmStrike) => {
    const plane = viewRef.current?.querySelector<HTMLElement>('[data-heaven-seal-plane]');
    const box = plane?.getBoundingClientRect();
    if (!plane || !box?.width || !box.height) return;
    const point = { x: (strike.point.x - box.left) / box.width, y: (strike.point.y - box.top) / box.height };
    const size = strike.size * 1.2 * (plane.offsetWidth || box.width) / box.width;
    setFuneralCraters(craters => [...craters.filter(crater => crater.id !== strike.id), { id: strike.id, point, size, burning: true }]);
  }, []);
  const [dragonfire, setDragonfire] = useState<{ cast: WaitFlight; flames: ReturnType<typeof dragonfireFlames> }>();
  const [waitMeteor, setWaitMeteor] = useState<{ cast: WaitFlight; heroes: CombatState['heroes'] }>();
  const waitMeteorTimers = useRef<number[]>([]);
  useEffect(() => () => waitMeteorTimers.current.forEach(timer => window.clearTimeout(timer)), []);
  const baseCombat = cardHits.isPlaying ? cardHits.shown : heroTurn.shown;
  const combat = waitMeteor && waitMeteor.cast === waitFlight
    ? { ...baseCombat, heroes: waitMeteor.heroes } : baseCombat;
  const crimsonTargets = useMemo(() => {
    const pending = realCombat.pendingWaitPlays?.find(play => play.cardId === CRIMSON_EXPLOSION_CARD);
    return pending ? waitLandingTargets(realCombat, pending) : [];
  }, [realCombat]);
  const sunAmbience = useRef<ReturnType<typeof createKemorSunAmbience> | null>(null);
  const sunAmbienceLevel = isPaused || isSettingsOpen || respiteActive || combat.player.hp <= 0 ? 0 :
    Math.max(0, ...combat.heroes.map(unit =>
      unit.heroId === 'kemor' && unit.hp > 0 && (unit.ruthlessSun === 1 || unit.ruthlessSun === 2)
        ? unit.ruthlessSunPower ?? unit.ruthlessSun : 0));
  useEffect(() => () => { sunAmbience.current?.dispose(); sunAmbience.current = null; }, []);
  useEffect(() => {
    const level = viewRef.current?.closest('[inert]') ? 0 : sunAmbienceLevel;
    if (level > 0 && !sunAmbience.current) sunAmbience.current = createKemorSunAmbience();
    sunAmbience.current?.setLevel(level);
  }, [sunAmbienceLevel]);
  const slothCharging = !respiteActive && combat.player.hp > 0 && combat.heroes.some(unit => {
    if (unit.heroId !== 'sloth' || unit.hp <= 0 || unit.stunTurns) return false;
    const action = heroTurn.acting.get(unit.uid);
    if (action?.moveName === 'Adamantium Inertia: Shatter' && !action.isCharging) return false;
    return !!unit.inertiaReady || action?.moveName === 'Adamantium Inertia';
  });
  useEffect(() => {
    if (slothCharging && !viewRef.current?.closest('[inert]')) return playSlothChargeRumble();
  }, [slothCharging]);
  const volley = heroTurn.heavenVolley;
  const heavenVolley = volley?.sealOffset === undefined ? volley : undefined;
  const apostlesVolley = volley?.sealOffset !== undefined ? volley : undefined;
  const gateImpactIndex = useRef(-1);
  useLayoutEffect(() => { gateImpactIndex.current = volley?.index ?? -1; }, [volley]);
  const afterglow = useGateAfterglow(heavenVolley?.sealOffset === undefined && heavenVolley?.index === HEAVEN_GATES_PROJECTILE_COUNT - 1 ? heavenVolley.seed : undefined);
  const activeGates = combat.heavenGates && combat.heroes.some(unit => unit.uid === combat.heavenGates?.actorUid && unit.hp > 0)
    ? combat.heavenGates : undefined;
  const gateSeed = heavenVolley?.seed ?? activeGates?.seed ?? afterglow;
  const apostlesGate = combat.apostlesGate;
  const apostlesSeed = apostlesVolley?.seed ?? apostlesGate?.seed;
  const trainingTogglesDisabled = heroTurn.isPlaying || cardHits.isPlaying;
  const { autoEnd, bossIntros, battleMusic, controls: settingInputs } = useGameSettings(false, trainingSettings && {
    ...(trainingSettings.immortal && { immortal: { ...trainingSettings.immortal, disabled: trainingTogglesDisabled } }),
    ...(trainingSettings.infiniteEnergy && { infiniteEnergy: { ...trainingSettings.infiniteEnergy, disabled: trainingTogglesDisabled } }),
    ...(trainingSettings.aloftHeight && {
      aloftHeight: { ...trainingSettings.aloftHeight, disabled: trainingSettings.aloftHeight.disabled || trainingTogglesDisabled },
    }),
  });
  const bossMusicId = bossMusicLeadOf(combat.heroes, combat.fallen);
  const previousCombat = useRef(combat);
  // Last Hedge Wizard action that sounded, so one cast plays once across its beats.
  const soundedWizardCast = useRef<HeroAction | undefined>(undefined);
  const burstSoundSeen = useRef({ player: -1, heroes: -1 });
  const incomingAttackTimers = useRef(new Set<number>());
  const knockbackLens = useRef<HTMLDivElement>(null);
  const iceCrack = useRef<SVGSVGElement>(null);
  const blockSound = useRef({ index: 0, nextAt: 0, lastHitAt: -Infinity });
  const impactCard = useRef<CardId | undefined>(undefined);
  const musicVolume = useSyncExternalStore(subscribeVolume, () => getVolume('music'));
  const sfxVolume = useSyncExternalStore(subscribeVolume, () => getVolume('sfx'));
  const mapName = MAP_NAMES[terrainIndex % MAP_NAMES.length] ?? MAP_NAMES[0] ?? '';
  const bossArena = trainingArenaOverride !== undefined ? trainingArenaOverride ?? undefined : bossArenaOf(
    realCombat.heroes.map(unit => unit.heroId),
    realCombat.fallen.map(unit => unit.heroId)
  );
  const raptureBeat = heroTurn.judgmentBeat ?? (combat.heroes.some(unit => unit.raptureReady) ? -1 : undefined);
  const cataclysmSeal = realCombat.pendingWaitPlays?.find(spell => spell.cardId === CATACLYSM_CARD);
  const cataclysmLasting = combat.lastingPlays?.some(spell => spell.cardId === CATACLYSM_CARD);
  const cataclysmHeat = cataclysm || cataclysmLasting ? .85 : cataclysmSeal
    ? .24 + .64 * Math.min(1, sealedTurnsOf(cataclysmSeal, realCombat.turn) / (getCard(CATACLYSM_CARD).waitTurns ?? 2))
    : 0;
  const corruptedSunActive = !!combat.lastingPlays?.some(active => active.cardId === 'corruptedSun');
  const whiteout = combat.lastingPlays?.find(active => active.cardId === 'whiteout');
  useMapAudio({
    mapId: mapName,
    musicContinuity,
    whiteoutActive: !!whiteout && !respiteActive,
    respiteActive,
    raptureSealActive: raptureBeat === -1 || raptureBeat === MIKHAEL_RAPTURE_STAR_FLARE,
    active: realCombat.player.hp > 0 && !musicMuted,
    bossActive: bossMusicId !== undefined || trainingArenaOverride != null,
    bossMusicId,
    bossAmbience: bossArena?.ambience,
    alternateBattle: battleMusic === 'orchestral',
    musicVolume: musicVolume / 100,
    sfxVolume: sfxVolume / 100,
  });
  useEffect(() => {
    const pending = incomingAttackTimers.current;
    return () => { pending.forEach(window.clearTimeout); pending.clear(); };
  }, []);
  const { wisps: enemyDust, start: trailDust } = useEnemyDustTrail();
  useEffect(() => {
    const before = previousCombat.current;
    previousCombat.current = combat;
    if (before === combat || viewRef.current?.closest('[inert]')) return;
    const after = (delay: number, cue: () => void) => {
      const pending = incomingAttackTimers.current;
      const timer = window.setTimeout(() => { pending.delete(timer); cue(); }, delay);
      pending.add(timer);
    };
    // Stagger simultaneous defeat cues instead of stacking all voices at once.
    fallenWithDeathVoice(before.heroes, combat.heroes).forEach(({ heroId }, index) => {
      if (index === 0) playUnitDeath(heroId);
      else after(index * 105, () => playUnitDeath(heroId));
    });
    if (before.player.hp > 0 && combat.player.hp <= 0) {
      const playPlayerDeath = () => playSound('playerDeath', 1, .96);
      // Follow the lethal projectile or dive to its on-screen contact.
      if (incomingImpactDelay) after(incomingImpactDelay, playPlayerDeath);
      else playPlayerDeath();
    }
    if (heroTurn.isPlaying && combat.heroes.some(unit => unit.heroId === 'grandGriffon' &&
      unit.statuses.aloft > 0 && before.heroes.some(old => old.uid === unit.uid && old.statuses.aloft <= 0))) {
      playSound('griffonTakeoff', 1, .95);
    }
    if (heroTurn.bladeStep) playSwordSwing(false, 1.08);
    if (heroTurn.arrowStep) {
      const shooter = combat.heroes.find(unit => unit.uid === heroTurn.arrowStep?.actorUid);
      const grapeshot = heroTurn.arrowStep.move?.name === DWARF_CANNON_GRAPESHOT;
      after(HERO_SHOT_RELEASE_MS, () => {
        if (shooter?.heroId === 'dwarfCannon') playSound('cannonFire', grapeshot ? 1.12 : 1, grapeshot ? .72 : 1);
        else if (shooter?.heroId === 'dwarfMusketeer') playSound('musketFire', 1, .9);
        else if (shooter && BOLT_SHOOTERS.has(shooter.heroId)) playSound('boltRelease', shooter.heroId === 'ballista' ? .86 : 1, .9);
        else playSound(shooter?.heroId === 'archangelMikhael' ? 'tempestSpear' : 'arrow', .99, .84);
      });
    }
    // RELOAD CUE: a bolt unit finished its Reload turn (pending flag cleared while it is still alive).
    if (heroTurn.isPlaying && combat.heroes.some(unit => !unit.boltReloadPending &&
      before.heroes.some(old => old.uid === unit.uid && old.boltReloadPending))) {
      playSound('crossbowReload', 1, .85);
    }
    // HEDGE WIZARD CAST CUE: its spells (everything but Mana Shield) flash like an old camera.
    const wizardCast = heroTurn.isPlaying ? combat.heroes.map(unit => unit.heroId === 'hedgeWizard' ? heroTurn.acting.get(unit.uid) : undefined)
      .find(action => HEDGE_WIZARD_SPELLS.has(action?.moveName ?? '')) : undefined;
    if (wizardCast && wizardCast !== soundedWizardCast.current) playSound('hedgeWizardCast', 1, .85);
    soundedWizardCast.current = wizardCast;
    // PIN CUE: any unit, either side, newly gains or adds Pin.
    const gainedPin = (now: { uid?: number; statuses: { pin: number } }, old?: { statuses: { pin: number } }) => !!old && now.statuses.pin > old.statuses.pin;
    if (gainedPin(combat.player, before.player) ||
      combat.heroes.some(unit => gainedPin(unit, before.heroes.find(old => old.uid === unit.uid)))) {
      after(incomingImpactDelay, () => playSound('pinTrap', 1, .85));
    }
    // Sound the moment a visible unit vanishes, not while Cloak ticks down.
    if ((!isCloaked(before.player) && isCloaked(combat.player)) ||
      combat.heroes.some(unit => isCloaked(unit) && before.heroes.some(old => old.uid === unit.uid && !isCloaked(old)))) {
      playSound('cloakVanish', 1, .86);
    }
    if (combat.player.statuses.rush > before.player.statuses.rush) playSound('rush', 1, .82);
    const enemyGains = enemyGainCues(before.heroes, combat.heroes);
    const stagArmoredUp = combat.heroes.some(unit => unit.heroId === 'winterfallStag' && before.heroes.some(old =>
      old.uid === unit.uid && (unit.statuses.armor > old.statuses.armor ||
        ((heroTurn.acting.get(unit.uid)?.moveName === 'Lock the Plates' || heroTurn.acting.get(unit.uid)?.moveName === 'Iron Refit') &&
          armorOf(unit) > armorOf(old)))));
    if (combat.player.guard > before.player.guard) playSound('guardSet', 1, .8);
    else if (enemyGains.guard && !stagArmoredUp) playSound('guardSet', 1, .75);
    if (stagArmoredUp) playSound('armorUp', .84, .99);
    // The player gets the same barrier activation cue as Kemor on a stack gain.
    const gainedInvincible = combat.player.statuses.invincible > before.player.statuses.invincible;
    if (gainedInvincible || enemyGains.major) playSound('enemyMajorBuff', 1, gainedInvincible ? .85 : .66);
    if (combat.player.statuses.armor > before.player.statuses.armor) playSound('armorUp', 1, .85);
    const healed = combat.player.hp - before.player.hp;
    if (healed > 0 || (combat.player.consumeHeals ?? 0) > (before.player.consumeHeals ?? 0)) {
      // MIGHTY HEAL: a heal of 20%+ max HP (a channeled Curaga) plays louder, with a power-up swell under it.
      const isMightyHeal = healed >= combat.player.maxHp * MIGHTY_HEAL_FRACTION;
      playSound('heal', 1, isMightyHeal ? 1 : .82);
      if (isMightyHeal) playSound('cleansePowerUp', .8, .9);
    }
    else if (combat.heroes.some(unit => before.heroes.some(old => old.uid === unit.uid && unit.hp > old.hp)))
      playSound('heal', 1, .65);
    const id = impactCard.current;
    const card = id ? getCard(id) : undefined;
    if (!heroTurn.isPlaying && card && before.travelRows === combat.travelRows) {
      const pulls = card.effects.some(effect => effect.kind === 'pull');
      const pushes = card.effects.some(effect => effect.kind === 'push');
      const relocates = card.effects.some(effect => effect.kind === 'displacement');
      if (pulls || pushes || relocates) {
        const displaced = combat.heroes.filter(unit => {
          const old = before.heroes.find(prior => prior.uid === unit.uid);
          if (!old || unit.hp <= 0 || isAloft(unit)) return false;
          const direction = rowDepth(unit.row) - rowDepth(old.row);
          if (direction < 0) return pulls || relocates;
          if (direction > 0) return pushes || relocates;
          return unit.col !== old.col || unit.inReserve !== old.inReserve;
        });
        trailDust(displaced.map(unit => unit.uid));
      }
    }
    const recoil = playerKnockbackCue(before, combat, heroTurn.knockbackElement);
    const push = card?.effects.find(effect => effect.kind === 'push');
    const targetPushed = !heroTurn.isPlaying && push &&
      combat.heroes.some(unit => before.heroes.some(old =>
        old.uid === unit.uid && (rowDepth(unit.row) > rowDepth(old.row) || unit.col !== old.col)));
    if (recoil) {
      const cue = () => {
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        playSound(recoil.ice ? 'playerIceKnockback' : 'playerKnockbackSwoosh', 1, .85);
        if (recoil.ice && iceCrack.current) showPlayerIceCrack(iceCrack.current, recoil.distance, reduced);
        const lens = knockbackLens.current;
        if (!lens || reduced || recoil.distance <= 0) return;
        lens.getAnimations().forEach(animation => animation.cancel());
        lens.animate(
          [{ opacity: 0 }, { opacity: 1, offset: .23 }, { opacity: 0 }],
          { duration: recoil.distance > 1 ? 310 : 235, easing: 'ease-out' },
        );
      };
      if (incomingImpactDelay) after(incomingImpactDelay, cue);
      else cue();
    }
    if (cardHits.knockbackImpact?.length) playKnockbackImpact();
    else if (targetPushed && push.noImpactDamage) playSound('pushSlide', 1, .82);
    // Pure Knockback and sideways shoves don't get a separate damage beat.
    else if (targetPushed && !cardHits.knockbackImpactNext) playKnockbackImpact();
    // The row/column changes at the start of the visual slide. Compare
    // against the previous beat to keep attack lunges and the final commit quiet.
    if (heroTurn.isPlaying) {
      const moved = combat.heroes.filter(unit => unit.hp > 0 && before.heroes.some(old =>
        old.uid === unit.uid && (old.row !== unit.row || old.col !== unit.col)));
      if (moved.length) {
        const rate = [.88, .92, .95][moved[0]!.uid % 3] ?? .92;
        if (!heroTurn.isMikhaelDescent && moved.some(unit => unit.heroId === 'archangelMikhael')) playSound('charge', 1, .82);
        if (moved.some(unit => unit.heroId === 'sloth')) playSound('slothFootstep', 1, .88);
        const kemorFlight = (unit: (typeof moved)[number]) => unit.heroId === 'kemor' &&
          [KEMOR_MOVES.land, KEMOR_MOVES.soar].some(move => move === heroTurn.acting.get(unit.uid)?.moveName);
        if (moved.some(unit => unit.heroId !== 'archangelMikhael' && unit.heroId !== 'sloth' && !kemorFlight(unit)))
          playSound('enemyStep', rate, .68);
      }
    }
    const damaged = combat.heroes.filter(unit => {
      const old = before.heroes.find(prior => prior.uid === unit.uid);
      if (!old || unit.hp >= old.hp) return false;
      if ((unit.burnDamageTaken ?? 0) > (old.burnDamageTaken ?? 0)) return false;
      // Poison and Hex ticks get their own cue from the status pop.
      return !(heroTurn.isPlaying && unit.statuses.burn >= old.statuses.burn &&
        ((unit.poisonDamageTaken ?? 0) > (old.poisonDamageTaken ?? 0) || unit.statuses.hex !== old.statuses.hex));
    });
    const criticalImpact = damaged.some(unit => before.heroes.some(old => old.uid === unit.uid && didTakeCriticalHit(old, unit)));
    if (damaged.length && !cardHits.knockbackImpact?.length && !(card && isAreaFireSpell(card) && !heroTurn.isPlaying) && (criticalImpact || !card || !usesShockCue(card))) {
      const heavy = id === 'siegeBlast' || id === 'hurlAside' || !!card?.effects.some(effect => effect.kind === 'damage' && effect.amount >= 12);
      const light = !!card?.effects.some(effect => effect.kind === 'damage' && effect.amount <= 4);

      const gain = impactGain(card?.type === 'melee' && card.edge !== 'sharp' ? .92 : .76, criticalImpact);
      playCombatImpact(card?.type, card?.element, card?.edge, gain, heavy, light);
    }
    if (combat.heroes.some(unit => (!reinforcementWave || !arrivalDelays.has(unit.uid)) &&
      !before.heroes.some(old => old.uid === unit.uid))) playSound('move', .85, .65);
  }, [combat, reinforcementWave, arrivalDelays, cardHits.knockbackImpact, cardHits.knockbackImpactNext, heroTurn.attackType, heroTurn.arrowStep,
    heroTurn.bladeStep, heroTurn.bossImpact, heroTurn.acting, heroTurn.isPlaying, heroTurn.isMikhaelDescent, heroTurn.knockbackElement, incomingImpactDelay, trailDust]);
  // A BOSS MOVE WITH A SOUND OF ITS OWN (content/bossMoveCues) SOUNDS AS ITS BEAT BEGINS
  useEffect(() => {
    if (viewRef.current?.closest('[inert]')) return;
    const judgmentBeat = heroTurn.judgmentBeat;
    if (judgmentBeat !== undefined) {
      if (judgmentBeat === MIKHAEL_RAPTURE_SKY_OPEN) {
        playSound('tempestSkyBreaker', .84, .54);
        playSound('mikhaelRaptureBeam', 1, .88);
      }
      // THE LAST PULSE ENDS THE BEAM WITH A SHOCKWAVE
      if (judgmentBeat >= 0 && heroTurn.judgmentClosing) playSound('mikhaelRaptureShockwave', 1, .92);
      return;
    }
    const skyBeat = heroTurn.skyChargeBeat;
    if (skyBeat !== undefined) {
      if (skyBeat < 0) playSound('tempestCharge', 1.04, .72);
      else if (skyBeat < 2) playSound('griffonDiveWhoosh', skyBeat === 0 ? 1.24 : 1.13, .68);
      return;
    }
    if (heroTurn.isMikhaelDescent) {
      playSound('mikhaelAttackDescent', 1, .84);
      return;
    }
    const cue = beatCueOf(heroTurn.cueBeat);
    if (cue) playSound(cue.sound, cue.rate ?? 1, cue.gain);
    const sun = heroTurn.cueBeat?.move?.effects.find(effect => effect.kind === 'ruthlessSun');
    if (heroTurn.cueBeat?.isCharge && sun?.stage === 3) {
      const launch = () => playSound('kemorSunLaunch', 1, .95);
      const timer = window.setTimeout(launch, ruthlessSunThrowMs(sun.power));
      return () => window.clearTimeout(timer);
    }
  }, [heroTurn.cueBeat, heroTurn.isMikhaelDescent, heroTurn.skyChargeBeat, heroTurn.judgmentBeat, heroTurn.judgmentClosing]);
  const previousInvincibleFrame = useRef(combat);
  useEffect(() => {
    const before = previousInvincibleFrame.current;
    previousInvincibleFrame.current = combat;
    if (viewRef.current?.closest("[inert]")) return;
    const selfBlocked = invincibleImpactOf(before.player, combat.player);
    const enemyImpacts = combat.heroes.map(unit =>
      invincibleImpactOf(before.heroes.find(prior => prior.uid === unit.uid), unit));
    if (!selfBlocked && !enemyImpacts.some(Boolean)) return;
    const sound = selfBlocked === 'break' || enemyImpacts.includes('break') ? 'invincibleBreak' : 'invincibleBlock';
    const cue = () => playSound(sound, 1, .88);
    // Outgoing card beats arrive at contact. Incoming projectiles may still be in flight.
    if (selfBlocked && incomingImpactDelay > 0) {
      const pending = incomingAttackTimers.current;
      const timer = window.setTimeout(() => { pending.delete(timer); cue(); }, incomingImpactDelay);
      pending.add(timer);
    } else cue();
  }, [combat, incomingImpactDelay]);
  const bossEntrance = useBossEntrance(combat.heroes, bossIntros);
  const isAnimating = heroTurn.isPlaying || cardHits.isPlaying;
  const summonSkills = useMemo(() => isAnimating ? undefined : plannedSummonSkills(realCombat), [isAnimating, realCombat]);
  const { damage: incomingDamage, hex: hexDamage } = useMemo(() =>
    heroTurn.isPlaying ? { damage: 0, hex: 0 } : forecastEnemyDamage(realCombat), [heroTurn.isPlaying, realCombat]);
  const lethal = useMemo(() => realCombat.player.hp > 0 && endTurn(realCombat).player.hp <= 0, [realCombat]);
  // The card played last: its type colours its damage numbers, and a
  // Magic card's element shapes its bursts.
  const [lastCard, setLastCard] = useState<{
    type: CardType;
    element?: MagicElement | undefined;
    edge?: MeleeEdge | undefined;
    burnOnlyFire: boolean;
    centralFire?: boolean;
    areaFire: boolean;
    barrelBlast?: boolean;
    compactFire: boolean;
    meteorPoints?: ReadonlyMap<number, { x: number; y: number }> | undefined;
    amplifiesShock: boolean;
    /** 3+ cost Magic: a light pillar per target, or one board-wide laser. */
    lightPillar?: LightPillarMode | undefined;
    /** Turns a Channel spell charged before it fired: tints, slows and deepens its pillar. */
    channelHeat?: number | undefined;
  }>();
  // Speed lines for every movement, Rampage Charges included.
  const burst = useMovementBurst(combat);
  // Momentum popup on every Momentum rise, Charge or not.
  const momentumFeedback = useMomentumFeedback(combat);
  useEffect(() => {
    if (!burst || burst.label || viewRef.current?.closest('[inert]')) return;
    playSound(burst.move === 'backStep' ? 'backstep' : 'charge', 1, .82);
  }, [burst]);
  // Recent hits, so damage numbers are sized against a typical hit.
  const [hitHistory] = useState(() => new HitHistory());
  const { pops: moveFails, show: showMoveFail } = useMoveFailPops();
  const { shots, sweeps, dusts, fire: fireShots, swing, slashVillain } = usePlayerShots();
  const arrowFrame = heroTurn.nextDemonArrow?.state;
  const arrowUid = heroTurn.nextDemonArrow?.targetUid;
  const arrowDelay = heroTurn.nextDemonArrow?.delay;
  const volleyOrigin = useRef<Point | undefined>(undefined);
  useEffect(() => {
    if (!arrowFrame || arrowUid === undefined) return;
    const card = viewRef.current?.querySelector('[data-lasting-card="winterbindArrow"], [data-wait-slot] [data-card-id="winterbindArrow"]');
    const box = card?.getBoundingClientRect();
    if (box?.width) volleyOrigin.current = { x: box.left + box.width / 2, y: box.top + box.height * .3 };
    fireShots({ kind: 'demonArrow', hits: 1, targetUids: [arrowUid], startDelayMs: arrowDelay ?? 0, ...(volleyOrigin.current && { origin: volleyOrigin.current }) });
  }, [arrowFrame, arrowUid, arrowDelay, fireShots]);
  // HEX VOLLEY: a Lasting Hex card (Calamity) going off sends its banshees
  // in from random points just off the screen's edges, one per cursed unit,
  // one wave per impact (Sam, 2026-12-05).
  // PANIC AMBIENCE: a muffled crowd loops while Panic is active, fading out when it ends.
  const panicActive = !!combat.lastingPlays?.some((play) => play.cardId === 'winterTithe');
  useEffect(() => (panicActive ? holdPanicAmbience() : undefined), [panicActive]);
  // LASTING PULSE SOUNDS: a Lasting card with its own cue (Cursed Doll, Panic) plays it as it goes off.
  const lastingPulse = heroTurn.nextLastingPulse;
  useEffect(() => {
    if (lastingPulse) playLastingPulseSound(lastingPulse.cardId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastingPulse?.key]);
  const hexVolley = heroTurn.nextHexVolley;
  useEffect(() => {
    if (!hexVolley) return;
    hexVolley.waves.forEach((hits, wave) => hits.forEach(({ uid, sent }) =>
      fireShots({ kind: 'hex', hits: 1, targetUids: [uid], curseAmounts: [sent], origin: offscreenPoint(), startDelayMs: hexVolley.delay + wave * LASTING_IMPACT_MS })));
    // Fire once per volley (its key), not on every re-render of the same beat.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hexVolley?.key, fireShots]);
  // True while your shots fly, before the card lands.
  const [isShooting, setIsShooting] = useState(false);


  useLayoutEffect(() => {
    if (!waitFlight) return;
    const card = getCard(waitFlight.spell.cardId);
    impactCard.current = waitFlight.spell.cardId;
    const earnedHeat = channelHeatOf(channelPercentOf(waitFlight.spell, waitFlight.before.turn));
    let active = true;
    // Publish the visual metadata after this layout pass, before the seal launches.
    queueMicrotask(() => {
      if (!active) return;
      setLastCard({
        ...card,
        areaFire: isAreaFireSpell(card) && waitFlight.spell.cardId !== 'funeralStar' && waitFlight.spell.cardId !== CATACLYSM_CARD,
        centralFire: waitFlight.spell.cardId === 'funeralStar' || waitFlight.spell.cardId === CATACLYSM_CARD,
        compactFire: waitFlight.targets.length >= DENSE_FIRE_TARGETS,
        burnOnlyFire: card.element === 'fire' && !card.effects.some(effect => effect.kind === 'damage'),
        amplifiesShock: card.effects.some(effect => effect.kind === 'amplify' && effect.status === 'shock'),
        lightPillar: lightPillarModeOf(card),
        channelHeat: isChannelSpell(waitFlight.spell)
          ? (waitFlight.spell.cardId === 'spiritBomb' ? spiritBombChargeOf(earnedHeat).heat : earnedHeat)
          : undefined,
      });
      const isSelfChannel = isChannelSpell(waitFlight.spell) && !card.effects.some(effect => effect.kind === 'damage') && waitFlight.spell.cardId !== CRIMSON_EXPLOSION_CARD;
      if (isSelfChannel) setSelfSeal({ id: waitFlight.spell.id + ':' + performance.now(), heat: earnedHeat, ms: waitMotion(waitFlight.spell.cardId).total + SELF_SEAL_LINGER_MS });
    });
    return () => { active = false; };
  }, [waitFlight]);

  // COUNTDOWN TICK: each new turn, the seal's cast sound replays while any Wait or Channel seal is still
  // counting down, pitched deeper (and a bit louder) for each turn the longest-held seal has charged.
  const seenTurn = useRef(realCombat.turn);
  useEffect(() => {
    const previous = seenTurn.current;
    seenTurn.current = realCombat.turn;
    const pending = realCombat.pendingWaitPlays ?? [];
    if (realCombat.turn <= previous || !pending.length || viewRef.current?.closest('[inert]')) return;
    const level = Math.min(COUNTDOWN_MAX_LEVEL, Math.max(1, ...pending.map(spell => sealedTurnsOf(spell, realCombat.turn))));
    playSound('mikhaelSealReveal', SEAL_CAST_RATE - level * COUNTDOWN_PITCH_DROP, .5 + level * .08);
    const fireLevel = Math.max(0, ...pending.map(spell => {
      const card = getCard(spell.cardId);
      return card.element === 'fire' && isChannelSpell(spell) ? sealedTurnsOf(spell, realCombat.turn) : 0;
    }));
    if (fireLevel > 0) playFireCue('burnTick', Math.min(.3, .14 + fireLevel * .035));
  }, [realCombat.turn, realCombat.pendingWaitPlays]);

  // A newly paid spell sounds as its seal grows over its slot.
  const seenWaits = useRef(realCombat.pendingWaitPlays);
  useEffect(() => {
    const previous = seenWaits.current;
    seenWaits.current = realCombat.pendingWaitPlays;
    if (viewRef.current?.closest('[inert]')) return;
    const newSeals = realCombat.pendingWaitPlays?.filter(spell =>
      !isBlackNoteCard(spell.cardId) && !previous?.some(old => old.id === spell.id)) ?? [];
    if (!newSeals.length) return;
    playSound('mikhaelSealReveal', SEAL_CAST_RATE, .62);
    if (newSeals.some(spell => {
      const card = getCard(spell.cardId);
      return card.element === 'fire' && isChannelSpell(spell);
    })) playFireCue('burnTick', .16);
  }, [realCombat.pendingWaitPlays]);

  /** Draw the usual elemental projectiles during the release flight. */
  const launchCataclysm = useCallback((order: readonly number[], flight: number, reduced: boolean, simultaneous = false) => {
      const view = viewRef.current;
      const id = 'cataclysm:' + performance.now();
      const size = Math.min(154, Math.max(82, (view?.clientWidth ?? 800) * .14));
      const strikes = order.flatMap((uid, index) => {
        const unit = view?.querySelector(`[${HERO_UID_ATTR}="${uid}"]`);
        const box = (unit?.querySelector(`[${HERO_ANCHOR_ATTR}]`) ?? unit)?.getBoundingClientRect();
        if (!box?.width) return [];
        return [{ id: id + ':' + uid, point: { x: box.left + box.width / 2, y: box.bottom }, size, delay: reduced || simultaneous ? 0 : meteorDelayOf(index) }];
      });
      if (strikes.length) setCataclysm({ id, strikes, flight, reduced });
      return strikes.length > 0;
  }, []);

  const cataclysmPulseKey = useRef<string>(undefined);
  useEffect(() => {
    if (lastingPulse?.cardId !== CATACLYSM_CARD || !lastingPulse.before ||
      cataclysmPulseKey.current === lastingPulse.key || viewRef.current?.closest('[inert]')) return;
    cataclysmPulseKey.current = lastingPulse.key;
    const { flight, reduced } = waitMotion(CATACLYSM_CARD);
    const targets = cardAreaTargets(lastingPulse.before.heroes, CATACLYSM_CARD).map(unit => unit.uid);
    if (launchCataclysm(targets, flight, reduced, true)) raiseSpellAtmosphere('fire', getCard(CATACLYSM_CARD).cost);
  }, [lastingPulse, launchCataclysm, raiseSpellAtmosphere]);

  const fireWaitShots = useCallback((cast: WaitFlight, origin: Point) => {
    const card = getCard(cast.spell.cardId);
    if (card.type === 'magic') {
      raiseSpellAtmosphere(card.element ?? 'arcane', Math.max(1, card.cost) + sealedTurnsOf(cast.spell, cast.before.turn) * .75);
    }
    if (cast.spell.cardId === 'spiritBomb') {
      const uid = cast.targets[0];
      const unit = uid === undefined ? undefined : viewRef.current?.querySelector(`[${HERO_UID_ATTR}="${uid}"]`);
      const box = (unit?.querySelector(`[${HERO_ANCHOR_ATTR}]`) ?? unit)?.getBoundingClientRect();
      const turns = sealedTurnsOf(cast.spell, cast.before.turn);
      // A fresh id per drop: wait ids repeat across fights, and a reused key would keep the old finished bomb.
      if (box?.width) setSpiritBomb({
        id: cast.spell.id + ':' + performance.now(), point: { x: box.x + box.width / 2, y: box.bottom },
        turns, ...waitMotion('spiritBomb', turns),
        grid: viewRef.current?.querySelector<HTMLElement>(`[${FIELD_ATTR}]`) ?? null,
      });
      return;
    }
    if (cast.spell.cardId === CRIMSON_EXPLOSION_CARD) {
      // MAX CHANNEL: only a Channel that charged every turn earns the flash and shake.
      const sealed = sealedTurnsOf(cast.spell, cast.before.turn);
      const channelTurns = card.waitTurns ?? 1;
      setCrimsonStrike({
        id: cast.spell.id + ':' + performance.now(), circles: crimsonCirclesOf(sealed, channelTurns),
        isMaxed: sealed >= channelTurns, targets: cast.targets, ...waitMotion(cast.spell.cardId),
      });
      return;
    }
    if (cast.spell.cardId === 'soulLance') {
      const uid = cast.targets.at(-1);
      const unit = uid === undefined ? undefined : viewRef.current?.querySelector(`[${HERO_UID_ATTR}="${uid}"]`);
      const box = (unit?.querySelector(`[${HERO_ANCHOR_ATTR}]`) ?? unit)?.getBoundingClientRect();
      // The circle opens on the villain's portrait, and the beam fires from the character.
      const villain = viewRef.current?.querySelector(`[${VILLAIN_ANCHOR_ATTR}]`)?.getBoundingClientRect();
      const from = villain?.width ? { x: villain.left + villain.width / 2, y: villain.top + villain.height / 2 } : origin;
      if (box?.width) setSoulBeam({
        id: cast.spell.id + ':' + performance.now(), from,
        to: { x: box.x + box.width / 2, y: box.y + box.height / 2 }, ...waitMotion('soulLance'),
      });
      return;
    }
    if (cast.spell.cardId === MAGMA_SPEAR_CARD) {
      // The spear leaves the villain's portrait and flies straight through each target in hit order.
      const view = viewRef.current;
      const villain = view?.querySelector(`[${VILLAIN_ANCHOR_ATTR}]`)?.getBoundingClientRect();
      const from = villain?.width ? { x: villain.left + villain.width / 2, y: villain.top + villain.height / 2 } : origin;
      const points = cast.targets.flatMap(uid => {
        const unit = view?.querySelector(`[${HERO_UID_ATTR}="${uid}"]`);
        const box = (unit?.querySelector(`[${HERO_ANCHOR_ATTR}]`) ?? unit)?.getBoundingClientRect();
        return box?.width ? [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }] : [];
      });
      const { flight, reduced } = waitMotion(MAGMA_SPEAR_CARD);
      const plan = planMagmaSpear(from, points, flight, { width: window.innerWidth, height: window.innerHeight });
      if (plan) setMagmaSpear({ id: cast.spell.id + ':' + performance.now(), plan, reduced });
      return;
    }
    if (cast.spell.cardId === 'funeralStar') {
      const board = viewRef.current?.querySelector(`[${FIELD_ATTR}]`)?.getBoundingClientRect();
      if (board?.width) {
        const { flight, reduced } = waitMotion('funeralStar');
        setFuneralStar({
          // Never the bare spell id: the release card is keyed by it, and twin keys duplicated the meteor.
          id: 'funeral:' + cast.spell.id + ':' + performance.now(), flight, reduced,
          channelLevel: sealedTurnsOf(cast.spell, cast.before.turn), size: Math.max(180, Math.min(480, board.width * .68)),
          point: { x: board.left + board.width * FUNERAL_LANDING.x, y: board.top + board.height * FUNERAL_LANDING.y },
        });
      }
      return;
    }
    if (cast.spell.cardId === CATACLYSM_CARD) {
      const { flight, reduced } = waitMotion(CATACLYSM_CARD);
      const order = meteorTargetOrder(cast.before, cast.targets);
      launchCataclysm(order, flight, reduced);
      if (!reduced && order.length > 1) {
        waitMeteorTimers.current.forEach(timer => window.clearTimeout(timer));
        waitMeteorTimers.current = meteorImpactBeats(cast.before, cast.resolved, order).map((beat, index) =>
          window.setTimeout(() => setWaitMeteor({ cast, heroes: beat.heroes }), flight + meteorDelayOf(index)));
      }
      return;
    }
    if (cast.spell.cardId === DRAGONFIRE_CARD) {
      const lanes = dragonfireLanes(cast.before, cast.resolved);
      const view = viewRef.current;
      if (view) setDragonfire({ cast, flames: dragonfireFlames(view, lanes) });
      const contacts = lanes.flatMap((uids, lane) => uids.map((uid, i) => ({
        uid, at: dragonfireContact(lane, i, uids.length),
      }))).sort((a, b) => a.at - b.at);
      waitMeteorTimers.current.forEach(timer => window.clearTimeout(timer));
      waitMeteorTimers.current = contacts.length ? meteorImpactBeats(cast.before, cast.resolved, contacts.map(contact => contact.uid))
        .map((beat, i) => window.setTimeout(() => setWaitMeteor({ cast, heroes: beat.heroes }), contacts[i]!.at)) : [];
      return;
    }
    const damage = card.effects.find(effect => effect.kind === 'damage');
    const areaFire = isAreaFireSpell(card);
    if (card.type !== 'magic' || (!damage && !areaFire) || !cast.targets.length) return;
    const power = areaFire ? new Map(cast.before.heroes.map(unit => {
      const final = cast.resolved.heroes.find(hero => hero.uid === unit.uid) ?? cast.resolved.fallen?.find(hero => hero.uid === unit.uid);
      return [unit.uid, final ? fireballPowerOf(unit.statuses.burn, final.statuses.burn, final.damageTaken - unit.damageTaken, unit.maxHp) : 0];
    })) : undefined;
    const shower = isBurnMeteorShower(card);
    const order = shower ? meteorTargetOrder(cast.before, cast.targets) : [...cast.targets];
    const waves = !areaFire && damage?.target === 'all' ? Math.min(damage.hits, cast.impacts?.length ?? 1) : 1;
    const destinations = fireShots({
      origin, kind: areaFire ? 'fireball' : 'bolt', element: card.element,
      targetUids: order, hits: waves, firePower: power, meteorShower: shower,
      ...(waves > 1 && { waveStaggerMs: LASTING_IMPACT_MS, startDelayMs: Math.max(0, waitMotion(cast.spell.cardId).flight - flightTimeOf('bolt')) }),
    });
    if (destinations?.size) setLastCard(current => current && { ...current, meteorPoints: destinations });
    if (shower && order.length > 1) {
      waitMeteorTimers.current.forEach(timer => window.clearTimeout(timer));
      waitMeteorTimers.current = meteorImpactBeats(cast.before, cast.resolved, order).map((beat, i) =>
        window.setTimeout(() => setWaitMeteor({ cast, heroes: beat.heroes }), flightTimeOf('fireball') + meteorDelayOf(i)));
    }
  }, [fireShots, launchCataclysm, raiseSpellAtmosphere]);

  const routeAction = useCallback(
    (action: RunAction, origin?: CardBox) => {
      if (waitTimer.current !== undefined) return;
      if (allowCombatAction && !allowCombatAction(action)) return;
      // AMBUSH: nothing but the heroes' opening strike (an end turn) until it has played.
      if (realCombat.ambushStrike && action.type !== 'endTurn') return;
      if (fieldLocked && (action.type === 'playCard' || action.type === 'skipWait' || action.type === 'disarmTrap' || action.type === 'move' || action.type === 'endTurn')) return;
      if (action.type === 'skipWait') {
        if (isAnimating || isShooting) return;
        const spell = realCombat.pendingWaitPlays?.find(play => play.id === action.waitId);
        if (!spell) return;
        let impacts: readonly CombatState[] | undefined;
        const capture = hasStaggeredSpellHits(spell.cardId) ? (states: readonly CombatState[]) => { impacts = states; } : undefined;
        const resolved = skipWait(realCombat, spell.id, action.targetUid, capture);
        if (resolved === realCombat) return;
        const targets = presentationTargets(realCombat, resolved, spell, action.targetUid);
        const cast = { spell, targets, origin, before: realCombat, resolved, ...(impacts && { impacts }) };
        setManualWaitFlight(cast);
        const hold = waitReleaseHoldMs(spell.cardId, targets.length, sealedTurnsOf(spell, realCombat.turn));
        if (impacts?.length) {
          if (spell.cardId === 'winterbindArrow') impacts.forEach((beat, i) => {
            const uid = demonArrowTarget(impacts?.[i - 1] ?? realCombat, beat);
            if (uid !== undefined) fireShots({ kind: 'demonArrow', hits: 1, targetUids: [uid], ...(origin && { origin: cardTop(origin) }), startDelayMs: Math.max(0, hold + i * LASTING_IMPACT_MS - DEMON_ARROW_FALL_MS) });
          });
          waitMeteorTimers.current.forEach(timer => window.clearTimeout(timer));
          waitMeteorTimers.current = impacts.map((beat, i) => window.setTimeout(() =>
            setWaitMeteor({ cast, heroes: beat.heroes }), hold + i * LASTING_IMPACT_MS));
        }
        setIsShooting(true);
        waitTimer.current = window.setTimeout(() => {
          waitTimer.current = undefined;
          setManualWaitFlight(undefined);
          setIsShooting(false);
          onAction(action);
        }, hold + (impacts?.length ?? 0) * LASTING_IMPACT_MS);
        return;
      }
      if (action.type === 'endTurn') {
        impactCard.current = undefined;
        playSound('turnEnd', 1, .77);
        return playHeroTurn();
      }
      if (action.type === 'move') impactCard.current = undefined;
      if (action.type === 'playCard') {
        const cardId = realCombat.hand[action.handIndex];
        const card = cardId ? getCard(cardId) : undefined;
        if (cardId && card) {
          if (card.type === 'magic' &&
            playCard(realCombat, action.handIndex, action.targetUid, action.targetUids, action.imbueIndex) !== realCombat) {
            raiseSpellAtmosphere(card.element ?? 'arcane', Math.max(1, card.cost));
          }
          const imbues = cardImbuesAt(realCombat, action.handIndex);
          if (card.keywords.includes('exhaust') || card.keywords.includes('fightUse') || cardHasKeyword(cardId, imbues, 'remove') || imbueEffectOf(cardId)) {
            const resolved = playCard(realCombat, action.handIndex, action.targetUid, action.targetUids, action.imbueIndex);
            // Destroyed (gone for the run) burns; Removed (back next fight) only flips face-down (Sam, 2026-12-06).
            const isDestroyed = resolved.exhausted.slice(realCombat.exhausted.length).includes(cardId) ||
              (resolved.copies?.destroyed.length ?? 0) > (realCombat.copies?.destroyed.length ?? 0);
            if (isDestroyed || resolved.removedPile.slice(realCombat.removedPile.length).includes(cardId)) {
              const slot = viewRef.current?.querySelector(`[${HAND_SLOT_ATTR}="${action.handIndex}"]`);
              const rect = (slot?.querySelector('[data-card-size="fan"]') ?? slot)?.getBoundingClientRect();
              const box = rect && rect.width && rect.height
                ? { center: { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 }, width: rect.width, height: rect.height }
                : origin;
              if (box) {
                const id = ++ashSequence.current;
                // The fan may intentionally clip its bottom edge; the ash copy should not.
                const y = Math.max(box.height / 2 + 6, Math.min(box.center.y, window.innerHeight - box.height / 2 - 6));
                // Burn only once the play has resolved and the card has left
                // the hand (see the effect below): burning it during its shots
                // left the real card standing beside its own ashes.
                pendingAsh.current = { cue: { id, cardId, imbues, box: { ...box, center: { ...box.center, y } }, kind: isDestroyed ? 'burn' : 'flip' }, playedFrom: realCombat };
              }
            }
          }
        }
        // A Wait play channels now; do not launch the attack before it resolves.
        if (playWaits(realCombat, action.handIndex)) {
          impactCard.current = undefined;
          setLastCard(undefined);
          return playCardHits(action);
        }
        impactCard.current = cardId;
        setLastCard(card && {
          ...card,
          areaFire: isAreaFireSpell(card),
          barrelBlast: isBarrelFireball(card),
          compactFire: realCombat.heroes.length >= DENSE_FIRE_TARGETS,
          burnOnlyFire: card.element === 'fire' &&
            card.effects.some(effect => effect.kind === 'burn') &&
            !card.effects.some(effect => effect.kind === 'damage'),
          amplifiesShock: card.effects.some(effect => effect.kind === 'amplify' && effect.status === 'shock'),
          lightPillar: lightPillarModeOf(card),
        });
        // A blocked forced move shows feedback without stopping the card.
        const { targetUid } = action;
        if (targetUid === SELF_TARGET_UID) {
          if (cardId) playCardSound(cardId);
          return playCardHits(action);
        }
        if (cardId) forcedMoveResistersOf(realCombat, cardId, targetUid === SELF_TARGET_UID ? undefined : targetUid).forEach(showMoveFail);
        // Range and Magic cards fire first; the hits land on arrival.
        const plan = shotPlanOf(realCombat, action);
        const destinations = plan && fireShots(plan);
        if (plan && destinations) {
          const flightMs = plan.landsAfterMs ?? flightTimeOf(plan.kind);
          const firstImpactAt = performance.now() + flightMs;
          if (destinations.size) setLastCard(current => current && { ...current, meteorPoints: destinations });
          if (cardId) playCardSound(cardId);
          if (card?.effects.some(effect => effect.kind === 'randomCurses')) climbRandomCurses(realCombat, action, plan);
          // Consume Curses: the soul-suck, its gulp timed to the last banshee reaching you.
          if (plan.toVillain) playSoulDrain(flightMs);
          // A curse on several targets echoes once per extra target, each at a new pitch.
          if (plan.kind === 'hex' || plan.kind === 'hexWave') playCurseEchoes(plan.targetUids.length);
          setIsShooting(true);
          window.setTimeout(() => {
            setIsShooting(false);
            playCardHits(action, plan.meteorShower ? plan.targetUids : undefined, firstImpactAt);
          }, flightMs);
          return;
        }
        // Melee cards swing across their targets; the slices follow.
        const swept = sweepPlanOf(realCombat, action);
        if (swept && swing(swept)) {
          if (cardId) playCardSound(cardId);
          setIsShooting(true);
          window.setTimeout(() => {
            setIsShooting(false);
            playCardHits(action);
          }, MELEE_SWEEP_MS);
          return;
        }
        if (cardId) playCardSound(cardId);
        return playCardHits(action);
      }
      onAction(action);
    },
    [
      allowCombatAction, fieldLocked, playHeroTurn, isAnimating, isShooting,
      playCardHits,
      onAction,
      realCombat,
      showMoveFail,
      raiseSpellAtmosphere,
      fireShots,
      swing,
    ]
  );
  const controls = useCombatControls(combat, routeAction, isAnimating || isShooting || fieldLocked);
  const [hoveredRecoveryCard, setHoveredRecoveryCard] = useState<RecoveryCardHover>();
  const [focusedRecoveryCard, setFocusedRecoveryCard] = useState<RecoveryCardHover>();
  const nextTurnHeal = useMemo(() => forecastNextTurnHeal(realCombat), [realCombat]);
  const cardFlights = useCardFlights(combat);
  const [showCharacter, setShowCharacter] = useState(false);
  const [testCardsOpen, setTestCardsOpen] = useState(false);
  const admin = useIsAdmin();
  const testCardAction = admin ? onTestCard : undefined;
  // Out of plays: the turn ends itself after a beat (see useAutoEndTurn).
  useAutoEndTurn(
    realCombat,
    !!realCombat.ambushStrike || !!manualTurns || realCombat.heroes.some(queuesEarlyRuthlessSun) || !autoEnd || !!bossEntrance.entering || fieldLocked || isAnimating || isShooting || isPaused || isSettingsOpen || showCharacter || (testCardsOpen && !!testCardAction),
    controls.endTurn
  );
  // Ambushed: the heroes strike first, after the banner (see useAmbushOpening).
  const [wasAmbushed] = useState(() => !!realCombat.ambushStrike);
  useAmbushOpening(realCombat, !!bossEntrance.entering || isAnimating || isShooting || isPaused || isSettingsOpen, controls.endTurn);
  // The pile whose cards are open in the dialog, if any.
  const [openPile, setOpenPile] = useState<CardBrowserView | null>(null);
  const closePile = useCallback(() => {
    if (openPile) onPileClosed?.(openPile);
    setOpenPile(null);
  }, [openPile, onPileClosed]);
  const impactDef = heroTurn.impactCardId ? getCard(heroTurn.impactCardId) : undefined;
  const pops = useHitPops(
    combat.heroes,
    combat.turn,
    heroTurn.isPlaying && !autoWaitFlight && !(combat.turn > realCombat.turn),
    impactDef?.type ?? lastCard?.type,
    impactDef?.element ?? lastCard?.element,
    impactDef?.edge ?? lastCard?.edge,
    hitHistory,
    cardHits.strikeIndex,
    combat.fallen,
    cardHits.knockbackImpact,
    lastCard,
    combat.fieldExplosions
  );
  const { pops: playerHits, health: playerHealth } = usePlayerHits(
    combat.player,
    combat.turn,
    heroTurn.arrowStep ? 'range' : heroTurn.attackType,
    hitHistory,
    heroTurn.strikes,
    heroTurn.element,
    heroTurn.bladeStep ? 'sharp' : undefined,
    incomingImpactDelay,
    heroTurn.bossImpact,
    volley,
    heroTurn.skyChargeBeat,
    heroTurn.judgmentBeat
  );
  useEffect(() => {
    if (viewRef.current?.closest('[inert]')) return;
    const seen = burstSoundSeen.current;
    // A blocked spell, element or curse rings with the magic block; physical hits use the shield impact.
    // Enemy blocks ring lower so you can tell their shields from yours.
    const playBlock = (partial: boolean, isCritical?: boolean, magical = false, enemy = false) => {
      const block = blockSound.current;
      const variants = [
        { rate: 1, delay: 0 },
        { rate: .94, delay: 19 },
        { rate: 1.07, delay: 8 },
        { rate: .98, delay: 28 },
      ] as const;
      const variant = variants[block.index++ % variants.length]!;
      const now = performance.now();
      const when = Math.max(block.nextAt, now + (now - block.lastHitAt < 400 ? variant.delay : 0));
      block.lastHitAt = now;
      block.nextAt = when + 100; // Separate simultaneous blocks and clear the same-cue cooldown.
      // Enemy shields: the muffled impact, deeper and quieter than the player's.
      const sound = magical ? 'magicBlock' : enemy ? 'enemyGuard' : 'guard';
      const gain = impactGain(partial ? .53 : .88, isCritical) * (enemy ? ENEMY_BLOCK_GAIN : 1);
      const cue = () => playSound(sound, variant.rate * (enemy ? ENEMY_BLOCK_PITCH : 1), gain);
      if (when <= now) cue();
      else {
        const pending = incomingAttackTimers.current;
        const timer = window.setTimeout(() => { pending.delete(timer); cue(); }, when - now);
        pending.add(timer);
      }
    };
    const hasBlock = (pop: (typeof playerHits)[number]) =>
      pop.kind === 'hit' && !pop.tick && (pop.blocked > 0 || (pop.armored ?? 0) > 0);
    // ARMOR: a hit Armor soaked also clings (two light, then a heavy one).
    const isArmorBlock = (pop: (typeof playerHits)[number]) => pop.kind === 'hit' && !pop.tick && (pop.armored ?? 0) > 0;
    const isMagicalHit = (pop: (typeof playerHits)[number]) => pop.source === 'magic' || pop.source === 'curse' || pop.element !== undefined;
    let burnOnlyLanding = false;
    for (const pop of pops) {
      if (pop.id <= seen.heroes) continue;
      seen.heroes = pop.id;
      if (pop.isParry) { playSound('parryBlock', 1, .9); continue; }
      if (hasBlock(pop)) playBlock(pop.amount > 0, pop.isCritical, isMagicalHit(pop), true);
      if (isArmorBlock(pop)) playArmorCling();
      if (pop.fireStyle === 'meteor') continue;
      if (pop.fireStyle === 'burst' && (pop.kind === 'burn' || pop.tick === 'burn')) burnOnlyLanding = true;
      else playAfflictionBurst(pop);
    }
    if (burnOnlyLanding) playCombatImpact('magic', 'fire');
    for (const pop of playerHits) {
      if (pop.id <= seen.player) continue;
      seen.player = pop.id;
      if (pop.isParry) { playSound('parryBlock'); continue; }
      if (pop.heavenGate) continue; // Gates land with their own short, synchronized contact cue.
      if (pop.raptureBeat !== undefined && pop.tick === 'burn') {
        playCombatImpact('magic', undefined, undefined, .58, pop.amount >= 12, pop.amount <= 4);
        continue;
      }
      if (pop.kind === 'hit' && !pop.tick) {
        // A hero's blade draws the same silver cut over you that yours draws over them.
        if (pop.source === 'melee' && pop.edge === 'sharp') slashVillain();
        if (hasBlock(pop)) playBlock(pop.amount > 0, pop.isCritical, isMagicalHit(pop));
        if (isArmorBlock(pop)) playArmorCling();
        if (pop.bossImpact) {
          playSound(pop.bossImpact.sound, pop.bossImpact.rate ?? 1, impactGain(pop.bossImpact.gain, pop.isCritical));
          const layer = pop.bossImpact.impactLayer;
          if (layer) playSound(layer.sound, layer.rate ?? 1, layer.gain);
        } else if (pop.amount > 0) {
          playCombatImpact(pop.source, pop.element, pop.edge, impactGain(pop.raptureBeat !== undefined ? .58 : .98, pop.isCritical),
            pop.edge !== 'sharp' && pop.amount >= 12, pop.amount <= 4);
        }
      } else {
        playAfflictionBurst(pop);
      }
    }
  }, [pops, playerHits, slashVillain]);
  const { drag, draggedWait } = controls;
  const { tapHero, disarmTrap, placeAt, tapCard, tapWait, pressCard } = controls;
  const onTapHero = useCurrentEvent(tapHero);
  const onDisarmTrap = useCurrentEvent(disarmTrap);
  const onPlace = useCurrentEvent(placeAt);
  const onTapCard = useCurrentEvent(tapCard);
  const onSkipWait = useCurrentEvent(tapWait);
  const onPressCard = useCurrentEvent(pressCard);
  const hitIds = useMemo(() => ({
    normal: lastHitIdsOf(pops, 'direct'),
    burn: lastHitIdsOf(pops, 'burn'),
    hex: lastHitIdsOf(pops, 'hex'),
  }), [pops]);
  const draggedMove = movementAtSlot(drag?.handIndex);
  const draggedIndex = drag?.handIndex;
  const draggedCardId = draggedIndex === undefined ? undefined : combat.hand[draggedIndex];
  const dragPreview = useMemo(() => draggedCardId === undefined ? null : ({
    player: positionForCard(combat, draggedCardId, draggedIndex).player,
    fallbackTarget: soleTargetFor(combat, draggedCardId, draggedIndex),
  }), [combat, draggedCardId, draggedIndex]);

  const visibleDeck = combat.copies ? deck.filter((_, index) => !combat.copies?.destroyed.includes(index)) : deckWithout(deck, combat.exhausted);
  const buildPower = useBuildPower(visibleDeck, combat.player);
  const landOfStorms = combat.lastingPlays?.find(active => active.cardId === 'stormBrand');

  const visibleBorrowedPowers = (combat.borrowedPowers ?? []).filter(power => power.seed !== dailyPandoraArtifactSeed);
  const recoveryPreview = useMemo<HealthRecoveryPreview | undefined>(() => {
    if (isAnimating || isShooting || fieldLocked || isPaused || isSettingsOpen || showCharacter || testCardsOpen || bossEntrance.entering) return;
    if (!controls.imbueSlots.length) {
      const candidate = hoveredRecoveryCard ?? focusedRecoveryCard;
      const slot = candidate && realCombat.hand[candidate.index] === candidate.cardId
        ? candidate.index : controls.heldIndex;
      const playHeal = slot != null ? forecastImmediateHeal(realCombat, slot) : undefined;
      // These are alternatives, never two additive promises about the same HP.
      if (playHeal !== undefined) return { amount: playHeal, when: 'onPlay' };
    }
    if (nextTurnHeal > 0) return { amount: nextTurnHeal, when: 'nextTurn' };
  }, [isAnimating, isShooting, fieldLocked, isPaused, isSettingsOpen, showCharacter, testCardsOpen, bossEntrance.entering,
    controls.imbueSlots.length, controls.heldIndex, realCombat, hoveredRecoveryCard, focusedRecoveryCard, nextTurnHeal]);

  return (
    <div
      ref={viewRef}
      className="dueling-table relative flex h-full w-full flex-col overflow-hidden"
      data-kemor-battle={combat.heroes.some(unit => unit.heroId === 'kemor' && unit.hp > 0) || undefined}
    >
      <PlayerIceCrack layer={iceCrack} />
      {heroTurn.slothInertiaImpact && (
        <div key={heroTurn.slothInertiaImpact} className="sloth-inertia-impact" aria-hidden="true">
          <span className="sloth-inertia-blast-streaks" />
        </div>
      )}
      <LightPillarLayer pops={pops} mode={lastCard?.lightPillar} element={lastCard?.element} channelHeat={lastCard?.channelHeat} />
      <SkyLightningLayer enemies={pops} player={playerHits} showShockGains={heroTurn.impactCardId === 'stormBrand' || manualWaitFlight?.spell.cardId === 'stormBrand'} />
      <div inert={!!bossEntrance.entering} className="table-field-frame relative flex min-h-0 flex-1 flex-col">
        <TopBar
          location={campaignLocation ?? bossArena?.name ?? mapName}
          waveProgress={waveProgress}
          where={where}
          score={score}
          scoreUnit={scoreUnit}
          runGold={runGold}
          onOpenMenu={() => setIsPaused(true)}
          directSettings={onExitBattle ? { controls: settingInputs, onOpenChange: setIsSettingsOpen } : undefined}
          onExitBattle={onExitBattle}
          deckLabel={onChangeDeck ? 'Change Deck' : 'View deck'}
          deckDisabled={!!onChangeDeck && (isAnimating || isShooting)}
          onOpenDeck={onChangeDeck ?? (() => setOpenPile('deck'))}
          onOpenTestCards={testCardAction ? () => setTestCardsOpen(true) : undefined}
          testCardsDisabled={isAnimating || isShooting || fieldLocked || realCombat.player.hp <= 0}
          onOpenCharacter={() => { setShowCharacter(true); onCharacterOpened?.(); }}
        />
        <StatusRow combatant={combat.player} timedBuffs={combat.timedBuffs}
          whiteoutPulse={whiteout ? `${whiteout.expiresOnTurn}:${combat.turn}` : undefined}
          runBuff={visibleBorrowedPowers.length ? <BorrowedPowerBuff powers={visibleBorrowedPowers} /> : undefined} />
        {/* BATTLEFIELD (fills the space between the plate and the band) */}
        <div className="relative flex min-h-0 flex-1 flex-col">
          <div ref={knockbackLens} className="player-knockback-lens" aria-hidden="true" />
          <AtlasArtifacts artifacts={artifacts} curio={curioArtifacts} pandoraArtifact={pandoraArtifact} standalone={standaloneArtifacts} legendaryTollOf={combatLegendaryToll(combat)} />
          <ScrambleNotice combat={combat} />
          <BattlefieldView
            spellAtmosphere={spellAtmosphere}
            cataclysmHeat={cataclysmHeat}
            kemorSunRumble={sunAmbienceLevel >= 3 ? 3 : sunAmbienceLevel === 2 ? 2 : undefined}
            pillarDrop={lastCard?.lightPillar && { mode: lastCard.lightPillar, heat: lastCard.channelHeat }}
            arrivalDelays={arrivalDelays}
            formationPending={formationPending}
            waveArrivalKey={isWaveMarchingIn ? formationKey : undefined}
            isArriving={!!combat.waveArrival}
            bossEntrance={bossEntrance}
            isDragging={drag !== null}
            denseFirePlayback={!!(lastCard?.areaFire && lastCard.compactFire && (isShooting || cardHits.isPlaying))}
            heroes={combat.heroes}
            actualFallen={combat.fallen}
            player={combat.player}
            travelRows={combat.travelRows ?? 0}
            combatTurn={combat.turn}
            ruins={combat.ruins ?? []}
            taxiarchLine={combat.taxiarchLine}
            terrainIndex={terrainIndex}
            ambushRegion={ambushRegion}
            bossArena={bossArena}
            cityBackdrop={cityBackdrop}
            skyChargeBeat={heroTurn.skyChargeBeat}
            judgmentBeat={raptureBeat}
            judgmentClosing={heroTurn.judgmentClosing && heroTurn.judgmentBeat !== -1}
            skyTorn={(heroTurn.judgmentBeat === MIKHAEL_RAPTURE_SKY_OPEN || (heroTurn.judgmentBeat ?? -1) >= 0) || combat.heroes.some(unit => unit.finalJudgmentCast)}
            focusUid={controls.focusUid}
            selectedUid={controls.selectedUid}
            aimOf={controls.aimOf}
            pickMarkerOf={controls.pickMarkerOf}
            acting={heroTurn.acting}
            lastHitIds={hitIds.normal}
            burnHitIds={hitIds.burn}
            hexHitIds={hitIds.hex}
            onTapHero={onTapHero}
            onDisarmTrap={onDisarmTrap}
            fieldObjects={combat.fieldObjects} fieldWindupUids={heroTurn.fieldWindupUids} fieldCastUid={heroTurn.fieldCastUid} interceptIntentUid={summonSkills?.interceptUid} tauntIntentUid={summonSkills?.tauntUid} fieldTauntUid={heroTurn.fieldTauntUid} cryobombsPriming={cardHits.cryobombsPriming ?? heroTurn.cryobombsPriming} fieldExplosions={combat.fieldExplosions} fieldHits={combat.fieldHits}
            corruptedSunActive={corruptedSunActive} whiteoutCast={whiteout?.expiresOnTurn} stormBeat={landOfStorms && combat.turn}
            placementKind={controls.placementKind} placementSlots={controls.placementSlots} pickedPlacementSlots={controls.pickedPlacementSlots} activePlacementSlot={controls.activePlacementSlot} onPlace={onPlace}
          />
          <BasaltCage active={combat.player.hp > 0 && combat.player.statuses.pin > 0 && (combat.player.basaltCageTurns ?? 0) > 0} />
          <HeroShots acting={heroTurn.acting} fieldHits={heroTurn.interceptedShots} />
          <RioTwinLightningLayer bolt={heroTurn.rioBolt} />
          <PlayerShots shots={shots} sweeps={sweeps} dusts={dusts} />
          {wasAmbushed && <AmbushBanner />}
          {isWaveMarchingIn && waveLabel && <WaveBanner key={formationKey} label={waveLabel} />}
          {burst && (
            <SpeedLines
              key={burst.count}
              direction={MOVEMENT_LOOK[burst.move].speedLines}
              label={burst.label}
            />
          )}
          <EnemyDustTrail wisps={enemyDust} />
          {/* A fired Channel's hit sigils take its seal's heat colour and size. */}
          <ChannelHeatContext.Provider value={lastCard?.channelHeat}>
            <HitNumbers pops={pops} />
          </ChannelHeatContext.Provider>
          <MoveFailPops pops={moveFails} />
        </div>
      </div>
      {momentumFeedback && <MomentumFeedback key={momentumFeedback.count} percent={momentumFeedback.percent} tier={momentumFeedback.tier} />}
      <KillBanner combat={combat} />
      {ashCues.map(cue => cue.kind === 'flip' ? <CardFlip key={cue.id} cue={cue} onEnd={clearAsh} /> : <CardAsh key={cue.id} cue={cue} onEnd={clearAsh} />)}
      {/* BOTTOM BAND: rises over the field's foreground */}
      <div inert={!!bossEntrance.entering} className="table-console relative z-(--combat-layer-hud) flex shrink-0 flex-col"
        onPointerOver={event => {
          if (event.pointerType === 'touch') return;
          const next = recoveryCardAt(event.target);
          setHoveredRecoveryCard(previous => nextRecoveryCard(previous, next));
        }}
        onPointerLeave={() => setHoveredRecoveryCard(undefined)}
        onFocus={event => {
          const next = recoveryCardAt(event.target);
          setFocusedRecoveryCard(previous => nextRecoveryCard(previous, next));
        }}
        onBlur={event => {
          const next = recoveryCardAt(event.relatedTarget);
          setFocusedRecoveryCard(previous => nextRecoveryCard(previous, next));
        }}>
        <PlayerBar
          health={playerHealth}
          recoveryPreview={recoveryPreview}
          energySpent={realCombat.energySpent ?? 0}
          energyInspectable={tutorialCue?.selector === '.table-pips'}
          incomingDamage={isAnimating || isShooting ? 0 : incomingDamage}
          burnDamage={isAnimating || isShooting ? 0 : pendingPlayerBurnDamage(realCombat)}
          hexDamage={isAnimating || isShooting ? 0 : hexDamage}
          level={character.level}
          buildPower={buildPower}
          lethal={lethal && !isAnimating}
          combat={combat}
          hits={playerHits}
          stagClampFrost={heroTurn.stagClampFrost}
          onEndTurn={controls.endTurn}
          onOpenPile={setOpenPile}
          onTargetSelf={controls.selfTargetAvailable ? controls.tapSelf : undefined}
          selfTargetLocked={controls.selfTargetLocked}
          historyEntries={(heroTurn.isPlaying ? heroTurn.shown : realCombat).playHistory ?? []}
          onOpenCharacter={() => { setShowCharacter(true); onCharacterOpened?.(); }}
        />
        <FanHand
          combat={combat}
          heldIndex={controls.heldIndex}
          imbueSlots={controls.imbueSlots}
          imbueAimedSlot={controls.imbueAimedSlot}
          onTapCard={onTapCard}
          onSkipWait={onSkipWait}
          lastingGlow={heroTurn.isPlaying}
          demonVolleyPlaying={heroTurn.demonVolleyPlaying}
          waitSkipDisabled={isAnimating || isShooting || fieldLocked}
          releasingWaitId={waitFlight?.spell.id}
          onPressCard={onPressCard}
          draggedIndex={drag?.handIndex ?? null}
          getLastDraggedBox={controls.getLastDraggedBox}
        />
      </div>
      {gateSeed !== undefined && (
        <HeavenGatesLayer
          key={gateSeed}
          seed={gateSeed}
          remaining={Math.max(1, (activeGates?.firesOnTurn ?? combat.turn) - combat.turn + 1)}
          firing={!!heavenVolley || gateSeed === afterglow}
          spent={!heavenVolley && gateSeed === afterglow}
          impactIndex={gateImpactIndex}
        />
      )}
      {apostlesSeed !== undefined && (
        <HeavenGatesLayer
          key={apostlesSeed}
          seed={apostlesSeed}
          remaining={apostlesGate?.remaining ?? 0}
          sealOffset={apostlesVolley?.sealOffset ?? APOSTLES_GATE_COUNT - (apostlesGate?.remaining ?? 0)}
          firing={!!apostlesVolley}
          spent={false}
          impactIndex={gateImpactIndex}
        />
      )}
      {/* UNIT PLATES: under the HUD so player UI always reads over enemy HP */}
      <div className="hero-plate-layer pointer-events-none absolute inset-0 z-(--combat-layer-unit-plates)" />
      {/* ENERGY POPS: "-1 Energy" / "+1" sit above unit plates, HP and stats */}
      <div className="energy-pop-layer pointer-events-none absolute inset-0 z-(--combat-layer-energy-pops)" />
      {bossEntrance.entering && <BossEntrance boss={bossEntrance.entering} onSkip={bossEntrance.skip} />}
      <AutoAimPreview
        uids={controls.autoAimUids}
        chains={controls.autoAimChains}
        isLethalOn={controls.isAutoAimLethal}
        modifiersOn={controls.autoAimModifiersOn}
      />
      {drag && (draggedCardId !== undefined || draggedMove || draggedWait) && (
        <>
          <DraggedCard
            cardId={draggedCardId}
            imbues={cardImbuesAt(combat, drag.handIndex)}
            usesSpent={equipmentHandUsesSpent(combat, drag.handIndex)}
            paidCost={draggedCardId ? handCardCost(combat, drag.handIndex) : undefined}
            killsThisTurn={combat.killsThisTurn ?? 0} followUpReady={combat.followUpReady}
            attacker={equipmentHandOwner(combat, drag.handIndex, dragPreview?.player ?? combat.player)}
            liveX={draggedCardId ? liveCardX(draggedCardId, combat) : undefined}
            target={combat.heroes.find((unit) => unit.uid === controls.hoverUid) ??
              dragPreview?.fallbackTarget}
            box={drag.card}
            glow={controls.selfGlow}
          >
            {draggedWait ? <>
              <CardView cardId={draggedWait.cardId} imbues={draggedWait.imbues} size="fan" hideEnergy attacker={combat.player}
                target={combat.heroes.find(unit => unit.uid === controls.hoverUid)} />
              <WaitSeal element={getCard(draggedWait.cardId).element} channel={isChannelSpell(draggedWait)} spiritBomb={draggedWait.cardId === 'spiritBomb'} channelStat={channelStatOf(draggedWait.cardId)} channelBonusPercent={channelPercentOf(draggedWait, combat.turn)} channelNextDamage={channelSealAmountsOf(draggedWait, combat).next} turns={Math.max(1, draggedWait.resolvesOnTurn - combat.turn)}
                cost={waitSkipCost(combat, draggedWait)} canRelease />
            </> : draggedMove ? <MovementCard move={draggedMove} cost={movementCost(combat, draggedMove)} usesRush={movementUsesRush(combat, draggedMove)} disabled={false} blockReason={null} onPlay={() => {}} /> : undefined}
          </DraggedCard>
          <DragAim from={cardTop(drag.card)} controls={controls} />
        </>
      )}
      {controls.imbueArrow && (
        <AimArrow
          from={controls.imbueArrow.from}
          to={controls.imbueArrow.to}
          isLive={controls.imbueArrow.isLive}
          arc="lob"
          hasLockRing={false}
        />
      )}
      <CardFlights flights={cardFlights} />
      {selfSeal && <SelfChannelSeal key={selfSeal.id} heat={selfSeal.heat} ms={selfSeal.ms} onDone={() => setSelfSeal(undefined)} />}
      {spiritBomb && <SpiritBombImpact key={spiritBomb.id} {...spiritBomb} onDone={clearSpiritBomb} />}
      {soulBeam && <SoulLanceBeam key={soulBeam.id} {...soulBeam} onDone={clearSoulBeam} />}
      {magmaSpear && <MagmaSpear key={magmaSpear.id} {...magmaSpear} onDone={clearMagmaSpear} />}
      <BlackHourVignette pending={realCombat.pendingWaitPlays} turn={realCombat.turn} />
      <CrimsonExplosionSky pending={realCombat.pendingWaitPlays} turn={realCombat.turn} viewRef={viewRef} targets={crimsonTargets} isHidden={!!crimsonStrike} releaseCircles={crimsonStrike?.circles} />
      {crimsonStrike && <CrimsonExplosionStrike key={crimsonStrike.id} {...crimsonStrike} viewRef={viewRef} onDone={clearCrimsonStrike} onLand={addCrimsonCrater} />}
      <FuneralStarChannelGlow pending={realCombat.pendingWaitPlays} turn={realCombat.turn}
        releasedLevel={funeralStar && !funeralCraters.some(crater => crater.id === funeralStar.id) ? funeralStar.channelLevel : undefined} />
      {funeralStar && <FuneralStarImpact key={funeralStar.id} {...funeralStar} onLand={addFuneralCrater} onDone={clearFuneralStar} />}
      {cataclysm && <CataclysmImpact key={cataclysm.id} {...cataclysm} onLand={addCataclysmCrater} onDone={clearCataclysm} />}
      {funeralCraters.map(crater => <FuneralCrater key={crater.id} id={crater.id} size={crater.size} point={crater.point} burning={crater.burning} viewRef={viewRef} onExpire={removeFuneralCrater} />)}
      {dragonfire && dragonfire.cast === waitFlight && <DragonfireLayer flames={dragonfire.flames} />}
      <BlackNoteCast pending={realCombat.pendingWaitPlays} viewRef={viewRef}/>
      {waitFlight && <WaitRelease key={waitFlight.spell.id} cast={waitFlight} combat={combat} viewRef={viewRef} onLaunch={fireWaitShots} />}
      {/* A TURN OR A CARD'S HITS ARE PLAYING: SWALLOW TAPS UNTIL DONE */}
      {/* INVINCIBLE: a hex lattice over the screen that flashes on each block and shatters when spent */}
      <InvincibleMatrix stacks={combat.player.statuses.invincible} turn={combat.turn} />
      {/* HITS ON YOU LAND ON THE WHOLE SCREEN */}
      {heroTurn.bossImpact?.sound === 'griffonDive' && heroTurn.attackType === 'melee' &&
        <RioDiveClaw key={combat.turn + ':' + (heroTurn.cueBeat?.actorUid ?? 'rio')} impactMs={incomingImpactDelay} />}
      <PovImpact hits={playerHits} burnStacks={combat.player.statuses.burn} shakeRef={viewRef}
        raptureBeat={heroTurn.judgmentBeat} raptureClosing={heroTurn.judgmentClosing} rioBoltImpact={heroTurn.rioBoltImpact}
        artusGroundImpact={heroTurn.artusGroundImpact} />
      {(isAnimating || isShooting) && <div className="absolute inset-0 z-50" />}
      {tutorialCue && !isAnimating && !isShooting && !isPaused && !isSettingsOpen && !showCharacter && !openPile && !drag && (
        <TutorialSpotlight {...(controls.heldIndex !== null && controls.autoAimUids.length > 0
          ? { selector: '[data-hero-uid="' + controls.autoAimUids[0] + '"] .hero-flight', label: 'Choose a target' }
          : tutorialCue)} />
      )}
      {showCharacter && (
        <BattleCharacterSheet run={run} runQuests={runQuests} runTomes={runTomes} training={!!onRespec} deck={visibleDeck} usesSpent={combat.usesSpent} runStats={runStats ? { ...runStats, heroesSlain: runStats.heroesSlain + combat.slain, turns: runStats.turns + combat.turn } : undefined} artifacts={artifacts} curioArtifacts={curioArtifacts} pandoraArtifact={pandoraArtifact} curses={curses} standaloneArtifacts={standaloneArtifacts} levelGuide={levelGuide} vitals={{ hp: combat.player.hp, maxHp: combat.player.maxHp, guard: combat.player.guard, energy: combat.energy, maxEnergy: combatantBonuses(combat.player).maxEnergy }} onRespec={onRespec} character={character} onAction={onAction} onClose={() => { setShowCharacter(false); onCharacterClosed?.(); }} />
      )}
      {testCardsOpen && testCardAction && <TestCardDialog
        handCount={realCombat.hand.length} handLimit={handCapacity(realCombat.player)}
        onPick={card => { testCardAction(card); setTestCardsOpen(false); }}
        onClose={() => setTestCardsOpen(false)} />}
      {openPile && (
        <PileDialog
          pile={openPile}
          cards={openPile === 'deck' ? visibleDeck : pileCards(combat, openPile)}
          usesSpent={combat.usesSpent}
          killsThisFight={combat.slain + (combat.priorFightKills ?? 0)}
          killsThisTurn={combat.killsThisTurn ?? 0} followUpReady={combat.followUpReady}
          attacker={combat.player}
          onClose={closePile}
        />
      )}
      {isPaused && (
        <PauseSheet
          where={where}
          score={score}
          scoreUnit={scoreUnit}
          settings={settingInputs}
          actions={pauseActions}
          onClose={() => setIsPaused(false)}
        />
      )}
    </div>
  );
};
