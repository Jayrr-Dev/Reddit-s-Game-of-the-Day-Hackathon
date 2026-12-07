// ===================================================================
// PROJECTILE (ATOM)
// One shot flying in a straight line, drawn in viewport pixels on a
// fixed layer: an arrow (Range) or a glowing bolt with a trail (Magic),
// sky-cyan, or in its element's colours (ELEMENT_LOOK). It points along its path and lands at `to`. Used by
// the heroes' arrows (HeroShots) and your own shots (PlayerShots).
// Transform and opacity only (see hero-shot in index.css).
// ===================================================================

import { useId, type CSSProperties } from 'react';
import type { MagicElement } from '../../../../shared/game/types';
import { ELEMENT_LOOK } from '../../../content/visuals';
import type { Point } from '../../../hooks/useCardDrag';
import { CombatFx } from './CombatFx';
import { FallingFireball } from './FireCrash';
import { ReapLightning } from './ReapLightning';
import { seeded } from '../../../lib/seeded';
import { DEMON_ARROW_FALL_MS } from '../../../lib/waitMotion';
import { FIREBALL_FALL_MS, HEX_SHOT_FLIGHT_MS, HEX_WAVE_FLIGHT_MS } from '../../../lib/combatFx';
import { bansheeInkOf, bansheePathOf, bansheeGhostsOf, BANSHEE_GHOST_LAG, bansheeScaleOf, type BansheeCurse } from '../../../lib/hexVolley';
import { EnemyProjectileSprite } from './EnemyProjectileSprite';
import type { EnemyProjectileLook } from '../../../lib/enemyProjectileArt';
import './projectile.css';

// --- TYPES ---
export type ProjectileKind = 'arrow' | 'bolt' | 'lightning' | 'spear' | 'fireball' | 'quarrel' | 'musket' | 'throw' | 'cannonball' | 'grapeshot' | 'demonArrow' | 'hex' | 'hexLightning' | 'hexWave';

export type ProjectileFlight = {
  id: number;
  kind: ProjectileKind;
  enemyLook?: EnemyProjectileLook;
  from: Point;
  to: Point;
  /** Wait before it leaves (ms). */
  delayMs: number;
  /** Meteor size: Burn or contact damage, blended with the target's HP share. */
  firePower?: number | undefined;
  /** Which curse a banshee carries (its look); Hex when unset. */
  curse?: BansheeCurse | undefined;
  /** How much of the curse it carries (sizes the banshee and its trail). */
  curseSent?: number | undefined;
  /** Its own flight time (ms), when slower than its kind's (Doom's slow swarm). */
  durationMs?: number | undefined;
  /** A curved route (SVG path, screen px) to follow instead of the straight line (fanRouteOf). */
  route?: string | undefined;
  /** Starts small and grows on the way (banshees drawn out to you). */
  grow?: boolean | undefined;
  /** How much it shrinks toward a far target, 0.35 to 1 (perspective; usePlayerShots depthOf). */
  depth?: number | undefined;
  compactFire?: boolean;
  /** The bow is facing the camera at release. */
  frontOnRelease?: boolean;
  /** A Magic bolt's element (its colours), if it has one. */
  element?: MagicElement | undefined;
};

// --- CONSTANTS ---
/** A plain (elementless) bolt's trail and head. */
const ARCANE_BOLT = {
  energy: 'var(--color-magic)',
  core: '#eafaff',
};

// --- HELPERS ---
/** Lays the shot along its path (CSS animates the flight). */
const flightStyle = ({ from, to, delayMs }: ProjectileFlight): CSSProperties =>
  ({
    left: from.x,
    top: from.y,
    '--shot-dx': `${to.x - from.x}px`,
    '--shot-dy': `${to.y - from.y}px`,
    '--shot-angle': `${Math.atan2(to.y - from.y, to.x - from.x)}rad`,
    animationDelay: `${delayMs}ms`,
  }) as CSSProperties;

