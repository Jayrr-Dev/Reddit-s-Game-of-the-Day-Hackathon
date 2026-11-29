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
//   Bottom band   PlayerCorner (portrait + HP) + discard pile | your
//                 effects + energy | TurnCorner (draw pile + End Turn),
//                 then the hand. A "+N" chip floats up when you gain
//                 Guard.
//   DraggedCard   the card under the finger while it is dragged
//   AimArrow      the targeting line from that card to its target
// All game state comes from the engine; this view only routes input.
// ===================================================================

import './combat/dueling-table.css';
import { trainingTurnDamage } from '../../../shared/game/combatHistory';
import { didTakeCriticalHit, isCloaked } from '../../../shared/game/combatant';
import { getVolume, impactGain, playAfflictionBurst, playCardSound, playCombatImpact, playUnitDeath, playSound, subscribeVolume, usesShockCue } from '../../lib/gameAudio';
import { useMapAudio } from '../../lib/mapAudio';
import { enemyGainCues } from '../../lib/enemyGainCues';
import { bossArenaOf, type BossArena } from '../../content/bossArenas';
import { isBoss } from "../../content/heroLooks";
import { fallenWithDeathVoice } from '../../../shared/game/deathVoices';
import { DENSE_FIRE_TARGETS } from '../../lib/effectScale';
import { isAreaFireSpell } from '../../lib/combatFx';
import { useEffect, useLayoutEffect, useCallback, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { getCard, type CardId } from '../../../shared/game/cards';
import { isAloft, rowDepth } from '../../../shared/game/battlefield';
import { endTurn, movementFailsOn, pendingPlayerBurnDamage, forecastEnemyDamage, SELF_TARGET_UID } from '../../../shared/game/combat';
import type { RunAction } from '../../../shared/game/run';
import type { CharacterState } from '../../../shared/game/character';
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
import { useAutoEndTurn } from '../../hooks/useAutoEndTurn';
import { useCombatControls } from '../../hooks/useCombatControls';
import { useCardFlights } from '../../hooks/useCardFlights';
import { useCardHits } from '../../hooks/useCardHits';
import { beatCueOf, GRIFFON_DIVE_LAND_MS, HERO_SHOT_FLIGHT_MS, HERO_SHOT_RELEASE_MS, useHeroTurn } from '../../hooks/useHeroTurn';
import { useEnemyDustTrail } from '../../hooks/useEnemyDustTrail';
import { useMoveFailPops } from '../../hooks/useMoveFailPops';
import { useMovementBurst } from '../../hooks/useMovementBurst';
import {
  flightTimeOf,
  MELEE_SWEEP_MS,
  shotPlanOf,
  sweepPlanOf,
  usePlayerShots,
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
import { APOSTLES_GATE_COUNT, HEAVEN_GATES_COUNT } from '../../../shared/game/heavenGates';
import { HeavenGatesLayer, useGateAfterglow } from './combat/HeavenGatesLayer';
import { AimArrow, PiercingLinks } from './combat/AimArrow';
import { AutoAimPreview } from './combat/AutoAimPreview';
import { CardFlights } from './combat/CardFlights';
import { BattlefieldView } from './combat/BattlefieldView';
import { HeroShots } from './combat/HeroShots';
import { MOVEMENT_LOOK } from '../../content/visuals';
import { EnemyDustTrail } from './combat/EnemyDustTrail';
import { MoveFailPops } from './combat/MoveFailPops';
import { MOVEMENT_SLOT } from '../../hooks/useCardDrag';
import { movementCost, movementUsesRush, offeredMovement } from '../../../shared/game/movement';
import { MovementCard } from './CardView';
import { DraggedCard } from './combat/DraggedCard';
import { EnergyTray } from './combat/EnergyTray';
import { fatigueAt, positionForCard, soleTargetFor } from '../../../shared/game/combat';
import { ScrambleNotice } from './combat/ScrambleNotice';
import { CardPlayHistory } from './combat/CardPlayHistory';
import { FanHand } from './combat/FanHand';
import { KillBanner } from './combat/KillBanner';
import { HitNumbers } from './combat/HitNumbers';
import { SkyLightningLayer } from './combat/SkyLightningLayer';
import { PileDialog, type CardBrowserView, type PileId } from './combat/PileDialog';
import { PileStack } from './combat/PileStack';
import { PlayerCorner } from './combat/PlayerCorner';
import { PlayerHealthBar } from './combat/PlayerHealthBar';
import type { Health } from '../../lib/healthImpacts';
import { BorrowedPowerBuff } from './BorrowedPowerView';
import { TutorialSpotlight } from './combat/TutorialSpotlight';
import { PovImpact } from './combat/PovImpact';
import { PlayerShots } from './combat/PlayerShots';
import { GuardGainPops } from './combat/GuardGainPops';
import { SpeedLines } from './combat/SpeedLines';
import { MAP_NAMES } from './combat/Backdrop';
import { TopBar } from './combat/TopBar';
import { TurnCorner } from './combat/TurnCorner';
import { SettingsDialog } from './menu/SettingsDialog';
import { PauseSheet } from './combat/PauseSheet';
import { StatusRow } from './StatusRow';

import { useGameSettings, type TrainingSettings } from '../../hooks/useGameSettings';

// --- TYPES ---
export type CombatViewProps = {
  artifacts?: readonly import('../../../shared/game/hellArtifacts').RunArtifactId[] | undefined;
  tutorialCue?: { selector: string; label: string };
  allowCombatAction?: (action: RunAction) => boolean;
  onPileClosed?: (pile: CardBrowserView) => void;
  levelGuide?: "spend" | "close" | undefined;
  onCharacterOpened?: () => void;
  onCharacterClosed?: () => void;
  manualTurns?: boolean;
  hasFollowingWave?: boolean;
  wavePending?: boolean;
  character: CharacterState;
  onRespec?: (() => void) | undefined;
  combat: CombatState;
  deck: readonly CardId[];
  onChangeDeck?: () => void;
  /** Terrain for this region or practice round. */
  terrainIndex: number;
  campaignLocation?: string;
  trainingArenaOverride?: BossArena | null | undefined;
  trainingSettings?: TrainingSettings | undefined;
  /** Silences this fight's music while the training menu previews a theme. */
  musicMuted?: boolean | undefined;
  where: string;
  score: number;
  scoreUnit?: string | undefined;
  onAction: (action: RunAction) => void;
  /** Extra buttons for the pause menu (e.g. the sandbox's reshuffle). */
  pauseActions?: ReactNode;
  /** Shows an Exit Battle button in the top-left corner (Illusion Training). */
  onExitBattle?: (() => void) | undefined;
};

// --- HELPERS ---
/**
 * The newest real hit (HP lost) on each hero whose number still floats,
 * by uid: they wince, and a new id flinches them again.
 */
const lastHitIdsOf = (pops: readonly HitPop[], tick?: HitPop['tick']): ReadonlyMap<number, number> =>
  new Map(
    pops
      .filter((pop) => pop.kind === 'hit' && pop.amount > 0 && (tick === undefined || pop.tick === tick))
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

/** The cards in each pile, by its id. */
const pileCards = (combat: CombatState, pile: PileId): readonly CardId[] =>
  ({
    draw: combat.drawPile,
    discard: combat.discardPile,
    removed: combat.removedPile,
  })[pile];

// --- SUBCOMPONENTS ---
/**
 * The row above the hand: portrait + discard pile | effects + energy |
 * draw pile + End Turn. A 3-column grid whose side columns share the
 * leftover space equally, so the energy tray sits exactly on the
 * screen's centre line (the hand's axis) whatever the corners' widths.
 */
const PlayerBar = ({
  combat,
  health,
  incomingDamage,
  burnDamage,
  hexDamage,
  level,
  lethal,
  hits,
  onEndTurn,
  onOpenPile,
  onOpenCharacter,
  onTargetSelf,
  selfTargetLocked,
  historyEntries,
  energyInspectable,
}: {
  combat: CombatState;
  health: Health;
  incomingDamage: number;
  burnDamage: number;
  hexDamage: number;
  level: number;
  lethal: boolean;
  hits: readonly PlayerHitPop[];
  onEndTurn: () => void;
  onOpenPile: (pile: PileId) => void;
  onOpenCharacter: () => void;
  onTargetSelf?: (() => void) | undefined;
  selfTargetLocked?: boolean;
  historyEntries: readonly CombatHistoryRecord[];
  energyInspectable: boolean;
}) => {
  return (
    <div className="table-controls grid grid-cols-[minmax(max-content,1fr)_minmax(0,max-content)_minmax(max-content,1fr)] items-end gap-1 px-2">
      <div className="table-player flex items-end gap-2.5 justify-self-start">
        <PlayerCorner player={{ ...combat.player, ...health }} level={level} lethal={lethal} hits={hits} onOpenCharacter={onOpenCharacter} onTargetSelf={onTargetSelf} selfTargetLocked={!!selfTargetLocked}
          history={<CardPlayHistory entries={historyEntries} damage={combat.player.trainingImmortal ? {
            current: { turn: combat.turn, damage: trainingTurnDamage(combat) },
            completed: combat.trainingDamage?.completed ?? [],
          } : undefined} />} />
        <PileStack
          count={combat.discardPile.length}
          label="Cards in the discard pile"
          toneClass="bg-surface-raised"
          side="left"
          pile="discard"
          onOpen={() => onOpenPile('discard')}
        />
        <PileStack
          count={combat.removedPile.length}
          label="Cards removed from play this fight"
          toneClass="bg-surface-sunken"
          side="left"
          pile="removed"
          onOpen={() => onOpenPile('removed')}
        />
      </div>
      <div className="table-energy relative flex min-w-0 flex-col items-center gap-1 pb-1">
        <GuardGainPops guard={combat.player.guard} />
        <PlayerHealthBar {...health} guard={combat.player.guard} incomingDamage={incomingDamage} burnDamage={burnDamage} lethal={lethal} hexDamage={hexDamage} hits={hits}
          energyTray={<EnergyTray inspectable={energyInspectable} energy={combat.energy} infinite={!!combat.trainingInfiniteEnergy} reserve={combat.reserve} traits={combat.player.traits} traitNodes={combat.player.traitNodes} equipment={combat.player.equipment} borrowedStats={combat.player.borrowedStats} />}
        />
      </div>
      <div className="table-turn justify-self-end">
        <TurnCorner
          drawCount={combat.drawPile.length}
          onEndTurn={onEndTurn}
          onOpenDraw={() => onOpenPile('draw')}
        />
      </div>
    </div>
  );
};

// --- COMPONENT ---
/** Renders one fight. */
export const CombatView = ({
  artifacts,
  combat: realCombat,
  character,
  onRespec,
  deck,
  onChangeDeck,
  terrainIndex,
  campaignLocation,
  trainingArenaOverride,
  trainingSettings,
  musicMuted = false,
  where,
  score,
  scoreUnit = 'pts',
  onAction,
  pauseActions,
  onExitBattle,
  manualTurns,
  hasFollowingWave = false,
  wavePending = false,
  tutorialCue, levelGuide, onPileClosed, onCharacterOpened, onCharacterClosed, allowCombatAction,
}: CombatViewProps) => {
  // While the heroes' turn plays out, draw its beats instead of the
  // real state, and route End Turn to the playback.
  // Likewise a multi-hit card shows each hit before it is committed.
  const heroTurn = useHeroTurn(realCombat, onAction);
  const cardHits = useCardHits(realCombat, onAction, hasFollowingWave);
  const incomingImpactDelay = heroTurn.arrowStep || heroTurn.lightningStep || heroTurn.regionalMagicStep ? HERO_SHOT_RELEASE_MS + HERO_SHOT_FLIGHT_MS
    : heroTurn.angelMageCasting ? HERO_SHOT_RELEASE_MS
    : heroTurn.bossImpact?.sound === 'griffonDive' ? GRIFFON_DIVE_LAND_MS : 0;
  const { endTurn: playHeroTurn } = heroTurn;
  const { playCard: playCardHits } = cardHits;
  const combat = cardHits.isPlaying ? cardHits.shown : heroTurn.shown;
  const volley = heroTurn.heavenVolley;
  const heavenVolley = volley?.sealOffset === undefined ? volley : undefined;
  const apostlesVolley = volley?.sealOffset !== undefined ? volley : undefined;
  const gateImpactIndex = useRef(-1);
  useLayoutEffect(() => { gateImpactIndex.current = volley?.index ?? -1; }, [volley]);
  const afterglow = useGateAfterglow(heavenVolley?.index === HEAVEN_GATES_COUNT - 1 ? heavenVolley.seed : undefined);
  const activeGates = combat.heavenGates && combat.heroes.some(unit => unit.uid === combat.heavenGates?.actorUid && unit.hp > 0)
    ? combat.heavenGates : undefined;
  const gateSeed = heavenVolley?.seed ?? activeGates?.seed ?? afterglow;
  const apostlesGate = combat.apostlesGate;
  const apostlesSeed = apostlesVolley?.seed ?? apostlesGate?.seed;
  const trainingTogglesDisabled = heroTurn.isPlaying || cardHits.isPlaying;
  const { autoEnd, bossIntros, battleMusic, controls: settingInputs } = useGameSettings(false, trainingSettings && {
    immortal: { ...trainingSettings.immortal, disabled: trainingTogglesDisabled },
    infiniteEnergy: { ...trainingSettings.infiniteEnergy, disabled: trainingTogglesDisabled },
  });
  const hasBoss = combat.heroes.some(unit => unit.hp > 0 && isBoss(unit));
  const previousCombat = useRef(combat);
  const burstSoundSeen = useRef({ player: -1, heroes: -1 });
  const incomingAttackTimers = useRef(new Set<number>());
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
  useMapAudio({
    mapId: mapName,
    raptureSealActive: raptureBeat === -1 || raptureBeat === MIKHAEL_RAPTURE_STAR_FLARE,
    active: realCombat.player.hp > 0 && !musicMuted,
    bossActive: hasBoss || trainingArenaOverride != null,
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
    if (heroTurn.bladeStep) playSound('blade', 1.12, .82);
    if (heroTurn.arrowStep) {
      const shooter = combat.heroes.find(unit => unit.uid === heroTurn.arrowStep?.actorUid);
      after(HERO_SHOT_RELEASE_MS, () =>
        playSound(shooter?.heroId === 'archangelMikhael' ? 'tempestSpear' : shooter?.heroId === 'ballista' ? 'siegeArrow' : 'arrow', .99, .84));
    }
    // Sound the moment a visible unit vanishes, not while Cloak ticks down.
    if ((!isCloaked(before.player) && isCloaked(combat.player)) ||
      combat.heroes.some(unit => isCloaked(unit) && before.heroes.some(old => old.uid === unit.uid && !isCloaked(old)))) {
      playSound('cloakVanish', 1, .86);
    }
    if (combat.player.statuses.rush > before.player.statuses.rush) playSound('rush', 1, .82);
    const enemyGains = enemyGainCues(before.heroes, combat.heroes);
    if (combat.player.guard > before.player.guard) playSound('guardSet', 1, .8);
    else if (enemyGains.guard) playSound('guardSet', 1, .75);
    if (enemyGains.major) playSound('enemyMajorBuff', 1, .66);
    if (combat.player.statuses.armor > before.player.statuses.armor) playSound('armorUp', 1, .85);
    if (combat.player.hp > before.player.hp) playSound('heal', 1, .82);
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
    const pushedPlayer = combat.forcedMovement;
    const playerKnockedBack = pushedPlayer?.move === 'backStep' && pushedPlayer.distance > 0 &&
      pushedPlayer.count > (before.forcedMovement?.count ?? 0);
    const targetKnockedBack = !heroTurn.isPlaying && card?.effects.some(effect => effect.kind === 'push') &&
      combat.heroes.some(unit => before.heroes.some(old =>
        old.uid === unit.uid && (rowDepth(unit.row) > rowDepth(old.row) || unit.col !== old.col)));
    if (playerKnockedBack) {
      const cue = () => playSound('enemyKnockback', 1, .85);
      if (heroTurn.arrowStep) after(HERO_SHOT_RELEASE_MS + HERO_SHOT_FLIGHT_MS + 45, cue);
      else cue();
    }
    if (targetKnockedBack) playSound('knockback', 1, .82);
    // The row/column changes at the start of the visual slide. Compare
    // against the previous beat to keep attack lunges and the final commit quiet.
    if (heroTurn.isPlaying) {
      const moved = combat.heroes.filter(unit => unit.hp > 0 && before.heroes.some(old =>
        old.uid === unit.uid && (old.row !== unit.row || old.col !== unit.col)));
      if (moved.length) {
        const rate = [.88, .92, .95][moved[0]!.uid % 3] ?? .92;
        if (!heroTurn.isMikhaelDescent && moved.some(unit => unit.heroId === 'archangelMikhael')) playSound('charge', 1, .82);
        if (moved.some(unit => unit.heroId !== 'archangelMikhael')) playSound('enemyStep', rate, .68);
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
    if (damaged.length && !(card && isAreaFireSpell(card) && !heroTurn.isPlaying) && (criticalImpact || !card || !usesShockCue(card))) {
      const heavy = id === 'siegeBlast' || id === 'hurlAside' || !!card?.effects.some(effect => effect.kind === 'damage' && effect.amount >= 12);
      const light = !!card?.effects.some(effect => effect.kind === 'damage' && effect.amount <= 4);

      const gain = impactGain(card?.type === 'melee' && card.edge !== 'sharp' ? .92 : .76, criticalImpact);
      playCombatImpact(card?.type, card?.element, card?.edge, gain, heavy, light);
    }
    if (combat.heroes.some(unit => !before.heroes.some(old => old.uid === unit.uid))) playSound('move', .85, .65);
  }, [combat, heroTurn.arrowStep, heroTurn.bladeStep, heroTurn.isPlaying, heroTurn.isMikhaelDescent, incomingImpactDelay, trailDust]);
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
    if (cue) playSound(cue.sound, 1, cue.gain);
  }, [heroTurn.cueBeat, heroTurn.isMikhaelDescent, heroTurn.skyChargeBeat, heroTurn.judgmentBeat, heroTurn.judgmentClosing]);
  const bossEntrance = useBossEntrance(combat.heroes, bossIntros);
  const isAnimating = heroTurn.isPlaying || cardHits.isPlaying;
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
    areaFire: boolean;
    compactFire: boolean;
    meteorPoints?: ReadonlyMap<number, { x: number; y: number }> | undefined;
    amplifiesShock: boolean;
  }>();
  // Speed lines for every movement, Rampage Charges included.
  const burst = useMovementBurst(combat);
  useEffect(() => {
    if (!burst || burst.label || viewRef.current?.closest('[inert]')) return;
    playSound(burst.move === 'backStep' ? 'backstep' : 'charge', 1, .82);
  }, [burst]);
  // Recent hits, so damage numbers are sized against a typical hit.
  const [hitHistory] = useState(() => new HitHistory());
  const { pops: moveFails, show: showMoveFail } = useMoveFailPops();
  const { shots, sweeps, fire: fireShots, swing } = usePlayerShots();
  // True while your shots fly, before the card lands.
  const [isShooting, setIsShooting] = useState(false);
  const routeAction = useCallback(
    (action: RunAction) => {
      if (allowCombatAction && !allowCombatAction(action)) return;
      if (wavePending && (action.type === 'playCard' || action.type === 'move' || action.type === 'endTurn')) return;
      if (action.type === 'endTurn') {
        impactCard.current = undefined;
        playSound('turnEnd', 1, .77);
        return playHeroTurn();
      }
      if (action.type === 'move') impactCard.current = undefined;
      if (action.type === 'playCard') {
        const cardId = realCombat.hand[action.handIndex];
        const card = cardId ? getCard(cardId) : undefined;
        impactCard.current = cardId;
        setLastCard(card && {
          ...card,
          areaFire: isAreaFireSpell(card),
          compactFire: realCombat.heroes.length >= DENSE_FIRE_TARGETS,
          burnOnlyFire: card.element === 'fire' &&
            card.effects.some(effect => effect.kind === 'burn') &&
            !card.effects.some(effect => effect.kind === 'damage'),
          amplifiesShock: card.effects.some(effect => effect.kind === 'amplify' && effect.status === 'shock'),
        });
        // A blocked forced move shows feedback without stopping the card.
        const { targetUid } = action;
        if (targetUid === SELF_TARGET_UID) {
          if (cardId) playCardSound(cardId);
          return playCardHits(action);
        }
        if (cardId && targetUid !== undefined && movementFailsOn(realCombat, cardId, targetUid)) {
          showMoveFail(targetUid);
        }
        // Range and Magic cards fire first; the hits land on arrival.
        const plan = shotPlanOf(realCombat, action);
        const destinations = plan && fireShots(plan);
        if (plan && destinations) {
          const flightMs = flightTimeOf(plan.kind);
          const firstImpactAt = performance.now() + flightMs;
          if (destinations.size) setLastCard(current => current && { ...current, meteorPoints: destinations });
          if (cardId) playCardSound(cardId);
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
      allowCombatAction, wavePending, playHeroTurn,
      playCardHits,
      onAction,
      realCombat,
      showMoveFail,
      fireShots,
      swing,
    ]
  );
  const controls = useCombatControls(combat, routeAction);
  const cardFlights = useCardFlights(combat);
  const settings = <SettingsDialog className="self-center">{settingInputs}</SettingsDialog>;
  const [isPaused, setIsPaused] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [showCharacter, setShowCharacter] = useState(false);
  // Out of plays: the turn ends itself after a beat (see useAutoEndTurn).
  useAutoEndTurn(
    realCombat,
    !!manualTurns || !autoEnd || !!bossEntrance.entering || isAnimating || isShooting || isPaused || isSettingsOpen || showCharacter,
    controls.endTurn
  );
  // The pile whose cards are open in the dialog, if any.
  const [openPile, setOpenPile] = useState<CardBrowserView | null>(null);
  const closePile = useCallback(() => {
    if (openPile) onPileClosed?.(openPile);
    setOpenPile(null);
  }, [openPile, onPileClosed]);
  const pops = useHitPops(
    combat.heroes,
    combat.turn,
    heroTurn.isPlaying,
    lastCard?.type,
    lastCard?.element,
    lastCard?.edge,
    hitHistory,
    cardHits.strikeIndex,
    combat.fallen,
    cardHits.knockbackImpact,
    lastCard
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
    const playBlock = (partial: boolean, isCritical?: boolean) => {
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
      const cue = () => playSound('guard', variant.rate, impactGain(partial ? .53 : .88, isCritical));
      if (when <= now) cue();
      else {
        const pending = incomingAttackTimers.current;
        const timer = window.setTimeout(() => { pending.delete(timer); cue(); }, when - now);
        pending.add(timer);
      }
    };
    const hasBlock = (pop: (typeof playerHits)[number]) =>
      pop.kind === 'hit' && !pop.tick && (pop.blocked > 0 || (pop.armored ?? 0) > 0);
    let burnOnlyLanding = false;
    for (const pop of pops) {
      if (pop.id <= seen.heroes) continue;
      seen.heroes = pop.id;
      if (hasBlock(pop)) playBlock(pop.amount > 0, pop.isCritical);
      if (pop.fireStyle === 'meteor') continue;
      if (pop.fireStyle === 'burst' && (pop.kind === 'burn' || pop.tick === 'burn')) burnOnlyLanding = true;
      else playAfflictionBurst(pop);
    }
    if (burnOnlyLanding) playCombatImpact('magic', 'fire');
    for (const pop of playerHits) {
      if (pop.id <= seen.player) continue;
      seen.player = pop.id;
      if (pop.heavenGate) continue; // Gates land with their own short, synchronized contact cue.
      if (pop.raptureBeat !== undefined && pop.tick === 'burn') {
        playCombatImpact('magic', undefined, undefined, .58, pop.amount >= 12, pop.amount <= 4);
        continue;
      }
      if (pop.kind === 'hit' && !pop.tick) {
        if (hasBlock(pop)) playBlock(pop.amount > 0, pop.isCritical);
        if (pop.bossImpact) playSound(pop.bossImpact.sound, 1, impactGain(pop.bossImpact.gain, pop.isCritical));
        else if (pop.amount > 0) {
          playCombatImpact(pop.source, pop.element, pop.edge, impactGain(pop.raptureBeat !== undefined ? .58 : .98, pop.isCritical),
            pop.edge !== 'sharp' && pop.amount >= 12, pop.amount <= 4);
        }
      } else {
        playAfflictionBurst(pop);
      }
    }
  }, [pops, playerHits]);
  // The whole view shakes when a hit lands on you (see PovImpact).
  const viewRef = useRef<HTMLDivElement>(null);
  const { drag } = controls;
  const draggedMove = drag?.handIndex === MOVEMENT_SLOT ? offeredMovement(combat) : null;
  const draggedIndex = drag?.handIndex;
  const draggedCardId = draggedIndex === undefined ? undefined : combat.hand[draggedIndex];
  const dragPreview = useMemo(() => draggedCardId === undefined ? null : ({
    player: positionForCard(combat, draggedCardId, draggedIndex).player,
    fallbackTarget: soleTargetFor(combat, draggedCardId, draggedIndex),
  }), [combat, draggedCardId, draggedIndex]);

  return (
    <div
      ref={viewRef}
      className="dueling-table relative flex h-full w-full flex-col overflow-hidden"
    >
      <SkyLightningLayer enemies={pops} player={playerHits} />
      <div inert={!!bossEntrance.entering} className="table-field-frame relative flex min-h-0 flex-1 flex-col">
        <TopBar
          location={campaignLocation ?? bossArena?.name ?? mapName}
          where={where}
          score={score}
          scoreUnit={scoreUnit}
          onOpenMenu={() => setIsPaused(true)}
          directSettings={onExitBattle ? { controls: settingInputs, onOpenChange: setIsSettingsOpen } : undefined}
          onExitBattle={onExitBattle}
          deckLabel={onChangeDeck ? 'Change Deck' : 'View deck'}
          deckDisabled={!!onChangeDeck && (isAnimating || isShooting)}
          onOpenDeck={onChangeDeck ?? (() => setOpenPile('deck'))}
          onOpenCharacter={() => { setShowCharacter(true); onCharacterOpened?.(); }}
        />
        <StatusRow combatant={combat.player} timedBuffs={combat.timedBuffs}
          runBuff={combat.borrowedPowers?.length ? <BorrowedPowerBuff powers={combat.borrowedPowers} /> : undefined} />
        {/* BATTLEFIELD (fills the space between the plate and the band) */}
        <div className="relative flex min-h-0 flex-1 flex-col">
          <ScrambleNotice combat={combat} />
          <BattlefieldView
            bossEntrance={bossEntrance}
            isDragging={drag !== null}
            denseFirePlayback={!!(lastCard?.areaFire && lastCard.compactFire && (isShooting || cardHits.isPlaying))}
            heroes={combat.heroes}
            player={combat.player}
            travelRows={combat.travelRows ?? 0}
            taxiarchLine={combat.taxiarchLine}
            terrainIndex={terrainIndex}
            bossArena={bossArena}
            skyChargeBeat={heroTurn.skyChargeBeat}
            judgmentBeat={raptureBeat}
            judgmentClosing={heroTurn.judgmentClosing && heroTurn.judgmentBeat !== -1}
            skyTorn={(heroTurn.judgmentBeat === MIKHAEL_RAPTURE_SKY_OPEN || (heroTurn.judgmentBeat ?? -1) >= 0) || combat.heroes.some(unit => unit.finalJudgmentCast)}
            focusUid={controls.focusUid}
            selectedUid={controls.selectedUid}
            aimOf={controls.aimOf}
            pickMarkerOf={controls.pickMarkerOf}
            acting={heroTurn.acting}
            lastHitIds={lastHitIdsOf(pops)}
            burnHitIds={lastHitIdsOf(pops, 'burn')}
            hexHitIds={lastHitIdsOf(pops, 'hex')}
            onTapHero={controls.tapHero}
          />
          <HeroShots acting={heroTurn.acting} />
          <PlayerShots shots={shots} sweeps={sweeps} />
          {burst && (
            <SpeedLines
              key={burst.count}
              direction={MOVEMENT_LOOK[burst.move].speedLines}
              label={burst.label}
            />
          )}
          <EnemyDustTrail wisps={enemyDust} />
          <HitNumbers pops={pops} />
          <KillBanner combat={combat} />
          <MoveFailPops pops={moveFails} />
        </div>
      </div>
      {/* BOTTOM BAND: rises over the field's foreground */}
      <div inert={!!bossEntrance.entering} className="table-console relative z-30 flex shrink-0 flex-col">
        <PlayerBar
          health={playerHealth}
          energyInspectable={tutorialCue?.selector === '.table-pips'}
          incomingDamage={isAnimating || isShooting ? 0 : incomingDamage}
          burnDamage={isAnimating || isShooting ? 0 : pendingPlayerBurnDamage(realCombat)}
          hexDamage={isAnimating || isShooting ? 0 : hexDamage}
          level={character.level}
          lethal={lethal && !isAnimating}
          combat={combat}
          hits={playerHits}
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
          onTapCard={controls.tapCard}
          onPressCard={controls.pressCard}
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
      <div className="hero-plate-layer pointer-events-none absolute inset-0 z-[32]" />
      {bossEntrance.entering && <BossEntrance boss={bossEntrance.entering} onSkip={bossEntrance.skip} />}
      <AutoAimPreview
        uids={controls.autoAimUids}
        chains={controls.autoAimChains}
        isLethalOn={controls.isAutoAimLethal}
        modifiersOn={controls.autoAimModifiersOn}
      />
      {drag && (draggedCardId !== undefined || draggedMove) && (
        <>
          <DraggedCard
            cardId={draggedCardId}
            usesSpent={(draggedCardId && combat.usesSpent[draggedCardId]) ?? 0}
            fatigue={draggedCardId ? fatigueAt(combat, drag.handIndex) : 0}
            killsThisTurn={combat.killsThisTurn ?? 0} followUpReady={combat.followUpReady}
            attacker={dragPreview?.player ?? combat.player}
            target={combat.heroes.find((unit) => unit.uid === controls.hoverUid) ??
              dragPreview?.fallbackTarget}
            box={drag.card}
            glow={controls.selfGlow}
          >
            {draggedMove ? <MovementCard move={draggedMove} cost={movementCost(combat, draggedMove)} usesRush={movementUsesRush(combat, draggedMove)} disabled={false} blockReason={null} onPlay={() => {}} /> : undefined}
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
      {/* A TURN OR A CARD'S HITS ARE PLAYING: SWALLOW TAPS UNTIL DONE */}
      {/* HITS ON YOU LAND ON THE WHOLE SCREEN */}
      <PovImpact hits={playerHits} burnStacks={combat.player.statuses.burn} shakeRef={viewRef}
        raptureBeat={heroTurn.judgmentBeat} raptureClosing={heroTurn.judgmentClosing} />
      {(isAnimating || isShooting) && <div className="absolute inset-0 z-50" />}
      {tutorialCue && !isAnimating && !isShooting && !isPaused && !isSettingsOpen && !showCharacter && !openPile && !drag && (
        <TutorialSpotlight {...(controls.heldIndex !== null && controls.autoAimUids.length > 0
          ? { selector: '[data-hero-uid="' + controls.autoAimUids[0] + '"] .hero-flight', label: 'Choose a target' }
          : tutorialCue)} />
      )}
      {showCharacter && (
        <BattleCharacterSheet deck={deck} artifacts={artifacts} levelGuide={levelGuide} vitals={{ hp: combat.player.hp, maxHp: combat.player.maxHp, guard: combat.player.guard, energy: combat.energy }} onRespec={onRespec} character={character} onAction={onAction} onClose={() => { setShowCharacter(false); onCharacterClosed?.(); }} />
      )}
      {openPile && (
        <PileDialog
          pile={openPile}
          cards={openPile === 'deck' ? deck : pileCards(combat, openPile)}
          usesSpent={combat.usesSpent}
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
          settings={settings}
          actions={pauseActions}
          onClose={() => setIsPaused(false)}
        />
      )}
    </div>
  );
};
