// ===================================================================
// POV IMPACT
// When a hero's attack lands on you, it lands on the screen itself, as
// if you were looking out of the villain's eyes. Every hit draws:
//   HURT LAYER   a brushed vignette tinted for the damage type,
//                scaled by the fraction of max HP actually lost.
//   MARK         one per blow (a multi-hit pops once per blow, see
//                usePlayerHits), scattered around the centre of the
//                screen: Melee  long blood-red slashes
//                               Range  big arrow holes with cracks
//                               Magic  a screen-wide arcane blast
//                               Curse  a purple sigil and skull (Hex
//                                      eating at you: no attack type)
// Each hit's damage number pops on top of its mark (not by the
// portrait) and floats off left, up or right at random.
// A hit your Guard took whole only shades the edges a faint black.
// Magic buffs open a circle here. Healing feedback stays on the player HUD.
// Hero arrows fly at the centre too (POV_ANCHOR_ATTR, see HeroShots).
// PERFORMANCE: transform and opacity animations only; each mark is
// mounted when its blow lands and leaves with its pop.
// ===================================================================

import { memo, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { APOSTLES_SPEARS_PER_VOLLEY, HEAVEN_GATES_PROJECTILE_COUNT, gateLaunchMs } from '../../../../shared/game/heavenGates';
import type { PlayerHitPop } from '../../../hooks/useHitPops';
import { popScale } from '../../../lib/popSize';
import { prefersReducedMotion } from '../../../lib/motion';
import { ARTUS_EXECUTION_IMPACT_MS } from '../../../content/artusExecutionMotion';
import { playHeavenGateCue, playSound } from '../../../lib/gameAudio';
import { heavenGateAim } from '../../../lib/heavenGateAim';
import { seeded, spread } from '../../../lib/seeded';
import { PoisonEffect } from './PoisonEffect';
import { PovBurn, PovBurning } from './PovBurn';
import { effectTierOf } from '../../../lib/effectScale';
import { CurseSigil } from './CurseSigil';
import { StatusFx } from './StatusFx';
import { HitLine, popLabelStyle } from './HitNumbers';
import { afflictionDamageKind, specialToneOf } from '../../../lib/popTone';
import { PovDamageOverlay } from './PovDamageOverlay';
import { PovLightningEdges } from './PovLightningEdges';
import { MagicBurst } from './MagicBurst';
import { FireImpact } from './FireImpact';
import { PovGainCircle } from './PovGainCircle';
import { gainCircleOf, physicalGainOf } from '../../../lib/gainCircle';
import { PovBuffStreaks } from './PovBuffStreaks';
import { Puncture } from './Puncture';
import { Slice } from './Slice';
import { ParryFlash } from './ParryFlash';
import { CombatFx } from './CombatFx';
import { PHYSICAL_DAMAGE_MARK_SCALE, physicalImpactOf } from '../../../lib/combatFx';
import { shakeElement } from '../../../lib/screenShake';

// --- CONSTANTS ---
/** Marks the layer: hero shots aim at its centre. */
export const POV_ANCHOR_ATTR = 'data-pov-anchor';
/** How far marks scatter from the centre (% of the screen). */
const SCATTER_X = 20;
const SCATTER_Y = 16;
/** Slash angles, taken in turn so a flurry crosses itself. */
const SLASH_ANGLES = [-28, 24, -52, 8, 44, -12] as const;
const GATE_RECOIL_MS = 95;
/** Gap between gain circles opening together (a heal and a buff from one card). */
const GAIN_STAGGER_MS = 220;

// --- HELPERS ---
/**
 * True for Hex going off: harm with no attack behind it, which is Hex
 * unless another status (Poison, Burn, Bleed) is named as the tick.
 * Those used to fall in here too and drew the Hex sigil by mistake.
 */
const isHexTick = (pop: PlayerHitPop): boolean =>
  pop.source === undefined && (pop.tick === undefined || pop.tick === 'hex');

/** True for a hit your Guard took entirely. */
const isBlockedOnly = (pop: PlayerHitPop): boolean => pop.amount === 0;

/** How big a hit is next to the typical one (1 = typical). */
const sizeOf = (pop: PlayerHitPop): number =>
  popScale(pop.amount + pop.blocked, pop.typical);

/** Where one blow's mark sits: the centre, scattered by its seed. */
const markPlace = (seed: number): CSSProperties => ({
  left: `${50 + spread(seed, 1) * SCATTER_X}%`,
  top: `${50 + spread(seed, 2) * SCATTER_Y}%`,
});

/** Where a hit lands: its blow's spot, scattered by its id. */
const seedOf = (pop: PlayerHitPop): number => pop.id * 7;

/** Use the flight destination for Gate hits; other attacks keep their normal scatter. */
const hitPlace = (pop: PlayerHitPop): CSSProperties => {
  if (pop.raptureBeat !== undefined) {
    const slot = pop.raptureBeat % 3;
    return { left: (31 + slot * 19) + '%', top: (slot === 1 ? 49 : 58) + '%' };
  }
  if (pop.skyChargeBeat !== undefined) return { left: [32, 68, 50][pop.skyChargeBeat] + '%', top: '55%' };
  if (pop.bossImpact?.visual === 'royalWhiteSlash') return { left: '50%', top: '60%' };
  if (pop.bossImpact?.sound === 'griffonDive') return { left: '50%', top: '62%' };
  if (!pop.heavenGate) return markPlace(seedOf(pop));
  const { x, y } = heavenGateAim(pop.heavenGate.seed, pop.heavenGate.index + (pop.heavenGate.sealOffset ?? 0));
  return { left: x + '%', top: y + '%' };
};


// --- SUBCOMPONENTS ---
/** The execution still hits the ground on a whiff, without faking a player hit. */
function ArtusGroundImpact({ outOfReach, shakeRef }: {
  outOfReach: boolean; shakeRef: RefObject<HTMLElement | null>;
}) {
  const [struck, setStruck] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setStruck(true);
      if (shakeRef.current?.closest('[inert]')) return;
      playSound('barrelExplosion', .70, .78);
      if (!prefersReducedMotion())
        shakeElement(shakeRef.current, 1.22, { pixelsPerScale: 10, durationMs: 330 });
    }, ARTUS_EXECUTION_IMPACT_MS);
    return () => window.clearTimeout(timer);
  }, [shakeRef]);
  if (!struck) return null;
  return <>
    <span data-arturus-execution-flash="" className="arturus-execution-flash" />
    <span data-arturus-execution-ground="" className="absolute left-1/2 top-[56%] w-[66%] -translate-1/2 drop-shadow-[0_0_10px_#fff3be]"
      style={{ rotate: '-33deg' }}>
      <Slice white halfThickness={3.7} className="origin-left animate-impact-slash" />
    </span>
    {outOfReach && <span className="absolute left-1/2 top-[63%] -translate-x-1/2 whitespace-nowrap text-base font-bold text-white [text-shadow:0_2px_4px_black,0_0_5px_black]">Out of reach</span>}
  </>;
}