// --- SUBCOMPONENTS ---
/** A wooden arrow with a steel head, pointing right (its tip at 100%). */
const Arrow = ({ demon = false }: { demon?: boolean }) => (
  <svg
    viewBox="0 0 40 8"
    className="h-2.5 w-10 -translate-x-full -translate-y-1/2 [transform-origin:100%_50%] [rotate:var(--shot-angle)]"
    aria-hidden="true"
  >
    {demon ? <g className="projectile-arrow-shaft" stroke="#b18574" strokeWidth=".45">
      <path d="M0 4h32" stroke="#16131a" strokeWidth="2.8" />
      <path d="M40 4 29 0v8Z M1 0h7l4 4-4 4H1l4-4Z" fill="#17131b" />
    </g> : <g className="projectile-arrow-shaft">
      <path d="M2 4h30" stroke="#5a3a22" strokeWidth="2" />
      <path d="M40 4 31 0.5v7z" fill="#d8d2d8" />
      <path d="M0 0.5h6l3 3.5H3zM0 7.5h6l3-3.5H3z" fill="#e8e0c8" />
    </g>}
  </svg>
);

/** A magic bolt: a bright core with a fading trail in its colours. */
const Bolt = ({ element }: { element?: MagicElement | undefined }) => {
  const { energy, core } = element ? ELEMENT_LOOK[element] : ARCANE_BOLT;
  return (
    <svg
      viewBox="0 0 76 26"
      aria-hidden="true"
      className="h-6 w-[70px] -translate-x-full -translate-y-1/2 [transform-origin:100%_50%] [rotate:var(--shot-angle)]"
    >
      <path
        fill={energy}
        opacity=".4"
        d="M0 19Q18 4 39 11T65 6Q71 8 76 13Q65 25 44 17T0 19Z"
      />
      <path
        fill={energy}
        d="M7 22C29 3 39 16 49 12S64 3 76 13C64 21 56 20 46 16S24 11 7 22Z"
      />
      <path fill={core} d="M28 8Q43 16 54 11T75 13Q65 17 55 15T28 8Z" />
      <path
        fill={energy}
        opacity=".8"
        d="M9 7Q24 2 35 8Q23 5 9 7ZM37 22Q48 18 56 21Q45 20 37 22Z"
      />
    </svg>
  );
};


/** A jagged gold bolt, pointing right like the other projectile shapes. */
const Lightning = () => (
  <svg viewBox="0 0 92 32" aria-hidden="true"
    className="h-8 w-[92px] -translate-x-full -translate-y-1/2 [transform-origin:100%_50%] [rotate:var(--shot-angle)]">
    <path d="M4 23L31 9 37 18 57 6 60 16 91 16 64 25 58 20 35 30 29 21Z" fill="#eca91c" />
    <path d="M19 21L31 14 36 22 58 11 61 19 89 16 63 22 58 17 36 27 30 19Z" fill="#fff8cd" />
    <path d="M31 10L27 3M55 21L49 31M65 16L74 7" stroke="#ffdc54" strokeWidth="2" fill="none" />
  </svg>
);

/** The Taxiarch's long, gold-edged spear; the point leads the flight. */
const Spear = () => <svg viewBox="0 0 100 16" aria-hidden="true"
  className="h-4 w-[100px] -translate-x-full -translate-y-1/2 [transform-origin:100%_50%] [rotate:var(--shot-angle)]">
  <path d="M1 8h80" stroke="var(--color-accent)" strokeWidth="3" />
  <path d="M100 8 75 0l4 8-4 8Z" fill="var(--color-accent-hover)" />
  <path d="M99 8H79L76 1Z" fill="var(--color-ink)" />
</svg>;


