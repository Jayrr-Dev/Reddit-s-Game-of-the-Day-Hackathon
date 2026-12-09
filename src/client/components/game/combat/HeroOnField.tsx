import { isKemorHovering, kemorIdleStance, RUTHLESS_SUN } from '../../../../shared/game/kemor';
// ===================================================================
// HERO ON FIELD
// One hero placed on the 3 x 2 battlefield. Front-row heroes are drawn
// tall and low; Backline heroes smaller, higher and dimmer, Horizon
// heroes smallest and faded (Out of Range), so depth
// reads at a glance. Each hero has intent above and health below. Tapping a hero focuses it (and aims the selected
// card at it when that is a legal target).
// ===================================================================

import { KemorDefeat, KemorFlightStreaks, KemorSunEffect, KemorHexShield } from './KemorFigure';
import { SlothBowlingRoll } from './SlothBowlingRoll';
import './secret-retreat.css';
import './kemor-hit-recoil.css';
import { CervielSecondPhase } from './CervielSecondPhase';
import { memo, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import {
  aloftApproachOf,
  aloftDistance,
  drawColumnOf,
  isAloft,
  combatRowOf,
  isDeep,
  rowDepth,
  sizeOf,
  isObstacle,
} from '../../../../shared/game/battlefield';
import { rowLabel } from '../../../../shared/game/describe';
import { prefersReducedMotion } from '../../../lib/motion';
import { cssVars } from '../../../lib/cssVars';
import { rowDistanceScale, rowFormationSpan, rowGroundBottom, rowPerspective } from './rowPerspective';
import { getHero, heroVisualTemplateOf, unitTypeOf } from '../../../../shared/game/heroes';
import { BATTLEFIELD_COLUMNS, TIERED_MAX_TIER } from '../../../../shared/game/rules';
import type {
  Combatant,
  HeroRow,
  HeroSize,
  HeroUnit,
  ObstacleRuin,
} from '../../../../shared/game/types';
import {
  HERO_AFFLICTION_BOX_ATTR,
  HERO_ANCHOR_ATTR,
  HERO_ROW_ATTR,
  HERO_UID_ATTR,
} from '../../../hooks/useCardDrag';
import type { AimState, PickMarker } from '../../../hooks/useCombatControls';
import {
  bossStageOf,
  type BossStage,
  drawSizeOf,
  isBoss,
  type HeroAction,
  type HeroActionStyle,
} from '../../../content/heroLooks';
import { regionalAspectOf } from '../../../content/regionalSprites';
import { bossIntroIdOf, bossIntroOf } from '../../../content/bossIntros';
import { ASSASSIN_ART, BODY_HEIGHT, BODY_WIDTH, figureAspect, headTopShare, idleSwayScaleOf } from '../../../lib/heroFigure';
import { FIGURE_BOUNDS } from '../../../content/figureBounds';
import { artSoleOffsetShare, bodyHeightShare, heightInchesOf, unitHeightOf, unitHeightScaleOf } from '../../../content/unitHeight';
import { frostTintStyleOf } from '../../../content/frostTint';
import { moodOf } from '../../../lib/heroMood';
import { seeded } from '../../../lib/seeded';
import { GroundShadow, MikhaelFloorShadow, RioFloorShadow } from './GroundShadow';
import { SpriteBurn, UnitBurn } from './BurnEffect';
import { ShockAura } from './ShockAura';
import { DisruptCircle } from './DisruptCircle';
import { FrostAura } from './FrostAura';
import { HexAura } from './HexAura';
import { ScrambleScribble } from './ScrambleScribble';
import { FrostTintFilter } from './FrostTintFilter';
import { GodlyBlessingBody } from './GodlyBlessingBody';
import { useReplayOnHit } from '../../../hooks/useReplayOnHit';
import { HeroFigure } from './HeroFigure';
import { HighPriestLeoFigure } from './HighPriestLeoFigure';
import { RuinFigure } from './CreatureFigure';
import { createHeroUnit } from '../../../../shared/game/combat';
import { hasGlacierClip } from './glacierClips';
import { hasPaintedRegionalPose } from './PaintedRegionalPose';
import type { FieldObject } from '../../../../shared/game/fieldObjects';
import { HeroPlate } from './HeroPlate';
import { EnemyHealthShield } from './EnemyHealthShield';
import { PickMark } from './PickMark';
import { MagicCircle } from '../fx/MagicCircle';
import { RioSkySeals } from './RioTwinMagic';
import { UnitReactionDeath, UnitReactionImage, useUnitReactions } from './UnitReaction';
import { preloadRioDefeat, RioDefeat } from './RioDefeat';
import { preloadTyrellDefeat, TyrellDefeat } from './TyrellDefeat';
import { TYRELL_ID } from '../../../../shared/game/tyrell';
import { TYRELL_IDLE_HEAD_Y, TYRELL_IDLE_SOLE_Y, TYRELL_LEGACY_DISPLAY_SCALE, tyrellClipMs, tyrellClipOf, tyrellFootworkKeyframes } from '../../../content/tyrellMotion';
import { RIO_INTRO_SCREECH_DURATION_MS, RIO_PROUD_CRY } from '../../../content/rioIntroCue';
import { RIO_THUNDERCRY_DURATION_MS } from '../../../content/rioThundercryMotion';
import { rioStormActive } from '../../../content/rioStorm';
import { rioPoseOf, rioShouldHover } from '../../../content/rioMotion';
import { rioLightningIsActive, RIO_TWIN_LIGHTNING, RIO_TWIN_SKIES } from '../../../../shared/game/rioAir';

// --- TYPES ---
export type HeroOnFieldProps = {
  compactBurn: boolean;
  unit: HeroUnit;
  player: Combatant;
  isFocused: boolean;
  showName: boolean;
  aim: AimState;
  aimOf?: ((uid: number) => AimState) | undefined;
  /** Set while a held Target card has picked this hero. */
  pickMarker: PickMarker | null;
  /** How this hero's move animates while it plays; null when idle. */
  action: HeroAction | null;
  entering?: boolean;
  formationDelay?: number | undefined;
  formationPending: boolean;
  /** True on a fresh wave's arrival turn (the intent chip reads Arriving). */
  isArriving?: boolean;
  entranceAction?: HeroAction | null;
  /**
   * The newest direct hit whose number still floats over this hero, or null.
   * The hero winces while it floats and flinches once per new hit.
   */
  lastHitId: number | null;
  burnHitId: number | null;
  /** The newest Hex detonation on this hero, or null: its Hex seal bursts once per id. */
  hexHitId?: number | null;
  /** True for a fallen hero playing its death (display only). */
  isDying?: boolean;
  /** A lethal barrel hit has landed; hold the model until its damage number reads. */
  beforeDeath?: boolean;
  /** Every hero on the field (what this one plans depends on them). */
  field: readonly HeroUnit[];
  formation: readonly HeroUnit[];
  combatTurn: number;
  travelRows: number;
  fieldObjects?: readonly FieldObject[] | undefined;
  onTap: (uid: number) => void;
  onHover: (uid: number | null) => void;
  /**
   * SEE-THROUGH: set while a card is aimed at a hero standing behind this
   * one, so a big front unit fades instead of hiding its target.
   */
  seeThrough?: boolean;
};

// --- CONSTANTS ---
/** How many columns wide a boss is drawn. */
const BOSS_DRAW_COLUMNS = 3;
// The Citadel art has a lower horizon than the combat layout. In the
// lane container, visible stone starts at 75%; the near edge is 100%.
const CITADEL_FLOOR_START = 0.75;
/**
 * A boss may be drawn this much wider than the field, so it fills both
 * rows' height; only its wingtips spill past the edges.
 */
const BOSS_OVERSPILL = 1.25;
/**
 * A staged boss's drawing may be this wide, as a share of the field (its
 * wingtips spill a little past the drawing itself).
 */
const STAGED_BOSS_SPAN = 0.95;

/**
 * How the whole body moves during each kind of move (the prop's own
 * swing, draw or cast is drawn inside HeroFigure):
 *   melee    steps forward into the swing
 *   range    leans back as the shot recoils
 *   magic    rises as the spell is cast
 *   support  swells briefly
 */
const BODY_ACTION_CLASS: Record<HeroActionStyle, string> = {
  melee: 'animate-hero-lunge',
  range: 'animate-hero-recoil',
  magic: 'animate-hero-cast',
  support: 'animate-hero-pulse',
};

/**
 * Moves that lift the unit off the ground (index.css, UNIT LIFT): set on
 * the field box, so the shadow, which sits outside the body, answers it.
 */
const LIFT_ACTION_CLASS: Partial<Record<HeroActionStyle, string>> = {
  magic: 'animate-unit-cast-lift',
};

/** The body's motion for a move; a forward cut lunges deeper. */
const bodyActionClass = (action: HeroAction): string =>
  action.colossusCharging || action.cervielVolleyKey !== undefined || action.khanAttackPhase || action.wolfAttack ? '' :
  action.style === 'melee' &&
  (action.swing === 'forward' || action.swing === 'forwardRight')
    ? 'animate-hero-lunge-deep'
    : BODY_ACTION_CLASS[action.style];

/**
 * March-in stagger (ms): heroes enter one column after another, each
 * row a beat behind the one nearer, so a new wave reads as a march.
 */
const MARCH_STAGGER_PER_COL_MS = 70;
const MARCH_ROW_DELAY_MS = 90;

/** When this hero starts marching in. */
const marchDelayMs = (unit: HeroUnit): number =>
  unit.col * MARCH_STAGGER_PER_COL_MS + rowDepth(unit.row) * MARCH_ROW_DELAY_MS;

/**
 * How far-off each row looks: the Midline is drawn at full brightness
 * (Sam found the old 75% dim too dark), the Backline lightly dimmed and
 * faded (it is Out of Range; Sam found 60% / 70% too dark). Filter and opacity only.
 */
const ROW_TINT_CLASS: Record<HeroRow, string> = {
  front: '',
  back: '',
  horizon: 'brightness-80 opacity-85',
};

/**
 * Idle sway: each hero rocks on its own period, phase, strength, tilt,
 * bob and starting side, so the horde never moves in lockstep. Parallax:
 * the front row (nearer) sways about twice as far as the back row.
 * Amounts were trimmed ~30% at Sam's ask (2026-11-26).
 */
const SWAY_PERIOD_MIN_MS = 2800;
const SWAY_PERIOD_SPREAD_MS = 3000;
const SWAY_PX: Record<HeroRow, { min: number; spread: number }> = {
  front: { min: 1.6, spread: 1.2 },
  back: { min: 0.8, spread: 0.6 },
  horizon: { min: 0.4, spread: 0.3 },
};
/** Tilt (deg) per px of sway: some heroes rock stiffly, others lean in. */
const SWAY_TILT_PER_PX = { min: 0.12, spread: 0.3 } as const;
/** Lift (px) per px of sway as the weight passes centre (a breathing bob). */
const SWAY_BOB_PER_PX = { min: 0, spread: 0.35 } as const;

/** Keep tall front models below the back row's intents after lifting their feet. */
const FRONT_DRAW_TRIM_PX = 58;

const AIM_CLASS: Record<AimState, string> = {
  idle: '',
  legal: 'drop-shadow-[0_0_8px_var(--color-accent)]',
  locked: 'drop-shadow-[0_0_14px_var(--color-accent)]',
  illegal: 'opacity-35 grayscale',
  marked: 'drop-shadow-[0_0_8px_var(--color-hp)]',
  struck: 'drop-shadow-[0_0_16px_var(--color-hp)] brightness-110',
};

// --- HELPERS ---
/** Absolute box for a hero from its row, column and size. */
/** Keep winged and flight-capable actors on the full-depth air rows. */
function usesAirRows(unit: HeroUnit) {
  if (isAloft(unit) || unit.taxiarchStar) return true;
  if (unit.heroId === 'grandGriffon') return false; // A planted Rio uses the projected floor on half-ground maps.
  const type = unitTypeOf(unit.heroId);
  if (type === 'angel' || type === 'dragon') return true;
  const def = getHero(unit.heroId);
  return [def.moves, def.secondPhase?.moves ?? []].some(moves =>
    moves.some(move => move.effects.some(effect => effect.kind === 'soar')));
}

const laneHeightAtFeetOf = (unit: HeroUnit) => isDeep(unit) ? 0.82 : isBoss(unit) || heroVisualTemplateOf(unit.heroId) === 'apollyonSeraph' ? 0.76 : 0.58;

const boxStyle = (unit: HeroUnit, field: readonly HeroUnit[], sunDepth?: number): CSSProperties => {
  // Project each Hover lane onto the floor; the engine still owns the actual distance.
  const { feet } = rowPerspective(unit.row);
  const castScale = sunDepth === undefined ? 1 : .95 - sunDepth * .12;
  const oversized = isBoss(unit) || heroVisualTemplateOf(unit.heroId) === 'apollyonSeraph';
  const depthScale = rowDistanceScale(unit.row);
  const columnCenter = (drawColumnOf(unit, field) + sizeOf(unit) / 2) / BATTLEFIELD_COLUMNS;
  const horizontalSpan = rowFormationSpan(unit.row);
  const span =
    unit.heroId === 'angelArcher'
      ? Math.max(horizontalSpan, 0.96)
      : horizontalSpan;
  const center = 0.5 + (columnCenter - 0.5) * span;
  const columns = oversized ? BOSS_DRAW_COLUMNS : sizeOf(unit);
  const width = (columns / BATTLEFIELD_COLUMNS) * depthScale * castScale;
  const heightAtFeet = laneHeightAtFeetOf(unit);
  return {
    left: `${100 * (center - width / 2)}%`,
    width: `${100 * width}%`,
    bottom: sunDepth ? `calc(${rowGroundBottom(unit.row, usesAirRows(unit))} + clamp(12px, ${sunDepth * 8}%, ${sunDepth * 36}px))` : rowGroundBottom(unit.row, usesAirRows(unit)),
    ...cssVars({ '--aloft-feet-depth': feet, '--aloft-front-row': Number(unit.row === 'front') }),
    height: unit.row === 'front' ? `max(0px, calc(${100 * feet * heightAtFeet * castScale}% - ${FRONT_DRAW_TRIM_PX * castScale}px))` :
      `${100 * feet * heightAtFeet}%`,
  };
};

/** An idle-art box in frame percentages. FX and weapons in motion don't move the HUD. */
const visualBoxStyle = (unit: HeroUnit, size: HeroSize, cervielSecondPhase: boolean): CSSProperties => {
  if (cervielSecondPhase) return { left: '19%', top: '0%', width: '62%', height: '100%' };
  const calibrated = unitHeightOf(unit.heroId);
  if (calibrated && heightInchesOf(calibrated.height) && bodyHeightShare(calibrated.art)) {
    const { crownY, canvasHeight } = calibrated.art;
    return { left: '8%', top: `${100 * crownY / canvasHeight}%`, width: '84%', height: `${100 * bodyHeightShare(calibrated.art)}%` };
  }
  if (unit.heroId === TYRELL_ID) {
    const scale = TYRELL_LEGACY_DISPLAY_SCALE;
    const top = 100 * (1 + (TYRELL_IDLE_HEAD_Y - 1) * scale);
    const foot = 100 * (1 + (TYRELL_IDLE_SOLE_Y - 1) * scale);
    return { left: '8%', width: '84%', top: `calc(${top}% - 8px)`, height: `calc(${foot - top}% + 8px)` };
  }
  const box = FIGURE_BOUNDS[heroVisualTemplateOf(unit.heroId)];
  if (!box) {
    const top = headTopShare(size) * 100;
    return { left: '8%', top: `${top}%`, width: '84%', height: `${96 - top}%` };
  }
  // The Assassin's training box was measured in the large frame. In the
  // narrower combat frame, the bottom-aligned SVG is width-limited.
  const artWidthAtFullHeight = BODY_HEIGHT * ASSASSIN_ART.width / ASSASSIN_ART.height;
  const scale = heroVisualTemplateOf(unit.heroId) === 'angelAssassin'
    ? Math.min(1, BODY_WIDTH[size] / artWidthAtFullHeight) / Math.min(1, BODY_WIDTH[box.size] / artWidthAtFullHeight)
    : unit.heroId === 'ivoryWerewolf' ? 2 : 1;
  const width = BODY_WIDTH[heroVisualTemplateOf(unit.heroId) === 'angelAssassin' ? size : box.size];
  const left = 50 + (box.x - BODY_WIDTH[box.size] / 2) / width * 100 * scale;
  const top = 100 + (box.y / BODY_HEIGHT * 100 - 100) * scale;
  return {
    left: `${left}%`, top: `${top}%`,
    width: `${box.width / width * 100 * scale}%`,
    height: `${box.height / BODY_HEIGHT * 100 * scale}%`,
  };
};

/**
 * One hero's sway timing and strength, fixed by its uid. A negative
 * delay starts it mid-cycle, so heroes that appear together still drift
 * apart at once. PERFORMANCE: the keyframes animate transform only, on
 * this hero's own layer (no inherited properties, no restyle).
 */
const swayStyle = (unit: HeroUnit, size: HeroSize): CSSProperties => {
  const roll = (salt: number) => seeded(unit.uid, salt);
  const period = SWAY_PERIOD_MIN_MS + roll(1) * SWAY_PERIOD_SPREAD_MS;
  const { min, spread } = SWAY_PX[unit.row];
  const px = (min + roll(2) * spread) * idleSwayScaleOf(size, FIGURE_BOUNDS[heroVisualTemplateOf(unit.heroId)]);
  const tilt = px * (SWAY_TILT_PER_PX.min + roll(4) * SWAY_TILT_PER_PX.spread);
  const bob = px * (SWAY_BOB_PER_PX.min + roll(5) * SWAY_BOB_PER_PX.spread);
  const startsRight = roll(6) < 0.5;
  const delay = -Math.round(roll(3) * period);
  // Two animations (index.css): the sway, then the bob. The bob runs a
  // quarter sway each way ('alternate'), on the same delay, so it is low
  // at each side of the sway and peaks as the weight crosses centre.
  return {
    animationDuration: `${Math.round(period)}ms, ${Math.round(period / 4)}ms`,
    animationDelay: `${delay}ms, ${delay}ms`,
    animationDirection: `${startsRight ? 'reverse' : 'normal'}, alternate`,
    ['--sway-px' as string]: px.toFixed(2),
    ['--sway-tilt' as string]: tilt.toFixed(2),
    ['--sway-bob' as string]: bob.toFixed(2),
  };
};

// --- SUBCOMPONENTS ---
/** Dust puffs a landing boss kicks up: [left %, drift as % of the box]. */
const BOSS_DUST: readonly (readonly [number, string])[] = [
  [30, '-40cqw'],
  [40, '-22cqw'],
  [48, '-8cqw'],
  [52, '8cqw'],
  [60, '22cqw'],
  [70, '40cqw'],
];

/**
 * A boss's landing, played once as its entrance ends (index.css, BOSS
 * ENTRANCE): its halo flares around it and dust kicks up at its feet.
 */
const BossLanding = ({ effect }: { effect: ReturnType<typeof bossIntroOf>['effect'] }) => (
  <>
    {(effect === 'sky' || effect === 'magic') && <span className="boss-flare pointer-events-none absolute left-1/2 top-1/2 aspect-square w-[95%] rounded-full bg-[radial-gradient(circle,var(--color-accent-hover)_0%,transparent_62%)] mix-blend-screen" />}
    {effect !== 'magic' && (effect === 'footstep' ? BOSS_DUST.slice(1, 3) : BOSS_DUST).map(([left, dx]) => (
      <span
        key={left}
        className="boss-dust pointer-events-none absolute bottom-0 aspect-[2/1] w-[22%] rounded-full bg-[radial-gradient(ellipse,rgb(214_200_176/0.7)_0%,transparent_70%)]"
        style={{ left: `${left}%`, ['--dx' as string]: dx }}
      />
    ))}
  </>
);

/** Embers that rise off a falling hero: [left %, delay ms, drift px]. */
const EMBERS: readonly (readonly [number, number, number])[] = [
  [30, 0, -10],
  [45, 60, 6],
  [55, 20, -4],
  [65, 90, 12],
  [38, 120, 8],
  [60, 150, -12],
];

/**
 * A fallen hero's death, in its last spot: a white hit flash, a stagger,
 * then it slumps and burns away while embers rise. No uid, so nothing
 * can target or tap it.
 */
type DeathProps = { compactBurn: boolean; unit: HeroUnit; field: readonly HeroUnit[]; burnHitId: number | null; reactionFrames?: readonly string[] | undefined };

const HeroAfflictions = ({ unit, size, secondPhase = false, burnHitId, dying = false, compactBurn = false }: {
  unit: HeroUnit; size: HeroSize; secondPhase?: boolean; burnHitId: number | null; dying?: boolean; compactBurn?: boolean;
}) => {
  const responsive = unit.heroId === 'archangelMikhael' && unit.phase !== 2;
  const box = visualBoxStyle(unit, size, secondPhase);
  return <div className={`pointer-events-none absolute inset-0 ${responsive ? 'mikhael-sword-responsive' : ''}`}
    style={responsive ? { transformOrigin: '50% 98%' } : undefined} aria-hidden="true">
    <div {...{ [HERO_AFFLICTION_BOX_ATTR]: unit.uid }} className="absolute"
      style={{ ...box, left: '50%', translate: '-50% 0' }}>
      <UnitBurn stacks={unit.statuses.burn} hitId={burnHitId} dying={dying} compact={compactBurn} surround />
      {!dying && unit.statuses.shock > 0 && <ShockAura stacks={unit.statuses.shock} />}
      {!dying && ((unit.disruptCasts ?? 0) > 0 || (unit.disruptedOutput ?? 0) > 0) &&
        <DisruptCircle active={(unit.disruptedOutput ?? 0) > 0} compact={size > 1 || isBoss(unit)} />}
    </div>
  </div>;
};
const DyingHero = ({ unit, field, burnHitId, compactBurn, reactionFrames }: DeathProps) => {
  const size = drawSizeOf(unit);
  const tyrell = unit.heroId === TYRELL_ID;
  return (
    <div
      className="pointer-events-none absolute"
      style={boxStyle(unit, field)}
      aria-hidden="true"
    >
      <div className="relative h-full w-full [container-type:size]">
        <div
          className={'absolute bottom-0 left-1/2 -translate-x-1/2 origin-bottom' + (tyrell || reactionFrames ? '' : ' animate-hero-death')}
          style={bodyStyleOf(unit, size)}
        >
          <SpriteBurn stacks={unit.statuses.burn} hitId={burnHitId} compact={compactBurn}>
            {tyrell ? <TyrellDefeat scale={unitHeightOf(TYRELL_ID) ? 1 : TYRELL_LEGACY_DISPLAY_SCALE} />
              : reactionFrames ? <UnitReactionDeath frames={reactionFrames} /> : 'artusPriest' in unit && unit.artusPriest === true ? <HighPriestLeoFigure />
                : <HeroFigure heroId={unit.heroId} size={size} mood="wince" />}
          </SpriteBurn>
          <HeroAfflictions unit={unit} size={size} burnHitId={burnHitId} compactBurn={compactBurn} dying />
        </div>
        <div className="defeated-health-shield"><EnemyHealthShield hp={0} maxHp={unit.maxHp} /></div>
        {EMBERS.map(([left, delay, drift]) => (
          <span
            key={`${left}-${delay}`}
            className="absolute bottom-[35%] size-1.5 rounded-full bg-wrath shadow-[0_0_6px_var(--color-wrath)] animate-ember"
            style={{
              left: `${left}%`,
              animationDelay: `${delay}ms`,
              ['--drift' as string]: `${drift}px`,
            }}
          />
        ))}
      </div>
    </div>
  );
};

/**
 * A hero summoned or revived mid-fight arrives in a shaft of holy
 * light: it plays once, when the hero first appears.
 */
const ArrivalLight = () => (
  <span
    aria-hidden="true"
    className="pointer-events-none absolute inset-x-[15%] -top-[40%] bottom-0 origin-bottom rounded-t-full bg-gradient-to-t from-[#fff4c8] via-[#fff4c8]/60 to-transparent opacity-0 animate-holy-arrival"
  />
);

/**
 * Motes of holy light a fallen boss dissolves into:
 * [left %, bottom %, delay ms, drift px].
 */
const BOSS_MOTES: readonly (readonly [number, number, number, number])[] = [
  [32, 30, 520, -14],
  [40, 52, 600, 8],
  [47, 38, 560, -6],
  [52, 60, 680, 12],
  [58, 34, 620, 16],
  [64, 50, 740, -10],
  [36, 44, 800, 10],
  [44, 24, 860, -12],
  [55, 46, 900, 6],
  [61, 26, 960, -8],
  [49, 66, 1000, 14],
  [42, 58, 1060, -16],
];

/**
 * A boss's death, in its last spot: it staggers and roars, its halo
 * cracks and shatters, light bursts out of it, its wings crumple, and
 * it dissolves into rising motes of holy light. The drawing's own parts
 * play their share through [data-dying] (index.css, "BOSS DEATH"); the
 * field flashes and shakes too (BattlefieldView).
 */
const ReturningSin = ({ unit, field }: Pick<DeathProps, 'unit' | 'field'>) => {
  const size = drawSizeOf(unit);
  return <div className="pointer-events-none absolute" style={boxStyle(unit, field)} aria-hidden="true">
    <div className="relative h-full w-full [container-type:size]">
      <span className="secret-retreat-gate" />
      <div className="secret-retreat-body absolute bottom-0 left-1/2 -translate-x-1/2 origin-bottom"
        style={bodyStyleOf(unit, size)}>
        <HeroFigure heroId={unit.heroId} size={size} mood="fierce" />
      </div>
    </div>
  </div>;
};

const BossDeath = ({ unit, field, burnHitId, compactBurn, reactionFrames }: DeathProps) => {
  const size = drawSizeOf(unit);
  return (
    <div
      className="pointer-events-none absolute"
      style={boxStyle(unit, field)}
      aria-hidden="true"
      data-dying=""
    >
      <div className="relative h-full w-full [container-type:size]">
        <div
          className={'absolute bottom-0 left-1/2 -translate-x-1/2 origin-bottom' + (reactionFrames ? '' : ' animate-boss-death')}
          style={bodyStyleOf(unit, size)}
        >
          <SpriteBurn stacks={unit.statuses.burn} hitId={burnHitId} compact={compactBurn}>
            {reactionFrames ? <UnitReactionDeath frames={reactionFrames} boss /> : <HeroFigure heroId={unit.heroId} size={size} mood="fierce" />}
          </SpriteBurn>
          <HeroAfflictions unit={unit} size={size} burnHitId={burnHitId} compactBurn={compactBurn}
            secondPhase={unit.phase === 2 && getHero(unit.heroId).secondPhase?.visual === 'cervielBladeVolley'} dying />
        </div>
        <div className="defeated-health-shield"><EnemyHealthShield hp={0} maxHp={unit.maxHp} /></div>
        {BOSS_MOTES.map(([left, bottom, delay, drift]) => (
          <span
            key={`${left}-${delay}`}
            className="absolute size-1.5 rounded-full bg-[#fff4c8] opacity-0 shadow-[0_0_8px_#ffe58a] animate-holy-mote"
            style={{
              left: `${left}%`,
              bottom: `${bottom}%`,
              animationDelay: `${delay}ms`,
              ['--drift' as string]: `${drift}px`,
            }}
          />
        ))}
      </div>
    </div>
  );
};

// --- RUINS ---
/** The ruin a broken Wall or Gate leaves where it stood until the villain Charges past it. */
export function RuinOnField({ ruin, field }: { ruin: ObstacleRuin; field: readonly HeroUnit[] }) {
  // A stand-in of the broken obstacle, only used to place the ruin in its old spot.
  const spot: HeroUnit = { ...createHeroUnit(ruin.heroId, -1, 1), row: ruin.row, col: ruin.col };
  return (
    <div className="pointer-events-none absolute" style={boxStyle(spot, field)} aria-hidden="true" data-ruin={ruin.heroId}>
      <div className="relative h-full w-full [container-type:size]">
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2" style={bodyStyleOf(spot, 3)}>
          <RuinFigure of={ruin.heroId} />
        </div>
      </div>
    </div>
  );
}

/** Enlarge the foot-anchored figure within its lane, with extra legibility at distance. */

const bodyStyleOf = (unit: HeroUnit, size: HeroSize): CSSProperties => {
  const rowScale = { front: 1.28, back: 1.45, horizon: 1.65 }[unit.row];
  const calibrated = unitHeightOf(unit.heroId);
  if (calibrated && heightInchesOf(calibrated.height) && bodyHeightShare(calibrated.art)) {
    // Normalize the existing slot to the same untrimmed lane box, regardless of tier or footprint.
    const slotRatio = .58 / laneHeightAtFeetOf(unit);
    const frontCorrection = unit.row === 'front' ? FRONT_DRAW_TRIM_PX * (slotRatio - 1) : 0;
    const ratio = unitHeightScaleOf(unit.heroId);
    const reference = `min(max(1px, calc(${100 * slotRatio * rowScale}cqh + (${frontCorrection * rowScale}px))), ${28 * rowDistanceScale(unit.row)}vw)`;
    const height = `calc(${reference} * ${ratio})`;
    return {
      height,
      aspectRatio: (calibrated.art.canvasWidth ?? calibrated.art.canvasHeight) / calibrated.art.canvasHeight,
      bottom: `calc(${height} * ${-artSoleOffsetShare(calibrated.art)})`,
    };
  }
  const scale = isDeep(unit)
    ? Math.min(rowScale, 1.2)
    : isBoss(unit)
      ? Math.min(rowScale, 1.3)
      : rowScale;
  // Raziel is tall and narrow. Grow the art toward the player rather
  // than pushing the nameplate out of the top of the battlefield.
  if (unit.heroId === 'grandangelRaziel') {
    const feet = rowPerspective(unit.row).feet;
    const laneHeight = isDeep(unit) ? 0.82 : 0.76;
    const fieldHeight = `${100 / (feet * laneHeight)}cqh`;
    const footPosition = `${100 / laneHeight}cqh`;
    const height = `min(256cqh, 100cqw, max(1px, calc((${fieldHeight} + 34px) / 1.21)))`;
    return {
      height,
      aspectRatio: figureAspect(size),
      bottom: `min(0px, calc(${footPosition} + 14px - ${height} * 1.185))`,
    };
  }
  const regionalAspect = regionalAspectOf(unit.heroId);
  if (regionalAspect) {
    // Size from the WebP rather than confining an upright character to a
    // wide boss box, or a mounted unit to a narrow humanoid box.
    const width = isBoss(unit) ? 145 : size > 1 ? 112 : 84;
    const tall = isBoss(unit) ? 1.11 : size > 1 ? 1.05 : 0.92;
    const mammoth = unit.heroId === 'mammothRider';
    // Scale the Halberdier's original poses from its feet without changing its footprint.
    const boost = mammoth ? 2 : unit.heroId === 'inquisitor' ? 1.7 : unit.heroId === 'gildedHalberdier' ? 1.35 : 1;
    // A visual-only boost. The narrow viewport cap keeps the tusks in frame.
    const mobileCap = mammoth ? `, ${30 / regionalAspect}vw` : '';
    return {
      height: `min(${100 * scale * tall * boost}cqh, ${width * boost / regionalAspect}cqw${mobileCap})`,
      aspectRatio: regionalAspect,
    };
  }
  const stage = isBoss(unit) ? bossStageOf(unit) : undefined;
  if (stage) return stagedBodyStyle(stage, scale, size);
  const widthLimit =
    ((isBoss(unit) ? BOSS_OVERSPILL : 1) * 100) / figureAspect(size);
  return {
    height: unit.heroId === 'fulgurDragonknight'
      ? 'min(149cqh, 61cqw)'
      : heroVisualTemplateOf(unit.heroId) === 'apollyonSeraph'
      ? 'min(145cqh, 57cqw)'
      : `min(${100 * scale}cqh, ${widthLimit * scale}cqw)`,
    aspectRatio: figureAspect(size),
  };
};

/**
 * A staged boss (heroLooks, bossStageOf): it grows from its usual height
 * (`scale`) up to its reach, as far as the field's width allows, and
 * sinks by its `forward` share of whatever it grew, so it comes toward
 * the player instead of climbing under its name plate.
 */
const stagedBodyStyle = (
  stage: BossStage,
  scale: number,
  size: HeroSize
): CSSProperties => {
  const widthLimit = ((stage.span ?? STAGED_BOSS_SPAN) * 100) / figureAspect(size);
  const height = `min(${100 * stage.reach}cqh, ${widthLimit}cqw)`;
  const growth = `max(0px, ${height} - ${100 * scale}cqh)`;
  return {
    height,
    aspectRatio: figureAspect(size),
    bottom: `calc(${growth} * ${-stage.forward})`,
  };
};

// --- COMPONENT ---
/**
 * Renders the hero with its health plate sitting on its head.
 * LAYOUT: the box is a size container; the drawing is fitted inside it
 * (height = min(box height, box width / aspect)) and pinned to the
 * bottom, and the plate is pinned to the drawing's top edge. So the
 * plate always rests just above the head, whatever the box shape.
 */
const rioStormCryAction: HeroAction = {
  style: 'support', swing: 'slash', isSignature: false, isTwoHanded: false,
  moveName: RIO_PROUD_CRY, playbackBeat: -1,
};

export const HeroOnField = memo(function HeroOnField({
  unit,
  player,
  isFocused,
  showName,
  aim,
  aimOf,
  pickMarker,
  action,
  entering = false,
  formationDelay,
  formationPending,
  isArriving = false,
  entranceAction = null,
  lastHitId,
  burnHitId,
  hexHitId = null,
  isDying = false,
  beforeDeath = false,
  compactBurn,
  field,
  formation,
  combatTurn,
  travelRows,
  fieldObjects,
  seeThrough = false,
  onTap,
  onHover,
}: HeroOnFieldProps) {
  useEffect(() => {
    if (unit.heroId === 'grandGriffon') void preloadRioDefeat();
    if (unit.heroId === TYRELL_ID) preloadTyrellDefeat();
  }, [unit.heroId]);
  const [arrivalDelay] = useState(() => marchDelayMs(unit));
  const [rioStormCry, setRioStormCry] = useState<'ready' | 'playing' | 'spent'>('ready');
  const startsRioStorm = unit.heroId === 'grandGriffon' && !entering && !entranceAction &&
    !isDying && !beforeDeath && rioStormActive(false, unit.hp, unit.maxHp);
  useEffect(() => {
    if (startsRioStorm && !action && rioStormCry === 'ready') setRioStormCry('playing');
  }, [startsRioStorm, action, rioStormCry]);
  useEffect(() => {
    if (rioStormCry !== 'playing') return;
    const duration = Math.max(RIO_INTRO_SCREECH_DURATION_MS, RIO_THUNDERCRY_DURATION_MS);
    const timer = window.setTimeout(() => setRioStormCry('spent'), duration);
    return () => window.clearTimeout(timer);
  }, [rioStormCry]);
  const reactionId = 'artusPriest' in unit && unit.artusPriest === true ? 'highPriestLeo' : unit.heroId;
  const readyForAuthoredHit = unit.heroId !== 'kemor' && (unit.heroId !== 'grandGriffon' || (!isAloft(unit) && !rioShouldHover(unit) && !action && !entranceAction && !entering));
  const { hitFrame, hasHit, deathFrames } = useUnitReactions(reactionId, readyForAuthoredHit ? lastHitId : null);
  const flinchRef = useReplayOnHit<HTMLDivElement>(lastHitId);
  useLayoutEffect(() => {
    const art = flinchRef.current;
    if (lastHitId === null || !art) return;
    art.dataset.enemyFaceWince = '';
    const clearWince = () => { delete art.dataset.enemyFaceWince; };
    const timer = window.setTimeout(clearWince, 180);
    return () => { window.clearTimeout(timer); clearWince(); };
  }, [flinchRef, lastHitId]);
  // Keep the hook order stable when the same actor switches to a death or star render.
  const showFootwork = !unit.taxiarchStar && !isDying && (unit.hp > 0 || beforeDeath);
  const footworkSlot = useRef<HTMLButtonElement>(null);
  const footworkClip = unit.heroId === TYRELL_ID ? tyrellClipOf(action?.moveName) : undefined;
  const footworkSide = action?.tyrellFootworkSide;
  const footworkPlayback = action?.tyrellPlayback;
  const footworkCells = sizeOf(unit);
  useLayoutEffect(() => {
    const element = footworkSlot.current;
    if (!showFootwork || !element?.animate || !footworkClip || footworkSide === undefined || prefersReducedMotion()) return;
    // A column's projected pitch relative to the actor's slot width. Keep the lateral motion
    // separate from the charge's normal depth transition.
    const duration = tyrellClipMs(footworkClip);
    const row = element.getAttribute('data-tyrell-footwork-row') as HeroUnit['row'];
    const pitch = 100 * rowFormationSpan(row) / (footworkCells * rowDistanceScale(row));
    const travel = element.animate(tyrellFootworkKeyframes(footworkClip, footworkSide, pitch), { duration, fill: 'both' });
    return () => travel.cancel();
  }, [footworkClip, footworkSide, footworkPlayback, footworkCells, showFootwork]);
  if (unit.taxiarchStar && !isDying) return (
    <button type="button" aria-label="Sealed star. Hit it with a Range card to deflect it."
      onClick={() => onTap(unit.uid)} onPointerEnter={event => { if (event.pointerType === 'mouse') onHover(unit.uid); }}
      onPointerLeave={event => { if (event.pointerType === 'mouse') onHover(null); }}
      {...{ [HERO_UID_ATTR]: unit.uid, [HERO_ROW_ATTR]: unit.row }}
      className={`taxiarch-star pointer-events-auto absolute grid place-items-center ${AIM_CLASS[aim]}`} style={boxStyle(unit, formation)}>
      <span aria-hidden="true" className="taxiarch-star-orb" />
    </button>
  );
  if (isDying || (unit.hp <= 0 && !beforeDeath)) {
    if (unit.heroId === 'grandGriffon') {
      const grounded = { ...unit, statuses: { ...unit.statuses, aloft: 0 } };
      const body = bodyStyleOf(grounded, drawSizeOf(grounded));
      return <RioDefeat floor={boxStyle(grounded, formation)} body={body}
        {...(isAloft(unit) && { air: boxStyle(unit, formation), aloft: unit.statuses.aloft })}
        hover={rioShouldHover(grounded) && !isAloft(unit)} />;
    }
    if (unit.heroId === "kemor") {
      const height = isKemorHovering(unit) ? "hover" : isAloft(unit) || unit.row !== "front" ? "air" : "ground";
      const floor = boxStyle({ ...unit, row: "front" }, formation, height === "hover" ? rowDepth(unit.row) : undefined);
      return <div className="pointer-events-none absolute" style={floor} aria-hidden="true">
        <div className="relative h-full w-full [container-type:size]">
          <div className="absolute bottom-0 left-1/2 -translate-x-1/2 origin-bottom" style={bodyStyleOf(unit, drawSizeOf(unit))}>
            <KemorDefeat height={height} />
          </div>
        </div>
      </div>;
    }
    if (unit.secretRetreat && 'artusPriest' in unit && unit.artusPriest === true)
      return <div className="pointer-events-none absolute" style={boxStyle(unit, formation)} data-leo-retreat="" aria-hidden="true">
        <div className="relative h-full w-full [container-type:size]">
          <div className="absolute bottom-0 left-1/2 -translate-x-1/2 origin-bottom" style={bodyStyleOf(unit, drawSizeOf(unit))}>
            <div className="leo-retreat size-full"><HighPriestLeoFigure /></div>
          </div>
        </div>
      </div>;
    if (unit.secretRetreat) return <ReturningSin unit={unit} field={formation} />;
    return isBoss(unit) ? <BossDeath unit={unit} field={formation} burnHitId={burnHitId} compactBurn={compactBurn} reactionFrames={deathFrames} /> : <DyingHero unit={unit} field={formation} burnHitId={burnHitId} compactBurn={compactBurn} reactionFrames={deathFrames} />;
  }
  const hero = getHero(unit.heroId);
  const entrance = entering ? bossIntroOf(unit.heroId) : null;
  const size = drawSizeOf(unit);
  // The glow only marks a choice: with one hero left there is nothing to pick between.
  const isOutlined = isFocused && field.length > 1;
  // While a held card can pick this hero, its plate is a second way to tap it.
  const targetable = !beforeDeath && (aim === 'legal' || aim === 'locked');
  const slothShatterWindup = unit.heroId === 'sloth' && action?.moveName === 'Adamantium Inertia: Shatter' && action.isCharging;
  const slothInertiaCharging = unit.heroId === 'sloth' && !unit.stunTurns &&
    (action?.moveName !== 'Adamantium Inertia: Shatter' || slothShatterWindup) &&
    (unit.inertiaReady || action?.moveName === 'Adamantium Inertia');
  const bowlingRoll = unit.heroId === 'sloth' ? action?.bowlingRollBeat : undefined;
  const bodyStyle = bodyStyleOf(unit, size);
  // STANDING STILL: Walls, Gates and Blockages are built where they stand. No march in, no gait, no sway.
  const isStill = isObstacle(unit);
  const arrivesStill = isBoss(unit) || isStill;
  const isMikhael = unit.heroId === 'archangelMikhael';
  const isKemor = unit.heroId === 'kemor';
  const isRio = unit.heroId === 'grandGriffon';
  // The attack beat is still logically Aloft until its follow-up resolves.
  // Use the landing plane for the clip and let the authored animation handle descent.
  const rioDiving = isRio && rioPoseOf(action) === 'charge';
  const visualUnit = rioDiving ? { ...unit, statuses: { ...unit.statuses, aloft: 0 } } : unit;
  const rioThundercry = isRio && !!action?.rioThundercry;
  const rioHovering = rioShouldHover(unit, !!(entrance || entranceAction || isArriving || beforeDeath || rioPoseOf(action) === 'charge'));
  const rioSkyCharge = isRio && action?.moveName === RIO_TWIN_SKIES;
  const rioTwinMagic = rioSkyCharge || (isRio && action?.moveName === RIO_TWIN_LIGHTNING);
  const authoredAttack = rioThundercry || rioTwinMagic || (isRio && action?.moveName === RIO_PROUD_CRY) || (isRio && !!rioPoseOf(action)) || (unit.heroId === TYRELL_ID && !!tyrellClipOf(action?.moveName));
  // Eclipse Basin's rear lanes project into the sky. This is visual only:
  // moving there does not grant the combat effects of Aloft.
  const kemorHover = isKemorHovering(unit) || (action?.moveName === RUTHLESS_SUN && unit.ruthlessSun === 3);
  const kemorAirLane = unit.heroId === 'kemor' && unit.row !== 'front' && !kemorHover;
  const slot = boxStyle(kemorHover ? { ...unit, row: 'front' } : visualUnit, formation, kemorHover ? rowDepth(unit.row) : undefined);
  const { feet } = rowPerspective(unit.row);
  const secondPhase = unit.phase === 2 && hero.secondPhase?.visual === 'cervielBladeVolley';
  const mood = moodOf({
    isHurt: lastHitId !== null,
    isActing: action !== null || entranceAction !== null,
    hp: unit.hp,
    maxHp: unit.maxHp,
  });
  const reactionFrame = !isStill && !entering ? hitFrame : undefined;
  const figure = (
  <SpriteBurn stacks={unit.statuses.burn} hitId={burnHitId} compact={compactBurn}>
  <div className={'size-full' + (reactionFrame ? ' invisible' : '')}>{'artusPriest' in unit && unit.artusPriest === true ? <HighPriestLeoFigure move={action?.moveName} /> : secondPhase ? <CervielSecondPhase action={action} uid={unit.uid} /> : <HeroFigure
    heroId={unit.heroId}
    size={size}
    phase={unit.phase}
    aloft={isAloft(unit)}
    rioHovering={rioHovering}
    rioIntroducing={isRio && !!entrance}
    artusExecutionReady={'artusExecutionReady' in unit && unit.artusExecutionReady === true}
    yulaelAwakened={!!unit.yulaelAwakened}
    angelParryActive={(unit.yulaelParryTurns ?? 0) > 0 || !!(unit.yulaelConcentrateKit && unit.statuses.parry)}
    tyrellParryBlocks={unit.heroId === TYRELL_ID ? unit.parryBlocks : undefined}
    action={rioStormCry === 'playing' && startsRioStorm ? rioStormCryAction : action ?? entranceAction}
    directHitId={lastHitId}
    mood={mood}
    kemorSun={unit.heroId === 'kemor' && unit.ruthlessSun !== undefined ? { phase: unit.ruthlessSun, ward: unit.statuses.invincible, power: unit.ruthlessSunPower } : undefined}
    kemorStance={unit.heroId === 'kemor' && !unit.stunTurns ? kemorIdleStance(unit.moveIndex) : undefined}
  />}</div>
  {reactionFrame && <UnitReactionImage src={reactionFrame} />}
  </SpriteBurn>
  );
  return (
    <>
    {isMikhael && (
      <MikhaelFloorShadow unit={unit} slot={slot}
        top={100 * (CITADEL_FLOOR_START + (1 - CITADEL_FLOOR_START) * feet) +
          (unit.row === 'horizon' ? 9 : unit.row === 'back' ? 3 : 0)} />
    )}
    {kemorAirLane && <MikhaelFloorShadow unit={unit} slot={slot} top={unit.row === 'horizon' ? 59 : 66} />}
    {isRio && <RioFloorShadow unit={unit} slot={slot} restStyle={bodyStyle} />}
    <button
      ref={unit.heroId === TYRELL_ID ? footworkSlot : undefined}
      data-tyrell-footwork-row={unit.heroId === TYRELL_ID ? unit.row : undefined}
      type="button"
      onClick={() => onTap(unit.uid)}
      disabled={beforeDeath || (formationPending && formationDelay !== undefined)}
      data-barrel-hit-pause={beforeDeath ? '' : undefined}
      onPointerEnter={event => { if (event.pointerType === 'mouse') onHover(unit.uid); }}
      onPointerLeave={event => { if (event.pointerType === 'mouse') onHover(null); }}
      {...{ [HERO_UID_ATTR]: unit.uid, [HERO_ROW_ATTR]: unit.row }}
      data-row-label={rowLabel(combatRowOf(unit))}
      data-ground-plane-actor={usesAirRows(visualUnit) ? undefined : true}
      data-kemor-air-lane={kemorAirLane ? '' : undefined}
      data-kemor-hover={kemorHover ? '' : undefined}
      aria-label={`${unit.nickname ? unit.nickname + ' (' + hero.name + ')' : hero.name}, ${unit.hp} of ${unit.maxHp} HP, ${rowLabel(combatRowOf(unit))}`}
      className={`${beforeDeath || seeThrough ? 'pointer-events-none' : 'pointer-events-auto'} field-hero-slot absolute ${AIM_CLASS[aim]} ${seeThrough ? 'opacity-30' : ''} ${action && !authoredAttack && unit.heroId !== 'kemor' && unit.heroId !== 'mammothRider' && unit.heroId !== 'bard' && unit.heroId !== 'holyKing' && !hasGlacierClip(unit.heroId, action.style) && !hasPaintedRegionalPose(unit.heroId, action) ? (LIFT_ACTION_CLASS[action.style] ?? '') : ''}`}
      style={slot}
      data-aloft={isAloft(visualUnit) ? visualUnit.statuses.aloft : undefined}
      data-mikhael-horizon={isMikhael && isAloft(unit) ? aloftDistance(unit.statuses.aloft, aloftApproachOf(unit)) : undefined}
      data-aloft-approached={isAloft(visualUnit) ? aloftApproachOf(visualUnit) || undefined : undefined}
      data-cloaked={unit.statuses.cloak > 0 ? '' : undefined}
      data-acting={action ? '' : undefined}
      data-entrance-move={entranceAction?.moveName}
      data-boss-phase={secondPhase ? '2' : undefined}
      data-mikhael-phase={unit.heroId === 'archangelMikhael' ? unit.phase ?? 1 : undefined}
    >
      {/* STAGE: holds the unit's lift (index.css, UNIT LIFT), which every
          reason to leave the ground feeds (Aloft, a boss's entrance, a
          spell's rise). The shadow and the body both read it: the body
          climbs, the shadow stays on its spot and shrinks. */}
      <div
        className="unit-stage relative h-full w-full [container-type:size]"
          data-rio-diving={rioDiving || undefined}
        data-boss-intro={entrance ? bossIntroIdOf(unit.heroId) : undefined}
      >
        {!isMikhael && !kemorAirLane && !isRio && (
          <GroundShadow unit={unit} restStyle={bodyStyle} marchDelayMs={formationDelay ?? arrivalDelay} timedMarch={formationDelay !== undefined} />
        )}
        {/* ENTERS ONCE, WHEN THE HERO FIRST APPEARS: A WAVE MARCHES IN, A
            BOSS DESCENDS OR RISES (its entrance, see BossEntrance) */}
        <div
          className={`absolute inset-0 origin-bottom ${entrance ? 'boss-arrive' : arrivesStill ? '' : formationDelay === undefined ? 'animate-hero-march' : 'formation-unit-arrival'}`}
          style={
            arrivesStill ? undefined : { animationDelay: `${formationDelay ?? arrivalDelay}ms` }
          }
        >
          {entrance && !isRio && <BossLanding effect={entrance.effect} />}
          <div
            className={`absolute bottom-0 left-1/2 -translate-x-1/2 ${action && !authoredAttack && unit.heroId !== 'kemor' && unit.heroId !== 'mammothRider' && unit.heroId !== 'bard' && unit.heroId !== 'holyKing' && !hasGlacierClip(unit.heroId, action.style) && !hasPaintedRegionalPose(unit.heroId, action) && action.skyChargeBeat === undefined && !bowlingRoll && !(unit.heroId === 'shieldmaiden' && action.style === 'melee') && !(unit.heroId === 'archangelMikhael' && unit.phase !== 2) ? bodyActionClass(action) : ''}`}
            style={bodyStyle}
          >
            <div
              className="hero-flight relative h-full w-full"
              {...{ [HERO_ANCHOR_ATTR]: true }}
            >
              {isRio && <RioSkySeals skies={rioSkyCharge && isAloft(unit)} aloft={isAloft(unit)}
                summoning={isAloft(unit) && action?.moveName === RIO_TWIN_LIGHTNING}
                lightningCastTurn={rioLightningIsActive(unit) ? unit.rioTwinLightning?.castTurn : undefined}
                lightningTargets={unit.rioWatchtowerKit ? { ownerUid: unit.uid, broken: unit.rioTwinLightning?.broken, onTap, aimOf } : undefined}
                skiesCastTurn={unit.rioSkiesCast?.castTurn}
                skiesTargets={unit.rioWatchtowerKit ? { ownerUid: unit.uid, broken: unit.rioSkiesCast?.broken, onTap, aimOf } : undefined}
                strike={action?.rioCharge?.side} />}
              {slothInertiaCharging && (
                <div className="sloth-inertia-backdrop" aria-hidden="true">
                  <div className="sloth-inertia-ground" data-sloth-inertia-circle="">
                    <MagicCircle complexity="large" seed={307} color="#ff382f" placement="ground" spinSpeed={0.7} />
                  </div>
                </div>
              )}
              <div className={`${isStill ? '' : 'hero-step-gait '}relative h-full w-full`}>
                {/* IDLE SWAY: figure and pick mark rock together */}
                <div
                  className={`relative h-full w-full origin-bottom ${isStill || authoredAttack || unit.heroId === 'kemor' || (unit.heroId === 'archangelMikhael' && unit.phase !== 2) ? '' : 'animate-hero-sway'}`}
                  style={swayStyle(unit, size)}
                >
                  <div
                    data-mikhael-gold={isMikhael ? unit.statuses.protection >= TIERED_MAX_TIER : undefined}
                    className={`h-full w-full ${isDeep(unit) || heroVisualTemplateOf(unit.heroId) === 'apollyonSeraph' || unit.heroId === 'lightLordMori' || unit.heroId === 'mageBorneAzula' || unit.heroId === 'grandangelCherubiel' || unit.heroId === 'zadkielOfDominations' || unit.heroId === 'mageBorneAstra' || unit.heroId === 'grandangelGeonosis' || unit.heroId === 'grandangelRaziel' || unit.heroId === 'grandangelCerviel' || unit.heroId === 'cervielBow' || unit.heroId === 'archangelMikhael' || (unit.heroId === 'angelArcher' && unit.row === 'back') ? '' : ROW_TINT_CLASS[unit.row]} ${aim === 'legal' ? 'animate-pulse' : ''}`}
                  >
                    {/* SELECTED: a soft gold glow (dueling-table.css) on its own
                      layer, so its filter never fights the row tint's.
                      Shown only while there is more than one hero. */}
                    <div className={`h-full w-full origin-bottom ${!isStill && (aim === 'locked' || aim === 'struck') ? 'scale-105' : ''} ${isOutlined ? 'hero-selected' : ''}`}>
                    {/* FLINCH: rewound by each new hit (useReplayOnHit), so it
                      plays once per hit without rebuilding the figure */}
                    <div
                      ref={isKemor ? undefined : flinchRef}
                      key={secondPhase ? 'cerviel-phase-two' : 'body'}
                      // Obstacles take hits without a recoil: stone and timber stand still.
                      data-enemy-flinch={isKemor || isStill || (hasHit && readyForAuthoredHit && !entering) ? undefined : lastHitId ?? undefined}
                      className={`h-full w-full ${unit.statuses.cloak > 0 ? 'opacity-45' : ''}`}
                    >
                      {/* FROST: the sprite turns bluer per stack (FrostTintFilter) */}
                      <FrostTintFilter uid={unit.uid} stacks={unit.statuses.frost} />
                      {/* GODLY BLESSING: golden aura behind, gold tint and a bigger sprite */}
                      <GodlyBlessingBody tier={unit.godlyBlessing}>
                      <div
                        className={`h-full w-full origin-bottom ${unit.heroId === 'ivoryWerewolf' ? 'scale-200 pointer-events-none' : ''}`}
                        data-sloth-inertia-heat={slothInertiaCharging ? '' : undefined}
                        data-sloth-shatter-windup={slothShatterWindup ? '' : undefined}
                        style={frostTintStyleOf(unit.uid, unit.statuses.frost)}
                      >
                        {bowlingRoll && <SlothBowlingRoll phase={bowlingRoll} />}
                        <div className="relative h-full w-full" data-sloth-roll-idle={bowlingRoll}>
                        {unit.heroId === "kemor" && <KemorFlightStreaks move={action?.moveName} />}
                        {isKemor
                          ? <div ref={flinchRef} className="relative h-full w-full" data-kemor-hit-recoil="" data-enemy-flinch={lastHitId ?? undefined}>{figure}</div>
                          : isRio ? <div className="rio-hover-body size-full" data-rio-hovering={rioHovering || undefined}>{figure}</div> : figure}
                        {/* All Invincible units use the same hex mesh; Kemor keeps his red variant. */}
                        <div className={isKemor ? 'kemor-sun-rig' : 'kemor-sun-rig battle-invincible-ward'}>
                          <KemorHexShield {...(!isKemor && { tone: 'blue' as const })} stacks={unit.statuses.invincible} blocks={unit.invincibleBlocks ?? 0} />
                        </div>
                        {unit.heroId === 'kemor' && unit.ruthlessSun !== undefined && <KemorSunEffect
                          phase={unit.ruthlessSun} releasePower={unit.ruthlessSunPower ?? (unit.ruthlessSun === 1 ? 1 : unit.ruthlessSun === 2 ? 2 : 3)}
                          move={action?.moveName} launching={action?.moveName === RUTHLESS_SUN && action.isCharging === true} />}
                        </div>
                      </div>
                      </GodlyBlessingBody>
                    </div>
                    </div>
                  </div>
                  <HeroAfflictions unit={unit} size={size} secondPhase={secondPhase} burnHitId={burnHitId} compactBurn={compactBurn} />
                  <HexAura hex={unit.statuses.hex} hitId={hexHitId} compact={size > 1 || isBoss(unit)} />
                  <FrostAura frost={unit.statuses.frost} />
                  {slothInertiaCharging && <ShockAura stacks={18} tone="red" />}
                  {unit.statuses.scramble > 0 && <ScrambleScribble />}
                  {pickMarker && <PickMark marker={pickMarker} />}
                  {unit.joinedMidFight && <ArrivalLight />}
                </div>
              </div>
              {/* PLATE: outside the sway, so its text never tilts (a tilted,
                scaled-down plate rasterizes blurry) and its chips hold
                still under the finger. */}
              <div className={`pointer-events-none absolute inset-0 ${isMikhael && unit.phase !== 2 ? 'mikhael-sword-responsive' : ''}`}
                style={isMikhael && unit.phase !== 2 ? { transformOrigin: '50% 98%' } : undefined}>
                <div data-hero-visual-box="" className="absolute" style={visualBoxStyle(unit, size, secondPhase)}>
                  {isMikhael && action?.isBuffing && !action.isCharging && (
                    <div key={action.moveName} className="mikhael-buff-circle" data-mikhael-buff-circle={action.moveName} aria-hidden="true">
                      <MagicCircle complexity="large" seed={327} color="#ffe4a0" />
                    </div>
                  )}
                  <HeroPlate unit={unit} field={field} fieldObjects={fieldObjects} player={player} combatTurn={combatTurn} travelRows={travelRows} showName={showName} formationDelay={formationDelay} isArriving={isArriving}
                    onTarget={targetable ? () => onTap(unit.uid) : undefined}
                    onHover={hovered => onHover(hovered ? unit.uid : null)} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </button>
    </>
  );
});