/** One blow's mark, by the kind of attack that struck it. */
const Mark = ({ pop }: { pop: PlayerHitPop }) => {
  if (pop.tick === 'hex') return null;
  const seed = seedOf(pop);
  const style = hitPlace(pop);
  if (pop.bossImpact?.visual === 'royalWhiteSlash') return <>
    <span data-arturus-execution-flash="" className="arturus-execution-flash" />
    <span className="absolute w-[88%] -translate-1/2 drop-shadow-[0_0_12px_#fff3be]" data-arturus-execution-slash=""
      style={{ ...style, rotate: '-48deg' }}>
      <Slice white halfThickness={4.8} className="origin-left animate-impact-slash" />
    </span>
  </>;
  if (pop.heavenGate || pop.skyChargeBeat !== undefined) return (
    <span className="absolute size-[clamp(224px,44cqw,410px)] -translate-1/2" style={style}
      data-heaven-hit={pop.heavenGate?.index} data-skybreak-hit={pop.skyChargeBeat}>
      <MagicBurst id={seed} damage={pop.amount} holyBlast />
    </span>
  );
  if (pop.source === 'range')
    return (
      <span
        className="absolute aspect-square -translate-1/2"
        style={{ ...style, width: (48 * PHYSICAL_DAMAGE_MARK_SCALE) + '%', rotate: `${seeded(seed, 3) * 360}deg` }}
      >
        <Puncture id={seed} className="animate-impact-puncture" />
      </span>
    );
  if (pop.tick && !isHexTick(pop))
    return (
      <span
        className="absolute aspect-square w-[62%] -translate-1/2"
        style={{ left: '50%', top: '50%' }}
      >
        <StatusFx kind={pop.tick} id={pop.id} />
      </span>
    );
  if (isHexTick(pop))
    return (
      <span
        className="absolute aspect-square w-[62%] -translate-1/2"
        style={{ left: '50%', top: '50%' }}
      >
        <CurseSigil />
      </span>
    );
  if (pop.source === 'magic')
    return (
      <span
        className="absolute aspect-square w-[85%] max-w-[100px] -translate-1/2"
        style={{ ...style, rotate: `${seeded(seed, 3) * 360}deg` }}
      >
        {pop.element === 'fire' ? <FireImpact id={seed} damage={pop.amount} /> : <MagicBurst id={seed} element={pop.element} damage={pop.amount} />}
      </span>
    );
  const physical = physicalImpactOf(pop);
  if (physical === 'ground-slam') return (
    <span className="absolute left-1/2 top-[66%] w-[54%] max-w-[330px] -translate-1/2">
      <CombatFx kind={physical} />
    </span>
  );
  // Incoming blade hits keep the red slash across the view.
  const angle = SLASH_ANGLES[seed % SLASH_ANGLES.length] ?? 0;
  return (
    <span
      className="absolute -translate-1/2 drop-shadow-[0_0_6px_rgb(120_0_20)]"
      style={{ ...style, width: (78 * PHYSICAL_DAMAGE_MARK_SCALE) + '%', rotate: `${angle}deg` }}
    >
      <Slice
        halfThickness={3.5 + seeded(seed, 6) * 2}
        className="origin-left animate-impact-slash"
      />
    </span>
  );
};

