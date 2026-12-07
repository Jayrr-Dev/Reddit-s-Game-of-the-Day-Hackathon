// ===================================================================
// IMPACT OVERLAY
// Quick effects drawn over a character for each pop (see useHitPops),
// so you can read what just happened to them without reading numbers:
//   HIT     Melee (and the heroes' own attacks)  a thin red slice
//           Blunt Melee (fists, hammers)          a crushing thud
//           Range                                 an arrow hole with cracks
//           Magic                                 an arcane burst (rays, curls, sparks)
//           Fire Magic                            a fireball crashes down, cracks the
//                                                 ground and leaves flames (FireCrash)
//           Curse (curse cards)                   a purple glow
//           a status ticking (Hex, Poison, Burn)  that status's own effect
//   ANY STATUS laid on, gained or going off (heal, Guard, buffs, Hex,
//           Poison, Burn, Frost, Shock, Weaken): its own effect from the
//           STATUS_FX table (bubbles, flames, shards ...), see StatusFx
// Every hit is its own pop, so a 3-hit card leaves 3 marks. Each mark
// gets a fixed pseudo-random spot from its pop id, so it never jumps
// on re-render. Marks fade out on their own (about 1 s), before the pop
// itself is removed.
// ===================================================================

import { useContext, type CSSProperties } from 'react';
import { popScale } from '../../../lib/popSize';
import { seeded, spread } from '../../../lib/seeded';
import { BurnEffect } from './BurnEffect';
import { PoisonEffect } from './PoisonEffect';
import { DispelCircle } from './DispelCircle';
import { DisruptCircle } from './DisruptCircle';
import { BleedBurst } from './BleedBurst';
import { ParryFlash } from './ParryFlash';
import { MagicBurst } from './MagicBurst';
import { ChannelHeatContext } from './channelTone';
import { channelColorOf, channelSigilScaleOf } from '../../../lib/channelHeat';
import { Puncture } from './Puncture';
import { Slice } from './Slice';
import { ShockApplication } from './ShockAura';
import { ShockStrike, StatusFx } from './StatusFx';
import { HexSigil } from './HexSigil';
import { Thud } from './Thud';
import type { PlayerHitPop } from '../../../hooks/useHitPops';
import { CombatFx } from './CombatFx';
import { BluntImpact } from './BluntImpact';
import { isDirectFireHit, PHYSICAL_DAMAGE_MARK_SCALE, physicalImpactOf } from '../../../lib/combatFx';
import { FireImpact } from './FireImpact';

// --- CONSTANTS ---
const CURSE_GLOW = 'var(--color-hex)';

// --- HELPERS ---
/**
 * Where a mark sits: centred on the body with some scatter, tilted by
 * `baseDeg` give or take `tiltDeg`. Percentages are of the overlay box.
 */
const placeAt = (
  id: number,
  baseDeg: number,
  tiltDeg: number
): CSSProperties => ({
  left: `calc(50% + ${spread(id, 1)} * var(--mark-scatter, 22%))`,
  top: `calc(50% + ${spread(id, 2)} * var(--mark-scatter, 22%))`,
  transform: `translate(-50%, -50%) rotate(${baseDeg + spread(id, 3) * tiltDeg}deg)`,
});

// --- SUBCOMPONENTS ---
/** Slash length (% of the overlay box) for a typical hit, give or take. */
const SLASH_BASE_MIN = 38;
const SLASH_BASE_SPREAD = 22;
/**
 * Slash angles (deg). Pops get them in turn by id, so back-to-back cuts
 * always cross at a clearly different angle (any two are 20+ apart).
 */
const SLASH_ANGLES = [-35, 30, -65, 10, 55, -15] as const;
/** A little wobble on top, small enough to keep cuts distinct. */
const SLASH_WOBBLE_DEG = 3;
/** Bounds so a scratch stays visible and a huge hit stays on the body. */
const SLASH_MIN = 24;
const SLASH_MAX = 120;
/** How thick a cut is (half its width at the middle, slice units). */
const SLASH_HALF_THICKNESS_MIN = 3;
const SLASH_HALF_THICKNESS_SPREAD = 2.4;