const RegionalMissile = ({ kind }: { kind: 'quarrel' | 'musket' | 'throw' }) => (
  <svg viewBox="0 0 40 10" aria-hidden="true"
    className="h-2.5 w-10 -translate-x-full -translate-y-1/2 [transform-origin:100%_50%] [rotate:var(--shot-angle)]">
    {kind === 'quarrel' ? <path d="M2 2L9 4H29V1L40 5L29 9V6H9L2 8Z" fill="#cad8de"/>
      : kind === 'musket' ? <><path d="M1 5L35 2V8Z" fill="#d19a59" opacity=".67"/><circle cx="36" cy="5" r="3.5" fill="#fff2cc"/></>
        : <path d="M5 5L12 3L18 4L21 1H28L40 5L28 9H21L18 6L12 7Z" fill="#d7e6ec"/>}
  </svg>
);

const CannonShot = ({ pellet }: { pellet: boolean }) => (
  <svg viewBox="0 0 38 14" aria-hidden="true"
    className="h-3.5 w-[38px] -translate-x-full -translate-y-1/2 [transform-origin:100%_50%] [rotate:var(--shot-angle)]">
    <path d={pellet ? 'M7 7 31 4v6Z' : 'M0 7 27 2v10Z'} fill="#fee0a0" opacity={pellet ? .58 : .5}/>
    <circle cx={pellet ? 33 : 31} cy="7" r={pellet ? '2.65' : '6'} fill={pellet ? '#ffe1a0' : '#282527'} stroke="#f6ac60" strokeWidth={pellet ? '.7' : '1'}/>
  </svg>
);

/** From this much Hex the banshee is dark enough that its face glows red. */
const DARK_BANSHEE_STACKS = 14;

/**
 * BANSHEE LOOKS: each curse sends its own spirit (head at the right, the
 * end that leads). Hex keeps its strength ramp; the rest wear their
 * status colour. Shapes:
 * hex: hooded wail; vex: horned imp; disrupt: jagged static wraith;
 * enfeeble: hunched, drooping husk; weaken: thin fading streak;
 * malaise: a sickly cloud of puffs.
 */
/** How far (in Hex stacks) a banshee's colour may drift from its strength. */
const HEX_INK_JITTER = 14;

/**
 * HEX BANSHEE LOOKS: the hooded wail, a skull-headed spirit with one long
 * tail, a shredded two-tailed wraith, and a screamer reaching forward.
 */
const HEX_BANSHEE_LOOKS: readonly { ink?: string; body: string; extra?: string }[] = [
  { body: 'M59 15C59 6 52 2 46 3 40 4 36 8 32 9 22 11 12 6 1 7 10 10 16 12 22 13 14 15 6 18 2 22 12 20 20 18 28 19 22 21 14 26 10 29 20 27 30 22 37 23 42 26 47 27 52 25 57 22 59 19 59 15Z' },
  { body: 'M59 14C59 7 54 3 49 3 44 3 40 7 39 11 30 13 18 15 0 16 18 17 30 18 39 19 40 23 44 26 49 26 54 26 59 21 59 14Z' },
  { body: 'M59 15C59 7 53 3 47 4 41 5 37 9 31 10L24 5 22 10 14 6 13 11 3 9 9 14 0 16 9 18 3 23 13 20 14 25 22 21 24 26 31 21C37 22 41 26 47 26 53 27 59 22 59 15Z' },
  { body: 'M59 15C59 7 53 3 47 4 42 5 39 9 36 12 28 12 20 9 6 8 18 12 26 13 32 15 26 17 18 18 6 22 20 21 28 18 36 18 39 21 42 25 47 26 53 27 59 23 59 15Z',
    extra: 'M44 9Q50 0 60 2Q52 4 47 10ZM44 21Q50 30 60 28Q52 26 47 20Z' },
];