/**
 * The damage number stays on the blow's mark.
 */
const HitNumber = ({ pop }: { pop: PlayerHitPop }) => (
  <span
    className="combat-pop-label absolute -translate-1/2 whitespace-nowrap"
    data-rapture-damage={pop.raptureBeat}
    data-rio-dive-damage={pop.bossImpact?.sound === 'griffonDive' || undefined}
    style={{ ...hitPlace(pop), ...popLabelStyle(pop.labelSlot, 0, !pop.heavenGate && pop.skyChargeBeat === undefined && pop.raptureBeat === undefined) }}
  >
    <HitLine
      amount={pop.amount}
      affliction={afflictionDamageKind(pop)}
      blocked={pop.blocked}
      typical={pop.typical}
      source={pop.source}
      element={pop.element}
      tone={pop.tick === 'burn' ? specialToneOf(pop) : pop.raptureBeat !== undefined || pop.heavenGate?.sealOffset !== undefined ? '#fff2ba' : specialToneOf(pop)}
      armored={pop.armored}
      isKill={pop.isKill}
      isCritical={pop.isCritical}
      sizeBoost={pop.raptureBeat === undefined ? 1 : 1.86}
    />
  </span>
);

/**
 * Everything one hit draws on the screen, its number on top. A hit
 * your Guard took whole only shades the edges a faint black: no mark
 * or shake.
 */
