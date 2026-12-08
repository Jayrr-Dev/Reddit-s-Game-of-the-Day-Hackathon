import { TaxiarchTactics } from './TaxiarchTactics';
// ===================================================================
// BATTLEFIELD VIEW
// The 3 x 3 battlefield as a parallax scene. Layers, back to front:
// backdrop -> Horizon -> Backline -> ground shade -> Front line ->
// foreground. A nearer row always draws over a farther one. The camera (--cam) leans
// toward the focused hero, and rests when focus is still.
// Heroes keep their field slots as they glide between rows; fallen heroes
// play their death in place first (see useFallenHeroes). A boss's first
// appearance plays its entrance over the field (see useBossEntrance).
// ===================================================================

import { BOSS_ENTRANCE_MS, BOSS_LANDING_MS, bossEntranceOf } from '../../../content/bossEntrances';
import { RioStormArena } from './RioStormArena';
import { bossIntroOf } from '../../../content/bossIntros';
import { memo, useCallback, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { activeRows, drawColumnOf, rowDepth, sizeOf } from '../../../../shared/game/battlefield';
import { BATTLEFIELD_COLUMNS } from '../../../../shared/game/rules';
import type { Combatant, HeroRow, HeroUnit, ObstacleRuin } from '../../../../shared/game/types';
import { weatherOf } from '../../../content/fieldWeather';
import { isBoss, type HeroAction } from '../../../content/heroLooks';
import { FieldWeather } from './FieldWeather';
import { FIELD_ATTR, HERO_UID_ATTR } from '../../../hooks/useCardDrag';
import { playSound } from '../../../lib/gameAudio';
import './wavePresentation.css';
import { cssVars, depthStyle } from '../../../lib/cssVars';
import { type BattleTerrain, Backdrop, mapNameOf } from './Backdrop';
import { battlefieldZoomFor } from '../../../content/battlefieldCamera';
import { RioFeatherPalette } from '../../../content/rioPalette';
import { CorruptedSunBackdrop } from './CorruptedSunBackdrop';
import { KemorBackdrop } from './KemorBackdrop';
import { hasKemorReleasedSun } from '../../../../shared/game/kemor';
import type { BossArena } from '../../../content/bossArenas';
import type { AimState, PickMarker } from '../../../hooks/useCombatControls';
import { seeThroughUids } from '../../../lib/seeThrough';
import type { SpellAtmosphereLayer } from '../../../hooks/useSpellAtmosphere';
import { SceneEmbers } from '../menu/SceneEmbers';
import type { useBossEntrance } from '../../../hooks/useBossEntrance';
import { useFallenHeroes, type PillarDrop } from '../../../hooks/useFallenHeroes';
import { HERO_LAYOUT_ATTR, usePlateSpacing } from '../../../hooks/usePlateSpacing';

import { DENSE_FIRE_TARGETS } from '../../../lib/effectScale';
import { useBarrelRelief } from '../../../hooks/useBarrelRelief';
import { HeroOnField, RuinOnField } from './HeroOnField';
import { BattlefieldObjects, CryobombGround, TrapBurstLayer } from './BattlefieldObjects';
import { fieldUnitAnchors, type FieldExplosion, type FieldHit, type FieldObject } from '../../../../shared/game/fieldObjects';
import { RaptureWhiteout } from './MikhaelJudgment';
import { FrostShatters } from './FrostShatters';

// --- TYPES ---
export type BattlefieldViewProps = {
  /** The light pillar the current spell drops: its kills fall as their lasers land. */
  pillarDrop?: PillarDrop | undefined;
  spellAtmosphere?: readonly SpellAtmosphereLayer[] | undefined;
  cataclysmHeat?: number;
  bossEntrance: ReturnType<typeof useBossEntrance>;
  denseFirePlayback: boolean;
  arrivalDelays: ReadonlyMap<number, number>;
  formationPending: boolean;
  waveArrivalKey?: string | undefined;
  /** The heroes spend this turn walking in, so they show Arriving, not an attack. */
  isArriving?: boolean;
  isDragging: boolean;
  heroes: readonly HeroUnit[];
  actualFallen?: readonly HeroUnit[] | undefined;
  player: Combatant;
  terrainIndex: number;
  ambushRegion?: number | undefined;
  bossArena?: BossArena | undefined;
  cityBackdrop?: BattleTerrain | undefined;
  skyChargeBeat?: HeroAction['skyChargeBeat'];
  skyTorn?: boolean;
  judgmentBeat?: number | undefined;
  judgmentClosing?: boolean;
  travelRows: number;
  combatTurn: number;
  /** Broken Walls and Gates leave ruins where they stood until the villain Charges past them. */
  ruins: readonly ObstacleRuin[];
  taxiarchLine?: number | undefined;
  focusUid: number | null;
  selectedUid: number | null;
  /** Aim state per hero uid while a card is held (empty when none). */
  aimOf: (uid: number) => AimState;
  /** The Target pick marker on a hero, if a held card picked it. */
  pickMarkerOf: (uid: number) => PickMarker | null;
  /** Heroes whose move is playing right now, with its style (hero turn). */
  acting: ReadonlyMap<number, HeroAction>;
  /** The newest hit still floating over each hurt hero, by uid. */
  lastHitIds: ReadonlyMap<number, number>;
  burnHitIds: ReadonlyMap<number, number>;
  /** The newest Hex detonation on each hero, by uid: its seal bursts. */
  hexHitIds: ReadonlyMap<number, number>;
  onTapHero: (uid: number) => void;
  fieldObjects?: readonly FieldObject[] | undefined;
  fieldWindupUids?: readonly number[] | undefined;
  fieldCastUid?: number | undefined;
  interceptIntentUid?: number | undefined;
  tauntIntentUid?: number | undefined;
  fieldTauntUid?: number | undefined;
  cryobombsPriming?: readonly FieldExplosion[] | undefined;
  fieldExplosions?: readonly FieldExplosion[] | undefined;
  whiteoutCast?: number | undefined;
  corruptedSunActive?: boolean;
  kemorSunRumble?: 2 | 3 | undefined;
  stormBeat?: number | undefined;
  fieldHits?: readonly FieldHit[] | undefined;
  placementKind?: FieldObject['kind'] | undefined;
  placementSlots: readonly number[];
  pickedPlacementSlots: readonly number[];
  activePlacementSlot?: number | undefined;
  onPlace: (slot: number) => void;
  onDisarmTrap: (uid: number) => void;
};

// --- CONSTANTS ---
/** How far (px) the camera leans per column away from the centre. */
const CAMERA_LEAN_PX = 1;
/** A quick change of target never flashes its name. */
const SELECTED_NAME_REVEAL_MS = 300;
const HOVER_NAME_REVEAL_MS = 200;
/** Parallax depth of each row's layer. */
const ROW_DEPTH: Record<HeroRow, number> = {
  horizon: 0.45,
  back: 0.65,
  front: 1,
};

// --- HELPERS ---
/** Camera offset (px) that leans toward the focused hero. */
const cameraFor = (focused: HeroUnit | undefined, field: readonly HeroUnit[]): number => {
  if (!focused) return 0;
  const centre = drawColumnOf(focused, field) + sizeOf(focused) / 2;
  return -(centre - BATTLEFIELD_COLUMNS / 2) * CAMERA_LEAN_PX;
};

// --- SUBCOMPONENTS ---
/** One parallax layer holding a row; the inner box keeps the columns aligned. */
const RowLayer = ({
  row,
  children,
}: {
  row: HeroRow;
  children: ReactNode;
}) => (
  <div
    className="table-hero-row parallax-layer pointer-events-none absolute -inset-x-8 inset-y-0"
    style={{ ...depthStyle(ROW_DEPTH[row]), zIndex: 4 - rowDepth(row) * 2 }}
  >
    <div className="absolute inset-y-0 left-10 right-10" {...{ [HERO_LAYOUT_ATTR]: true }}>{children}</div>
  </div>
);

/** Reveal a name only once its target has settled; cancel stale reveals. */
function useDelayedName(uid: number | null, delayMs: number): number | null {
  const [revealedUid, setRevealedUid] = useState<number | null>(null);
  useLayoutEffect(() => {
    setRevealedUid(null);
    if (uid === null) return;
    const timer = window.setTimeout(() => setRevealedUid(uid), delayMs);
    return () => window.clearTimeout(timer);
  }, [uid, delayMs]);
  return revealedUid === uid ? revealedUid : null;
}

// --- COMPONENT ---

/** Renders the scene with every hero in its row and columns. */
export const BattlefieldView = memo(function BattlefieldView({
  bossEntrance,
  arrivalDelays,
  formationPending,
  waveArrivalKey,
  isArriving = false,
  denseFirePlayback,
  isDragging,
  heroes,
  actualFallen,
  player,
  terrainIndex,
  ambushRegion,
  bossArena,
  cityBackdrop,
  skyChargeBeat,
  skyTorn,
  judgmentBeat,
  judgmentClosing,
  travelRows,
  combatTurn,
  ruins,
  taxiarchLine,
  focusUid,
  selectedUid,
  aimOf,
  pickMarkerOf,
  acting,
  lastHitIds,
  burnHitIds,
  hexHitIds,
  onTapHero,
  pillarDrop,
  spellAtmosphere, cataclysmHeat = 0,
  fieldObjects, fieldWindupUids, fieldCastUid, interceptIntentUid, tauntIntentUid, fieldTauntUid, cryobombsPriming, fieldExplosions, fieldHits, whiteoutCast, corruptedSunActive, kemorSunRumble, stormBeat, placementKind, placementSlots, pickedPlacementSlots, activePlacementSlot, onPlace, onDisarmTrap,
}: BattlefieldViewProps) {
  const fieldRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (waveArrivalKey === undefined || !arrivalDelays.size) return;
    // WAVE ARRIVAL CUE: sound only. The field no longer jolts as a wave lands (Sam found it jarring).
    const step = window.setTimeout(() => playSound('enemyStep', .92, .54), 75);
    // War drums under the footsteps announce the new wave.
    playSound('waveDrums', 1, .62);
    return () => window.clearTimeout(step);
  }, [waveArrivalKey, arrivalDelays]);
  // Measure the visible combat field, not the whole page or the sprite.
  useLayoutEffect(() => {
    const stage = fieldRef.current;
    if (!stage) return;
    const measure = () => stage.style.setProperty('--combat-field-height', stage.clientHeight + 'px');
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);
  const tapHeroRef = useRef(onTapHero);
  useLayoutEffect(() => { tapHeroRef.current = onTapHero; }, [onTapHero]);
  // Pointer frames can change aim without replacing every hero's event handler.
  const tapHero = useCallback((uid: number) => tapHeroRef.current(uid), []);
  const [hoveredUid, setHoveredUid] = useState<number | null>(null);
  const activeHover = heroes.some(unit => unit.uid === hoveredUid) ? hoveredUid : null;
  const [seeThrough, setSeeThrough] = useState<ReadonlySet<number>>(() => new Set());
  const hoverAim = activeHover === null ? 'idle' : aimOf(activeHover);
  useLayoutEffect(() => {
    const stage = fieldRef.current;
    const boxOf = (uid: number) => stage?.querySelector(`[${HERO_UID_ATTR}="${uid}"] [data-hero-visual-box]`)?.getBoundingClientRect() ?? null;
    const next = seeThroughUids(heroes, activeHover, aimOf, boxOf);
    setSeeThrough(current => current.size === next.size && [...next].every(uid => current.has(uid)) ? current : next);
  }, [heroes, activeHover, hoverAim, aimOf]);
  const selectedName = useDelayedName(selectedUid, SELECTED_NAME_REVEAL_MS);
  const hoveredName = useDelayedName(activeHover, HOVER_NAME_REVEAL_MS);
  const nameUid = activeHover === null ? selectedName : hoveredName;
  usePlateSpacing(fieldRef, heroes, !!bossEntrance.entering, denseFirePlayback || isDragging);
  useBarrelRelief(fieldRef, heroes, fieldObjects);
  const fallen = useFallenHeroes(heroes, fieldExplosions, pillarDrop, actualFallen);
  const activeUids = new Set(heroes.map(unit => unit.uid));
  const ghosts = fallen.ghosts.filter(ghost => !ghost.taxiarchStar && !activeUids.has(ghost.uid));
  const hitPause = fallen.hitPause.filter(ghost => !activeUids.has(ghost.uid));

  // A boss's death shakes the whole field and flashes it white.
  const isBossFalling = ghosts.some(unit => isBoss(unit) && !unit.secretRetreat && unit.heroId !== "kemor" && unit.heroId !== "grandGriffon");
  // A signature blow struck in Melee (a dive from the sky) lands hard.
  const isHeavyBlow = [...acting.values()].some(
    (action) => action.isSignature && action.style === 'melee'
  );
  const shakeClass = isBossFalling
    ? 'animate-field-shake'
    : isHeavyBlow
      ? 'animate-dive-shake'
      : bossEntrance.entering && bossEntrance.entering.heroId !== 'grandGriffon' && ['sky', 'impact'].includes(bossIntroOf(bossEntrance.entering.heroId).effect)
        ? 'boss-entrance-shake'
        : '';
  const entrance = bossEntrance.entering && bossEntranceOf(bossEntrance.entering.heroId);
  const skipClass = bossEntrance.isSkipped ? 'boss-entrance-skipped' : '';
  const cervielDark = heroes.some(unit => unit.phase === 2 && unit.hp > 0);
  const formation = useMemo(() => fieldObjects?.some(object => object.kind !== 'explodingBarrel')
    ? [...heroes, ...fieldUnitAnchors({ fieldObjects }, false)] : heroes, [heroes, fieldObjects]);
  const focused = heroes.find((unit) => unit.uid === focusUid);
  const taxiarch = heroes.find(unit => unit.taxiarch);

  const rioStormUnit = heroes.find(unit => unit.heroId === 'grandGriffon' && unit.hp > 0 && !unit.inReserve);
  const kemorStorm = heroes.some(unit => unit.heroId === 'kemor' && unit.hp > 0 &&
    ((unit.hellsDomainBurn ?? 0) > 0 || unit.ruthlessSun !== undefined));
  const backdrop = bossArena?.motion === 'kemor' ? <KemorBackdrop revealed={heroes.some(unit => unit.heroId === 'kemor' && hasKemorReleasedSun(unit))}
    domainBurn={heroes.find(unit => unit.heroId === 'kemor' && unit.hp > 0)?.hellsDomainBurn ?? 0} /> : <Backdrop terrainIndex={terrainIndex} ambushRegion={ambushRegion} bossArena={bossArena} cityBackdrop={cityBackdrop} depths={ROW_DEPTH} hasHorizon={activeRows().includes('horizon')} skyChargeBeat={skyChargeBeat} skyTorn={skyTorn}
            judgmentBeat={judgmentBeat} judgmentClosing={judgmentClosing} />;

  return (
    <div
      ref={fieldRef}
      data-arena-ground-plane={bossArena?.groundPlane}
      className={`parallax-stage relative min-h-0 flex-1 overflow-hidden ${skipClass}`}
      {...{ [FIELD_ATTR]: true }}
      style={cssVars({ '--cam': cameraFor(focused, formation), '--battlefield-zoom': battlefieldZoomFor((bossArena ?? cityBackdrop)?.name ?? mapNameOf(terrainIndex), travelRows), '--arena-half-ground': Number(bossArena?.groundPlane === 'half'), '--intro-ms': entrance?.durationMs ?? BOSS_ENTRANCE_MS, '--landing-ms': entrance?.landingMs ?? BOSS_LANDING_MS })}
    >
      {formation.some(unit => unit.heroId === 'grandGriffon') && <RioFeatherPalette />}
      <div data-kemor-sun-rumble={shakeClass ? undefined : kemorSunRumble} className={`absolute isolate inset-0 ${shakeClass}`}>
        <div className="field-camera pointer-events-none absolute inset-0" style={{ transformOrigin: bossArena?.motion === 'kemor' ? '50% 50%' : '50% var(--horizon)' }}>
          {corruptedSunActive ? <CorruptedSunBackdrop>{backdrop}</CorruptedSunBackdrop> : backdrop}
          <div className="cataclysm-sky-glow" aria-hidden="true" style={{ opacity: cataclysmHeat }}>
            {cataclysmHeat > 0 && <><span /><span /><span /></>}
          </div>
          {kemorStorm && <div className="kemor-storm" aria-hidden="true">
            <i className="kemor-storm__cloud" /><i className="kemor-storm__cloud" />
          </div>}
          {taxiarch?.taxiarch && <TaxiarchTactics unit={taxiarch} playerLine={taxiarchLine ?? Math.max(0, Math.min(2, -travelRows))} />}
          <div aria-hidden="true" data-cerviel-dark={cervielDark ? '' : undefined}
            className="pointer-events-none absolute inset-0 bg-[#090611] transition-opacity duration-[1300ms] motion-reduce:transition-none"
            style={{ opacity: cervielDark ? 0.57 : 0 }} />
        </div>
        <div
          className="parallax-layer pointer-events-none absolute -inset-x-8 bottom-0 h-1/2"
          style={{
            ...depthStyle(0.8),
            zIndex: 3,
            background: `linear-gradient(transparent, rgb(20 14 24 / 0.18))`,
          }}
        />
        {rioStormUnit && <RioStormArena key={rioStormUnit.uid} hp={rioStormUnit.hp} maxHp={rioStormUnit.maxHp}
          introducing={bossEntrance.entering?.uid === rioStormUnit.uid} />}
        <div className="pointer-events-none absolute inset-0 z-0" data-heaven-seal-plane aria-hidden="true" />
        <div className="field-object-camera field-object-ground-camera"><CryobombGround explosions={fieldExplosions} whiteoutCast={whiteoutCast} /></div>
        <FieldWeather key={whiteoutCast ?? 'ambient'} weather={whiteoutCast ? 'snow' : weatherOf(heroes)} overArena={bossArena !== undefined} />
        {stormBeat !== undefined && <FieldWeather weather="storm" pulse={stormBeat} />}
        {spellAtmosphere?.map(layer => <SceneEmbers
          key={layer.element + ':' + (layer.burstId ?? 'channel')} battlefield={layer.strength}
          burst={layer.burstId !== undefined} element={layer.element} />)}
        {ruins.map(ruin => <RowLayer key={`ruin:${ruin.heroId}:${ruin.row}:${ruin.col}`} row={ruin.row}><RuinOnField ruin={ruin} field={heroes} /></RowLayer>)}
        {[
          ...heroes.map(unit => ({ unit, isDying: false, beforeDeath: false })),
          ...hitPause.map(unit => ({ unit, isDying: false, beforeDeath: true })),
          ...ghosts.map(unit => ({ unit, isDying: true, beforeDeath: false })),
        ].map(({ unit, isDying, beforeDeath }) => (
          <RowLayer key={unit.uid} row={unit.row}>
            <HeroOnField unit={unit} player={player} combatTurn={combatTurn} travelRows={travelRows} formationDelay={arrivalDelays.get(unit.uid)} formationPending={formationPending} isArriving={isArriving} isDying={isDying} beforeDeath={beforeDeath} fieldObjects={fieldObjects}
              compactBurn={heroes.length + ghosts.length >= DENSE_FIRE_TARGETS}
              isFocused={!isDying && unit.uid === focusUid}
              showName={!isDying && unit.uid === nameUid}
              aim={isDying || beforeDeath ? 'idle' : aimOf(unit.uid)} aimOf={aimOf}
              pickMarker={isDying ? null : pickMarkerOf(unit.uid)}
              entering={bossEntrance.entering?.uid === unit.uid}
              entranceAction={bossEntrance.entering?.uid === unit.uid ? bossEntrance.action : null}
              action={isDying ? null : acting.get(unit.uid) ?? null}
              lastHitId={isDying ? null : lastHitIds.get(unit.uid) ?? null}
              burnHitId={burnHitIds.get(unit.uid) ?? null}
              hexHitId={hexHitIds.get(unit.uid) ?? null}
              field={heroes} formation={formation} onTap={tapHero} onHover={setHoveredUid}
              seeThrough={!isDying && seeThrough.has(unit.uid)} />
          </RowLayer>
        ))}
      </div>
      <div className="field-object-camera" data-field-world-camera="">
        <BattlefieldObjects player={player} objects={fieldObjects} windupUids={fieldWindupUids} fieldCastUid={fieldCastUid} interceptIntentUid={interceptIntentUid} tauntIntentUid={tauntIntentUid} fieldTauntUid={fieldTauntUid} cryobombsPriming={cryobombsPriming} explosions={fieldExplosions} hits={fieldHits}
        placementKind={placementKind} placementSlots={placementSlots} pickedSlots={pickedPlacementSlots} activeSlot={activePlacementSlot} onPlace={onPlace} onDisarmTrap={onDisarmTrap} aimOf={aimOf} onTapUnit={onTapHero} />
      </div>
      <TrapBurstLayer explosions={fieldExplosions} />
      <FrostShatters stage={fieldRef} player={player} heroes={heroes} />
      <RaptureWhiteout beat={judgmentBeat} closing={!!judgmentClosing} />
      {waveArrivalKey !== undefined && formationPending && <div className="formation-fade" aria-hidden="true" key={waveArrivalKey} />}
      {isBossFalling && (
        <div className="pointer-events-none absolute inset-0 bg-[#fffbe8] opacity-0 animate-boss-flash" />
      )}
    </div>
  );
});