const BANSHEE_LOOKS: Record<BansheeCurse, { ink?: string; body: string; extra?: string }> = {
  hex: { body: 'M59 15C59 6 52 2 46 3 40 4 36 8 32 9 22 11 12 6 1 7 10 10 16 12 22 13 14 15 6 18 2 22 12 20 20 18 28 19 22 21 14 26 10 29 20 27 30 22 37 23 42 26 47 27 52 25 57 22 59 19 59 15Z' },
  vex: { ink: '#d24fb3',
    body: 'M59 16C59 9 54 6 48 6 42 6 37 11 30 12 20 13 10 10 1 12 10 15 20 16 26 17 18 19 8 23 2 27 14 25 26 21 34 22 40 25 46 26 52 25 57 22 59 19 59 16Z',
    extra: 'M46 7Q42 1 37 1Q42 4 44 8ZM55 7Q58 1 60 1Q57 5 57 9Z' },
  disrupt: { ink: '#8f5bff',
    body: 'M59 15 56 5 48 4 42 8 36 6 30 11 22 7 16 12 8 9 1 14 9 16 3 21 13 20 9 26 19 22 25 25 31 20 38 24 44 22 49 27 55 23Z' },
  enfeeble: { ink: '#b59a5a',
    body: 'M58 16C58 9 52 6 47 7 42 8 38 12 33 14 24 18 14 24 2 29 14 27 24 23 30 22 36 23 42 26 48 26 54 24 58 20 58 16Z',
    extra: 'M40 25Q38 29 34 29Q37 27 38 24Z' },
  weaken: { ink: '#8fa3c8',
    body: 'M59 15C59 10 55 8 51 8 46 8 40 12 30 14 20 15 10 15 0 15 10 16 20 17 30 17 40 18 46 22 51 22 55 22 59 20 59 15Z' },
  malaise: { ink: '#8fae3a',
    body: 'M59 15A8 8 0 0 0 44 11 6 6 0 0 0 33 13 5 5 0 0 0 23 15 4 4 0 0 0 14 17 3 3 0 0 0 7 18 3 3 0 0 0 9 22 4 4 0 0 0 17 23 5 5 0 0 0 27 23 6 6 0 0 0 38 23 8 8 0 0 0 59 15Z' },
};

