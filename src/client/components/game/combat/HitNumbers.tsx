// ===================================================================
// HIT NUMBERS
// Damage labels hold at their individual impact points until they fade.
// ===================================================================

import { STATUS_IS_AFFLICTION } from '../../../../shared/game/rules';
import { tierNumeral } from '../../../../shared/game/describe';
import type { CSSProperties } from 'react';
import type { CardType, MagicElement, StatusId } from '../../../../shared/game/types';
import { KnockbackDebris } from './KnockbackDebris';
import { CARD_LOOK, ELEMENT_LOOK, POP_LOOK, STATUS_LOOK, toneVarOf } from '../../../content/visuals';
import { healthOutcomeOf, POP_LABEL_STEP_MS, POP_LABEL_MAX_DELAY_MS, type HitPop, type PlayerHitPop, type PopKind } from '../../../hooks/useHitPops';
import { afflictionDamageKind, specialToneOf, type AfflictionDamageKind } from '../../../lib/popTone';
import { ImpactOverlay } from './ImpactOverlay';
import { useRevealedPops } from '../../../hooks/useRevealedPops';
import { FireCrash, GroundFire } from './FireCrash';
import { FireImpact } from './FireImpact';
import { isBurnKill, METEOR_DAMAGE_REVEAL_MS } from '../../../lib/combatFx';
import { popFontPx } from '../../../lib/popSize';
import { driftOf } from '../../../lib/popDrift';
import { spread } from '../../../lib/seeded';
import { Glyph } from '../../ui/Glyph';

// --- TYPES ---
/** Where a pile sits on its anchor point. */
type PileAlign = 'center' | 'start';

// --- CONSTANTS ---
/**
 * The outlined look of the damage number. The outline and glow colour
 * comes from --pop-tone: the card type's colour (CARD_LOOK.glowVar, the
 * same colour the card itself glows), or blood red for untyped hits.
 */
const NUMBER_CLASS =
  'font-display font-black [paint-order:stroke_fill] [-webkit-text-stroke:5px_var(--pop-tone)] [text-shadow:0_0_12px_var(--pop-tone)]';
/** Hits with no card type (the heroes' attacks on you). */
const UNTYPED_TONE = 'var(--color-hp)';

/** The colour a hit is drawn in. */
const toneOf = (source?: CardType): string =>
  `color-mix(in oklab, ${source ? CARD_LOOK[source].glowVar : UNTYPED_TONE} ${TONE_STRENGTH}, white)`;
/**
 * How much of the type colour the outline keeps; the rest is white, so
 * numbers read a little brighter than the card glow they match.
 */
const TONE_STRENGTH = '78%';

/** How far (px) a piled number may land from its spot, each way. */
const PILE_JITTER_X_PX = 22;
const PILE_JITTER_Y_PX = 14;
/**
 * Each later hit in a burst steps this far (px) right and up from the
 * last, so a fast multi-hit cascades into a readable, overlapping run
 * instead of landing exactly on itself. The run restarts every
 * PILE_RUN hits so long bursts stay near the target.
 */
const PILE_STEP_X_PX = 13;
const PILE_STEP_Y_PX = 9;
const PILE_RUN = 4;
/** How far (deg) a piled number may tilt, each way. */
const PILE_TILT_DEG = 7;
/** Gains sit this far (px) above the hits so the two never collide. */
const GAIN_LIFT_PX = 34;
/** How much a number covered by newer ones dims. */
const BURIED_OPACITY = 0.55;

/** Blocked damage is drawn smaller than damage dealt. */
const BLOCKED_SCALE = 0.65;
const DAMAGE_NUMBER_SCALE = 1.5;
const CRITICAL_NUMBER_SCALE = 1.5;
/** Gains (heal, Guard, Wrath) are drawn a little smaller than hits. */
const GAIN_SCALE = 0.75;

// --- SUBCOMPONENTS ---
/** What soaked part of a hit: Guard (a shield) or Armor (a breastplate). */
type Soaker = 'guard' | 'armor';

/**
 * The part a Guard or Armor soaked up: its icon and number beside the
 * HP loss. `scale` sizes it (small next to an HP number, full size when
 * Guard took the whole hit).
 */