const PovHit = memo(({ pop }: { pop: PlayerHitPop }) => (
  <>
    {pop.bossImpact?.sound !== 'griffonDive' && pop.raptureBeat === undefined && (!isBlockedOnly(pop) || ((pop.heavenGate || pop.bossImpact?.visual === 'royalWhiteSlash') && pop.blocked > 0)) && pop.tick !== 'burn' && pop.tick !== 'poison' && <Mark pop={pop} />}
    <HitNumber pop={pop} />
  </>
));

// --- COMPONENT ---
/** Repeat the camera jolt at each contact, not a full-screen flash at every pulse. */
function shakeRapture(frame: HTMLElement, beat: number, closing: boolean): Animation {
  const amplitude = Math.min(26, frame.clientWidth * .038) * (closing ? 1.16 : beat === 0 ? 1 : .7);
  const side = beat % 2 ? 1 : -1;
  const offsets = [[0, 0], [1, -.44], [-.79, .62], [.66, .34], [-.60, -.44], [.38, .27], [-.23, -.14], [.10, .07], [0, 0]];
  return frame.animate(offsets.map(([x = 0, y = 0]) => ({
    transform: `translate(${x * side * amplitude}px, ${y * amplitude}px) rotate(${x * side * .66}deg) scale(${1 + .035 * Math.abs(x)})`,
  })), { id: 'rapture-screen-shake', duration: closing ? 570 : 470, easing: 'ease-out' });
}
/**
 * Renders the hits landing on you over the whole view, and shakes
 * `shakeRef` (the view) once per new hit.
 */