/** A curse's banshee: its own shape and colour, translucent, head leading. */
const CurseBanshee = ({ curse, sent, id, durationMs = HEX_SHOT_FLIGHT_MS, routed = false, grow = false, depth = 1, ghost = 0, ghosts = 0 }: {
  curse: BansheeCurse; sent: number; id: number; durationMs?: number | undefined;
  /** Its flight already curves and turns (offset-path), so skip the sideways swing. */
  routed?: boolean;
  grow?: boolean;
  depth?: number;
  /** 0 for the banshee itself; 1..ghosts for its afterimages, each older one smaller and fainter. */
  ghost?: number;
  ghosts?: number;
}) => {
  // Per-banshee gradient ids: each one has its own colour.
  const fade = useId();
  // Hex banshees come in several looks (stable per banshee); other curses keep theirs.
  const look = curse === 'hex' ? HEX_BANSHEE_LOOKS[Math.floor(seeded(id, 31) * HEX_BANSHEE_LOOKS.length)]! : BANSHEE_LOOKS[curse];
  // Hex colour follows how much it carries, nudged per banshee so a swarm
  // mixes purple, red and black (BANSHEE_RAMP in hexVolley).
  const inkLevel = Math.max(0, sent + (seeded(id, 21) - 0.5) * HEX_INK_JITTER);
  const ink = look.ink ?? bansheeInkOf(inkLevel);
  // SIZE AND TRAIL grow with how much curse it carries; the trail extends
  // the drawing to the left (behind the head), so the head stays the anchor.
  // Each banshee also gets its own size nudge (0.8x to 1.3x), so a swarm never looks cloned.
  const scale = bansheeScaleOf(sent) * (0.8 + seeded(id, 5) * 0.5);
  const path = routed ? { style: 'routed', swing: 0 } : bansheePathOf(id);
  // AFTERIMAGE: an older copy is smaller and fainter, like a cursor's ghost trail.
  const age = ghost / (ghosts + 1);
  const unitPx = 1.5 * scale * (1 - age * 0.55);
  return (
  // PATH: the wrapper turns along the flight, then swings sideways (a curve
  // or a zigzag) while the outer layer carries it straight to the target.
  <span className="banshee-path" data-banshee-path={path.style}
    // Each banshee is its own depth of ghost: 60% to 100% opaque.
    data-ghost={ghost > 0 || undefined}
    style={{ '--banshee-swing': `${path.swing}px`, animationDuration: durationMs + 'ms', opacity: (0.6 + seeded(id, 7) * 0.4) * (ghost ? 0.5 * (1 - age) : 1) } as CSSProperties}>
  <svg viewBox="0 0 60 30" aria-hidden="true" data-curse={curse}
    style={{ '--banshee-ink': ink, '--banshee-depth': depth, width: 60 * unitPx, height: 30 * unitPx, animationDuration: durationMs + 'ms' } as CSSProperties}
    data-grow={grow || undefined}
    data-emerge={routed && !grow || undefined}
    className="hex-banshee-shot -translate-x-full -translate-y-1/2 [transform-origin:100%_50%]">
    <defs>
      <linearGradient id={fade} x1="0" x2="1">
        <stop offset="0" stopColor={ink} stopOpacity="0" />
        <stop offset=".6" stopColor={ink} stopOpacity=".75" />
        <stop offset="1" stopColor={`color-mix(in srgb, ${ink} 55%, white)`} stopOpacity=".95" />
      </linearGradient>
    </defs>
    {/* BODY: the curse's spirit, streaming into wisps behind it */}
    <path fill={`url(#${fade})`} d={look.body} />
    {look.extra && !ghost && <path fill={ink} opacity=".85" d={look.extra} />}
    {/* FACE: hollow eyes and a wailing mouth; a near-black Hex banshee's glow red */}
    {!ghost && <g fill={curse === 'hex' && inkLevel >= DARK_BANSHEE_STACKS ? '#ff3b4f' : '#1a0326'} opacity=".85">
      <ellipse cx="49" cy="11" rx="1.6" ry="2.3" />
      <ellipse cx="54.5" cy="11.5" rx="1.4" ry="2.1" />
      <ellipse cx="52" cy="18.5" rx="1.8" ry="3" />
    </g>}
  </svg>
  </span>
  );
};

/**
 * A shoving Hex card's pressure wave: three purple arcs bowed toward
 * the target, swelling as they roll (projectile.css).
 */
const HexWave = () => (
  <svg viewBox="0 0 40 60" aria-hidden="true"
    className="hex-wave-shot h-[60px] w-10 -translate-x-full -translate-y-1/2 [transform-origin:100%_50%] [rotate:var(--shot-angle)]">
    <g fill="none" strokeLinecap="round">
      <path d="M36 4Q50 30 36 56" stroke="#e3c6ff" strokeWidth="3.5" />
      <path d="M24 10Q35 30 24 50" stroke="#a463e8" strokeWidth="3" opacity=".8" />
      <path d="M12 16Q20 30 12 44" stroke="#7b2fc0" strokeWidth="2.5" opacity=".55" />
    </g>
  </svg>
);

/** Flight style, stretched for the shots that fly slower than the default 220 ms. */
const styleOf = (flight: ProjectileFlight): CSSProperties => {
  // ROUTED: pinned at the screen origin and carried along its path (offset-path coordinates are screen px).
  if (flight.route) return { left: 0, top: 0, offsetPath: `path("${flight.route}")`, animationDelay: `${flight.delayMs}ms`, animationDuration: `${flight.durationMs ?? HEX_SHOT_FLIGHT_MS}ms` };
  const duration = flight.durationMs ?? (flight.kind === 'demonArrow' ? DEMON_ARROW_FALL_MS : flight.kind === 'hex' ? HEX_SHOT_FLIGHT_MS : flight.kind === 'hexWave' ? HEX_WAVE_FLIGHT_MS : undefined);
  return duration ? { ...flightStyle(flight), animationDuration: duration + 'ms' } : flightStyle(flight);
};