const BlockedPart = ({
  blocked,
  typical,
  scale,
  by = 'guard',
  isCritical = false,
}: {
  blocked: number;
  typical: number;
  scale: number;
  by?: Soaker;
  isCritical?: boolean;
}) => (
  <span className="flex items-center gap-0.5 opacity-85 drop-shadow-[0_0_2px_black]">
    <Glyph
      name={POP_LOOK[by].glyph}
      className={`size-[0.9em] ${POP_LOOK[by].toneClass}`}
    />
    <span
      className={`font-display font-black ${by === 'guard' ? POP_LOOK.guard.toneClass : 'text-ink'} [-webkit-text-stroke:1px_var(--color-surface-sunken)]`}
      style={{ fontSize: popFontPx(blocked, typical, scale) * (isCritical ? CRITICAL_NUMBER_SCALE : 1) }}
    >
      {blocked}{isCritical && '!'}
    </span>
  </span>
);

/**
 * One hit. The big number is the HP actually lost, after Guard, so it
 * always matches the health bar; the part a Guard soaked up sits beside
 * it as a grey shield number, and the part Armor soaked as a
 * breastplate number. A hit Guard took whole shows only the shield
 * number, since no HP was lost; a hit Armor took whole shows "0".
 */
export const HitLine = ({
  amount,
  blocked,
  typical,
  source,
  element,
  tone: toneOverride,
  armored = 0,
  isKill = false,
  affliction,
  isCritical = false,
  sizeBoost = 1,
}: {
  /** HP lost past Guard (overkill included, so it can exceed HP left). */
  amount: number;
  /** Damage the target's Guard absorbed. */
  blocked: number;
  /** The typical hit when this one landed; sizes it (see popSize). */
  typical: number;
  /** The card type that dealt it, which picks the colour. */
  source?: CardType | undefined;
  element?: MagicElement | undefined;
  /** A colour that wins over the type's (a Shock burst's yellow). */
  tone?: string | undefined;
  /** Damage the target's Armor soaked. */
  armored?: number | undefined;
  /** True when the hit felled its target: a black skull follows it. */
  isKill?: boolean | undefined;
  affliction?: AfflictionDamageKind | undefined;
  isCritical?: boolean | undefined;
  /** A signature attack can show its true damage at a larger scale. */
  sizeBoost?: number;
}) => {
  const isGuardedWhole = amount === 0 && blocked > 0;
  const damageIcon = affliction ?? (element === 'lightning' && amount > 0 ? 'shock' : undefined);
  const fontSize = popFontPx(amount, typical);
  const elementalTone = toneOverride ?? (element ? toneVarOf(ELEMENT_LOOK[element]) : undefined);
  const tone = elementalTone ?? toneOf(source);
  const armorPart = armored > 0 && (
    <BlockedPart
      blocked={armored}
      typical={typical}
      scale={BLOCKED_SCALE}
      by="armor"
    />
  );
  if (isGuardedWhole) {
    return (
      <div className="flex items-center gap-1 animate-damage-fade">
        <BlockedPart blocked={blocked} typical={typical} scale={sizeBoost} isCritical={isCritical} />
        {armorPart}
      </div>
    );
  }
  const magicCrit = isCritical && source === 'magic';
  const damageFontSize = fontSize * DAMAGE_NUMBER_SCALE * (isCritical ? CRITICAL_NUMBER_SCALE : 1) * sizeBoost;
  return (
    <div className="flex items-center gap-1 animate-hit-pop">
      {damageIcon && <span data-affliction-damage-icon={damageIcon} className={`${STATUS_LOOK[damageIcon].toneClass} shrink-0 drop-shadow-[0_1px_2px_black]`} style={{ fontSize: damageFontSize }}>
        <Glyph name={STATUS_LOOK[damageIcon].glyph} className="size-[.75em]" />
      </span>}
      <span
        data-impact-element={element}
        className={NUMBER_CLASS + (magicCrit ? ' text-magic' : ' text-surface-sunken')}
        style={{ fontSize: sizeBoost > 1 ? `min(${damageFontSize}px, 24cqw)` : damageFontSize, ['--pop-tone' as string]: elementalTone || magicCrit ? '#101628' : tone,
          ...(elementalTone ? { color: elementalTone, textShadow: '0 0 9px ' + elementalTone }
            : magicCrit ? { textShadow: '0 0 10px var(--color-magic)' } : {}) }}
      >
        {amount}{isCritical && '!'}
      </span>
      {/* KILLING BLOW: a black skull outlined in the hit's colour */}
      {isKill && (
        <span
          className="text-black [filter:drop-shadow(0_0_1.5px_var(--pop-tone))_drop-shadow(0_0_1.5px_var(--pop-tone))_drop-shadow(0_0_6px_var(--pop-tone))]"
          style={{ fontSize, ['--pop-tone' as string]: tone }}
        >
          <Glyph name="skull" className="size-[0.8em]" />
        </span>
      )}
      {blocked > 0 && (
        <BlockedPart
          blocked={blocked}
          typical={typical}
          scale={BLOCKED_SCALE}
        />
      )}
      {armorPart}
    </div>
  );
};