/**
 * A Melee cut: a wide red slice, pointed at both ends. Its length
 * follows the hit's size next to the typical hit (the same curve as the
 * damage numbers), so a big hit cuts a long gash and a chip a short one.
 * Each one also gets its own thickness, and the next angle in
 * SLASH_ANGLES, so a flurry reads as crossing cuts, never one stamp.
 */
const Slash = ({ pop }: { pop: PlayerHitPop }) => {
  const { id } = pop;
  const base = SLASH_BASE_MIN + seeded(id, 5) * SLASH_BASE_SPREAD;
  const scaled = base * popScale(pop.amount + pop.blocked, pop.typical);
  const length = Math.min(SLASH_MAX, Math.max(SLASH_MIN, scaled));
  const angle = SLASH_ANGLES[id % SLASH_ANGLES.length] ?? 0;
  return (
    <span
      className="absolute"
      style={{ ...placeAt(id, angle, SLASH_WOBBLE_DEG), width: `${length * PHYSICAL_DAMAGE_MARK_SCALE}%` }}
    >
      <Slice
        halfThickness={
          SLASH_HALF_THICKNESS_MIN + seeded(id, 6) * SLASH_HALF_THICKNESS_SPREAD
        }
        className="origin-left animate-impact-slash"
      />
    </span>
  );
};

/** A Range shot: an arrow hole, turned any which way. */
const Hole = ({ id }: { id: number }) => (
  <span className="absolute aspect-square" style={{ ...placeAt(id, 0, 180), width: `${36 * PHYSICAL_DAMAGE_MARK_SCALE}%` }}>
    <Puncture id={id} className="animate-impact-puncture" />
  </span>
);

/** A Magic hit: a burst in its element's colours, turned any which way. */
const Burst = ({ pop }: { pop: PlayerHitPop }) => {
  const channelHeat = useContext(ChannelHeatContext);
  const isChannel = channelHeat !== undefined;
  return (
    <span
      className="absolute aspect-square w-[64%] min-w-[44px] max-w-[100px]"
      style={placeAt(pop.id, 0, 180)}
    >
      <MagicBurst id={pop.id} element={pop.element} damage={pop.amount} tone={isChannel ? channelColorOf(channelHeat) : undefined} sealScale={isChannel ? channelSigilScaleOf(channelHeat) : 1} />
    </span>
  );
};

/** A Blunt Melee blow: a crushing thud, not a cut. */
const Crush = ({ id }: { id: number }) => (
  <span className="absolute aspect-square w-[110%]" style={placeAt(id, 0, 40)}>
    <Thud id={id} />
  </span>
);

/** A soft wash of colour over the character (status applied). */
const Glow = ({ tone }: { tone: string }) => (
  <span
    className="absolute inset-0 animate-impact-glow rounded-full mix-blend-screen"
    style={{
      background: `radial-gradient(circle, ${tone} 0%, transparent 65%)`,
    }}
  />
);

// --- HEX SPIRITS ---
/** How many purple wisps gather on a freshly hexed unit, and how far out they start (in unit widths). */
const HEX_SPIRIT_COUNT = 12;
const HEX_SPIRIT_REACH = 1.3;

/** Purple spirit wisps drift in from random directions and sink into the hexed unit. */
const HexSpirits = ({ id }: { id: number }) => Array.from({ length: HEX_SPIRIT_COUNT }, (_, i) => {
  // Seeded by the pop id, so each wisp keeps its path across re-renders.
  const angle = seeded(id, i * 3) * Math.PI * 2;
  const reach = HEX_SPIRIT_REACH * (.6 + seeded(id, i * 3 + 1) * .4);
  const style = {
    '--spirit-x': (Math.cos(angle) * reach * 100).toFixed(1) + '%',
    '--spirit-y': (Math.sin(angle) * reach * 100).toFixed(1) + '%',
    '--spirit-delay': Math.round(seeded(id, i * 3 + 2) * 420) + 'ms',
    '--spirit-size': (5 + seeded(id, i + 40) * 6).toFixed(1) + 'px',
  } as CSSProperties;
  return <span key={i} className="hex-spirit" style={style} aria-hidden="true" />;
});