// --- HEX FLIGHT ---
/**
 * A banshee and its afterimage trail (Sam: "that mouse effect"): fading
 * copies fly the same route a beat behind, so the tail follows every curve
 * exactly and reads as wisps, not a solid stick. Stronger curses leave
 * more copies. Each copy is spaced by a share of the flight time.
 */
const HexFlight = ({ flight, className }: { flight: ProjectileFlight; className: string }) => {
  const ghosts = bansheeGhostsOf(flight.curseSent ?? 2);
  const lagMs = (flight.durationMs ?? HEX_SHOT_FLIGHT_MS) * BANSHEE_GHOST_LAG;
  return (
    <>
      {Array.from({ length: ghosts + 1 }, (_, i) => ghosts - i).map((ghost) => {
        const copy = { ...flight, delayMs: flight.delayMs + ghost * lagMs };
        return (
          <div key={ghost} className={`absolute ${flight.route ? 'animate-routed-shot' : className}`} data-projectile-kind={ghost ? undefined : flight.kind} style={styleOf(copy)}>
            <CurseBanshee id={flight.id} durationMs={flight.durationMs} routed={!!flight.route} grow={!!flight.grow} depth={flight.depth ?? 1}
              curse={flight.curse ?? 'hex'} sent={flight.curseSent ?? 2} ghost={ghost} ghosts={ghosts} />
          </div>
        );
      })}
    </>
  );
};

// --- COMPONENT ---
/** Renders one shot in flight (place it on a fixed, full-screen layer). */
export const Projectile = ({
  flight,
  className = 'animate-hero-shot',
}: {
  flight: ProjectileFlight;
  /** The flight animation (its length is the flight time). */
  className?: string;
}) => flight.kind === 'hexLightning' ? (
  <ReapLightning from={flight.from} to={flight.to} delayMs={flight.delayMs} />
) : flight.kind === 'hex' ? (
  <HexFlight flight={flight} className={className} />
) : flight.kind === 'fireball' ? (
  <FallingFireball x={flight.to.x} y={flight.to.y} duration={FIREBALL_FALL_MS} delay={flight.delayMs} power={flight.firePower ?? 0} compact={!!flight.compactFire} />
) : (
  <div
    className={`absolute ${flight.route ? 'animate-routed-shot' : className} ${flight.kind === 'bolt' ? 'magic-flight' : ''}`}
    data-projectile-kind={flight.kind}
    data-front-on-release={flight.frontOnRelease || undefined}
    style={styleOf(flight)}
  >
    {!flight.enemyLook && (flight.kind === 'arrow' || flight.kind === 'spear') && <CombatFx kind="projectile-speed" delayMs={flight.delayMs} />}
    {!flight.enemyLook && flight.kind === 'arrow' && <span aria-hidden="true" className="projectile-arrow-smear" />}
    {flight.enemyLook ? <EnemyProjectileSprite look={flight.enemyLook} /> : flight.kind === 'hexWave' ? <HexWave /> : flight.kind === 'arrow' || flight.kind === 'demonArrow' ? <Arrow demon={flight.kind === 'demonArrow'} /> : flight.kind === 'lightning' ? <Lightning /> : flight.kind === 'spear' ? <Spear /> : flight.kind === 'cannonball' || flight.kind === 'grapeshot' ? <CannonShot pellet={flight.kind === 'grapeshot'} /> : flight.kind === 'quarrel' || flight.kind === 'musket' || flight.kind === 'throw' ? <RegionalMissile kind={flight.kind} /> : <Bolt element={flight.element} />}
  </div>
);