/** One gain: "+N" with its icon, in its colour. */
export const GainLine = ({
  kind,
  amount,
  typical,
  sizeMultiplier = 1,
  unit,
}: {
  kind: PopKind;
  amount: number;
  typical: number;
  sizeMultiplier?: number;
  unit?: 'HP';
}) => {
  if (kind === 'hit') return null;
  const look = POP_LOOK[kind];
  if (kind === 'miss' || kind === 'dodge') return null;
  const isAffliction = STATUS_IS_AFFLICTION[kind as StatusId] === true;
  const icon = <Glyph name={look.glyph} className="size-[0.8em] shrink-0" />;
  return (
    <div
      className={`flex items-center gap-0.5 font-display font-black whitespace-nowrap animate-hit-pop drop-shadow-[0_1px_2px_black] ${look.toneClass}`}
      style={{ fontSize: popFontPx(amount, typical, GAIN_SCALE) * sizeMultiplier }}
    >
      {isAffliction && icon}
      {kind === 'momentum' ? 'Momentum' : kind === 'protection' || kind === 'enfeeble' ? tierNumeral(amount) : `+${amount}`}
      {unit && <span>{unit}</span>}
      {!unit && !isAffliction && icon}
    </div>
  );
};

/** A hit or a gain, whichever the pop is (quiet pops show no number). */
const PopLine = ({ hit }: { hit: PlayerHitPop }) =>
  hit.isQuiet ? null : hit.kind === 'hit' ||
    hit.kind === 'shockBurst' ||
    hit.kind === 'bleedBite' || hit.kind === 'frostShatter' ? (
    <HitLine
      amount={hit.amount}
      blocked={hit.blocked}
      typical={hit.typical}
      source={hit.source}
      element={hit.element}
      tone={'isBarrelBlast' in hit && hit.isBarrelBlast ? 'var(--color-hp)' : specialToneOf(hit)}
      armored={hit.armored}
      isKill={hit.isKill}
      affliction={afflictionDamageKind(hit)}
      isCritical={hit.isCritical}
    />
  ) : (
    <GainLine kind={hit.kind} amount={hit.amount} typical={hit.typical} />
  );

/**
 * Where one pop lands in the pile: its step in the cascade, plus a
 * stable nudge and tilt from its id (so it never jumps on re-render).
 * Gains float a little higher.
 */
const pileStyleOf = (
  hit: PlayerHitPop,
  index: number,
  align: PileAlign
): CSSProperties => {
  // CASCADE: centred runs step from left of the spot to right of it;
  // from the left edge they only step right, so nothing is cut off.
  const step = index % PILE_RUN;
  const centring = align === 'center' ? (PILE_RUN - 1) / 2 : 0;
  const nudge = spread(hit.id, 1) * PILE_JITTER_X_PX;
  const dx = (step - centring) * PILE_STEP_X_PX + nudge;
  const base = align === 'center' ? '-50%' : '0px';
  const lift = hit.kind === 'hit' ? 0 : GAIN_LIFT_PX;
  const dy =
    spread(hit.id, 2) * PILE_JITTER_Y_PX - step * PILE_STEP_Y_PX - lift;
  const tilt = spread(hit.id, 3) * PILE_TILT_DEG;
  return {
    transform: `translate(calc(${base} + ${dx}px), ${dy}px) rotate(${tilt}deg)`,
  };
};

/**
 * Several pops on one target, piled: each is placed at the same spot
 * (plus its nudge), later ones on top. A number with a newer one over
 * it dims, so the stack reads newest-first like an action game's.
 */
export const HitStack = ({
  hits,
  align = 'center',
  isDrifting = false,
}: {
  hits: readonly PlayerHitPop[];
  /** Centre the pile on its anchor, or start it there (near an edge). */
  align?: PileAlign;
  /** True to float each number off left, up or right at random. */
  isDrifting?: boolean;
}) => {
  const newestId = hits[hits.length - 1]?.id;
  return (
    <div className="relative">
      {hits.map((hit, index) => (
        <div
          key={hit.id}
          className={`absolute bottom-0 whitespace-nowrap transition-opacity duration-150 ${align === 'center' ? 'left-1/2' : 'left-0'}`}
          style={{
            ...pileStyleOf(hit, hit.id, align),
            ...(isDrifting ? driftOf(hit.id) : {}),
            zIndex: index,
            opacity: hit.id === newestId ? 1 : BURIED_OPACITY,
          }}
        >
          <PopLine hit={hit} />
        </div>
      ))}
    </div>
  );
};