/** The effect for one hit: the ticking status's, else by the card's type. */
const HitMark = ({ pop }: { pop: PlayerHitPop }) => {
  if (pop.tick === 'hex') return null;
  if (pop.tick) return <StatusFx kind={pop.tick} id={pop.id} />;
  if (pop.source === 'range') return <Hole id={pop.id} />;
  if (isDirectFireHit(pop)) return <FireImpact damage={pop.amount} id={pop.id} />;
  if (pop.source === 'magic') return <Burst pop={pop} />;
  if (pop.source === 'curse') return <Glow tone={CURSE_GLOW} />;
  const physical = physicalImpactOf(pop);
  if (physical === 'ground-slam') {
    const variant = pop.id % 3;
    return (
      <>
        <span className="absolute left-1/2 top-[63%] w-[142%] -translate-x-1/2 -translate-y-1/2">
          {variant === 0 ? <CombatFx kind={physical} /> : (
            <BluntImpact variant={variant === 1 ? 'shock-ring' : 'stone-burst'} reverse={pop.id % 2 === 0} />
          )}
        </span>
        <span className="combat-fx-fallback"><Crush id={pop.id} /></span>
      </>
    );
  }
  if (physical === 'weapon-impact') return (
    <>
      <span className="absolute" style={{ ...placeAt(pop.id, 0, 22), width: `${116 * PHYSICAL_DAMAGE_MARK_SCALE}%` }}>
        <CombatFx kind={physical} />
      </span>
      <span className="combat-fx-fallback"><Slash pop={pop} /></span>
    </>
  );
  if (pop.edge === 'blunt') return <Crush id={pop.id} />;
  return <Slash pop={pop} />;
};

/** The effect for one pop: a hit's mark, or the status's own effect. */
const Impact = ({ pop }: { pop: PlayerHitPop }) => {
  // PARRY: a blocked physical blow throws white steel streaks.
  if (pop.isParry) return <ParryFlash id={pop.id} />;
  // Hex application pops are emitted only when the target had no Hex.
  // HEX LANDS: a purple light rises from the ground under the unit while the seal flashes, then both fade.
  if (pop.kind === 'hex') return <>
    <span className="hex-ground-light" aria-hidden="true" />
    <HexSpirits id={pop.id} />
    <svg className="hex-application-flash" viewBox="0 0 10 10" aria-hidden="true"><HexSigil /></svg>
  </>;
  if (pop.tick === 'burn' && pop.amount > 0) return <BurnEffect />;
  if (pop.kind === 'burn' || pop.kind === 'cleanse' || pop.kind === 'frostShatter') return null;
  if (pop.kind === 'shockBurst') return <ShockStrike id={pop.id} stacks={pop.shockStacks ?? pop.amount} />;
  if (pop.kind === 'shock' && pop.amount > 0) {
    return <span className="absolute inset-0" data-shock-application={pop.amount} data-shock-amplification={pop.amplifiedShock}>
      <MagicBurst id={pop.id} element="lightning" damage={pop.shockStacks ?? pop.amount} />
      <ShockApplication stacks={pop.shockStacks ?? pop.amount} />
    </span>;
  }
  if (pop.kind === 'poison' || (pop.tick === 'poison' && pop.amount > 0)) return <PoisonEffect />;
  if (pop.kind === 'hit') return <HitMark pop={pop} />;
  if (pop.kind === 'dispel') return <DispelCircle />;
  if (pop.kind === 'disrupt') return <DisruptCircle />;
  // CURSE MARKS: Enfeeble and Vex set off Hex, so each lays its own black curse seal.
  if (pop.kind === 'enfeeble' || pop.kind === 'vex') return <DisruptCircle mark={pop.kind} variation={pop.kind === 'vex' ? 2 : 1} />;
  if (pop.kind === 'bleedBite') return <BleedBurst />;
  return <StatusFx kind={pop.kind} id={pop.id} />;
};

// --- COMPONENT ---
/**
 * Renders the effects for a character's current pops. Fills its parent,
 * which should cover the character's body.
 */
export const ImpactOverlay = ({ pops }: { pops: readonly PlayerHitPop[] }) => (
  <div
    className="pointer-events-none absolute inset-0 [container-type:size]"
    aria-hidden="true"
  >
    {pops.map((pop) => (
      <Impact key={pop.id} pop={pop} />
    ))}
  </div>
);