export const PovImpact = ({
  hits,
  burnStacks,
  shakeRef,
  raptureBeat,
  raptureClosing = false,
  rioBoltImpact,
  artusGroundImpact,
}: {
  hits: readonly PlayerHitPop[];
  burnStacks: number;
  shakeRef: RefObject<HTMLElement | null>;
  raptureBeat?: number | undefined;
  raptureClosing?: boolean;
  rioBoltImpact?: string | undefined;
  artusGroundImpact?: { key: string; outOfReach: boolean } | undefined;
}) => {
  const raptureFiring = raptureBeat !== undefined && raptureBeat >= 0;
  useLayoutEffect(() => {
    if (raptureBeat === undefined || raptureBeat < 0 || prefersReducedMotion()) return;
    const scene = shakeRef.current?.querySelector<HTMLElement>('.table-field-frame');
    if (!scene) return;
    const animation = shakeRapture(scene, raptureBeat, raptureClosing);
    return () => animation.cancel();
  }, [raptureBeat, raptureClosing, shakeRef]);
  const landed = hits.filter((pop) => pop.kind === 'hit');
  const newest = landed.at(-1);
  const lastGateSound = useRef(-1);
  useLayoutEffect(() => {
    for (const pop of hits) {
      if (!pop.heavenGate || pop.kind !== 'hit' || pop.id <= lastGateSound.current) continue;
      lastGateSound.current = pop.id;
      if (!shakeRef.current?.closest('[inert]'))
        playHeavenGateCue('impact', pop.heavenGate.index, pop.heavenGate.sealOffset !== undefined);
    }
  }, [hits, shakeRef]);
  const gateRecoil = useRef<Animation | undefined>(undefined);
  const newestGate = landed.findLast(pop => pop.heavenGate && (pop.amount > 0 || pop.blocked > 0));
  const gateVolley = newestGate?.heavenGate;
  const apostles = gateVolley?.sealOffset !== undefined;
  const damage = hits.filter(pop => !pop.heavenGate && pop.raptureBeat === undefined &&
    (pop.kind === 'hit' || pop.kind === 'shockBurst' || pop.kind === 'bleedBite'));
  const burnFlare = landed.findLast(pop => pop.tick === 'burn' && pop.raptureBeat === undefined && pop.amount > 0);
  const poisonFlare = hits.findLast(pop => pop.tick === 'poison' && (pop.hpLossFraction ?? 0) > 0);
  // Heals open the green seal too (Sam, 2026-12-08), sized by how big the heal is.
  const gains = hits.filter(pop => gainCircleOf(pop) || physicalGainOf(pop));

  // A bolt can land in the same update as Burn; track its recoil separately.
  useEffect(() => {
    if (!newestGate?.heavenGate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const { seed, index } = newestGate.heavenGate;
    const x = (index % 2 ? 1 : -1) * (6 + seeded(seed, index) * 4);
    const y = spread(seed, index + 50) * 4;
    gateRecoil.current?.cancel();
    gateRecoil.current = shakeRef.current?.animate(
      [{ transform: 'translate(' + x + 'px, ' + y + 'px)' }, { transform: 'translate(0, 0)' }],
      { duration: GATE_RECOIL_MS, easing: 'ease-out' }
    );
  }, [newestGate, shakeRef]);

  useEffect(() => {
    if (newest?.bossImpact?.visual === 'royalWhiteSlash') {
      if (!prefersReducedMotion() && (newest.amount > 0 || newest.blocked > 0))
        shakeElement(shakeRef.current, 1.65, { pixelsPerScale: 11, durationMs: 480 });
      return;
    }
    if (!raptureFiring && newest && !newest.heavenGate && newest.raptureBeat === undefined && !isBlockedOnly(newest) && newest.tick !== 'burn')
      shakeElement(shakeRef.current, sizeOf(newest));
  }, [newest, raptureFiring, shakeRef]);

  return (
    <div
      {...{ [POV_ANCHOR_ATTR]: true }}
      className="pointer-events-none absolute inset-0 z-40 overflow-hidden"
      aria-hidden="true"
    >
      {raptureFiring && <div className="rapture-screen-light" data-rapture-screen-light data-closing={raptureClosing || undefined} />}
      {gateVolley && <div key={`${gateVolley.seed}:${gateVolley.sealOffset ?? 0}`} className="heaven-volley-pressure" data-heaven-volley-pressure
        style={{ animationDuration: gateLaunchMs((apostles ? APOSTLES_SPEARS_PER_VOLLEY : HEAVEN_GATES_PROJECTILE_COUNT) - 1, apostles) + 810 + 'ms' }} />}
      {artusGroundImpact && <ArtusGroundImpact key={artusGroundImpact.key}
        outOfReach={artusGroundImpact.outOfReach} shakeRef={shakeRef} />}
      {damage.map(pop => <PovDamageOverlay key={pop.id} pop={pop} />)}
      <PovLightningEdges hits={hits} rioBoltImpact={rioBoltImpact} />
      <PovBurning stage={burnStacks > 0 ? effectTierOf(burnStacks) : undefined} />
      {burnFlare && <PovBurn key={burnFlare.id} id={burnFlare.id} strength={Math.min(2.2, Math.max(burnStacks > 0 ? .3 + effectTierOf(burnStacks) * .32 : .3, (burnFlare.hpLossFraction ?? 0) * 7))} />}
      {poisonFlare && <PoisonEffect key={poisonFlare.id} screen />}
      {gains.map((pop, index) => (
        <PovBuffStreaks key={pop.id} pop={pop} tone={physicalGainOf(pop)} delayMs={index * GAIN_STAGGER_MS} />
      ))}
      {gains.map((pop, index) => gainCircleOf(pop) && (
        <PovGainCircle key={pop.id} pop={pop} delayMs={index * GAIN_STAGGER_MS} />
      ))}
      {hits.filter(pop => pop.isParry).map(pop => (
        <span key={pop.id} className="absolute left-1/2 top-1/2 size-[clamp(150px,36%,360px)] -translate-1/2">
          <ParryFlash id={pop.id} />
        </span>
      ))}
      {landed.map((pop) => (
        <PovHit key={pop.id} pop={pop} />
      ))}
      {hits.filter(pop => pop.kind === 'frostShatter' || (pop.kind === 'shockBurst' && pop.amount > 0 && !pop.isQuiet))
        .map(pop => <HitNumber key={pop.id} pop={pop} />)}
    </div>
  );
};