const LABEL_LANES = [[0, 0], [-29, -11], [28, -21], [-13, -41], [20, -49]] as const;

/** Only the label is staggered. The hit, sparks and HP change stay on contact. */
export const popLabelStyle = (slot = 0, baseDelayMs = 0, stagger = true): CSSProperties => {
  const [x, y] = LABEL_LANES[slot % LABEL_LANES.length] ?? LABEL_LANES[0];
  return {
    marginLeft: x,
    marginTop: y,
    '--pop-label-delay': (baseDelayMs + (stagger ? Math.min(slot * POP_LABEL_STEP_MS, POP_LABEL_MAX_DELAY_MS) : 0)) + 'ms',
  } as CSSProperties;
};

/** Render an outcome at HP and lift it a little without covering the number on the shield. */
export const HealthOutcomeLabel = ({ word, style, slot = 0 }: {
  word: 'Miss' | 'Graze' | 'Parried' | 'Resisted';
  style?: CSSProperties;
  slot?: number | undefined;
}) => (
  <span className="combat-health-outcome combat-pop-label" data-health-outcome={word}
    style={{ ...popLabelStyle(slot), ...style, marginTop: -(slot % 3) * 6 }}>
    <span className={`block motion-reduce:animate-none ${word === 'Resisted' ? 'animate-fail-pop' : 'animate-hit-pop'}`}>{word}</span>
  </span>
);

/** Each number retains the viewport position captured when its own hit landed. */
export const HitNumbers = ({ pops: arrived }: { pops: HitPop[] }) => {
  // A light pillar's hits wait for their laser to land before they show.
  const pops = useRevealedPops(arrived);
  return (
  <div className="pointer-events-none fixed inset-0 z-40">
    {pops.map(pop => {
      const word = healthOutcomeOf(pop);
      return word && pop.healthPoint && <HealthOutcomeLabel key={'outcome-' + pop.id} word={word}
        style={{ left: pop.healthPoint.x, top: pop.healthPoint.y }} slot={pop.labelSlot} />;
    })}
    {pops.filter(pop => pop.kind !== 'disrupt' && (pop.firePoint || pop.isParry || (pop.kind !== 'miss' && pop.kind !== 'dodge' && pop.kind !== 'burn'))).map(pop => (
      <div key={pop.id} className="absolute" style={{ left: pop.point.x, top: pop.point.y }}>
        {pop.firePoint ? (
          <div className="absolute size-36 -translate-1/2" style={{ left: pop.firePoint.x - pop.point.x, top: pop.firePoint.y - pop.point.y }}>
            {pop.fireStyle === 'meteor' ? <FireCrash stacks={pop.fireStacks ?? 1} damage={pop.amount} compact={!!pop.compactFire} barrel={!!pop.barrelBlast} />
              : pop.fireStyle === 'ground' ? <GroundFire stacks={pop.fireStacks ?? 1} compact={!!pop.compactFire} />
              : <FireImpact damage={pop.amount} id={pop.id} />}
          </div>
        ) : pop.debrisPoint ? (
          <div className="absolute" style={{ left: pop.debrisPoint.x - pop.point.x, top: pop.debrisPoint.y - pop.point.y }}>
            <KnockbackDebris />
          </div>
        ) : pop.kind !== 'shockBurst' && (pop.tick !== 'burn' || isBurnKill(pop)) && (
          <div className="absolute size-28 -translate-x-1/2 -translate-y-1/2"
            style={{ ['--mark-scatter' as string]: '0%' }}>
            {isBurnKill(pop) ? <GroundFire /> : <ImpactOverlay pops={[pop]} />}
          </div>
        )}
        {!pop.isQuiet && <div data-frost-shatter-damage={pop.kind === 'frostShatter' ? pop.amount : undefined} data-meteor-damage={pop.fireStyle === 'meteor' && pop.kind === 'hit' ? pop.uid : undefined}
          className="combat-pop-label absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap"
          style={pop.fireStyle === 'meteor' && pop.firePoint
            ? { ...popLabelStyle(0, METEOR_DAMAGE_REVEAL_MS), left: pop.firePoint.x - pop.point.x, top: pop.firePoint.y - pop.point.y - 26 }
            : popLabelStyle(pop.labelSlot)}>
          <PopLine hit={pop} />
        </div>}
      </div>
    ))}
  </div>
);
};
