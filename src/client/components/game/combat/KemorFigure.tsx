import { useEffect, useId, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react';
import { createPortal, preload } from 'react-dom';
import { playSound } from '../../../lib/gameAudio';
import { KEMOR_ASHFALL_LAND_MS, KEMOR_DEMON_BARRIER, KEMOR_INTRO_POSE, KEMOR_MOVES, RUTHLESS_SUN, RUTHLESS_SUN_FLIGHT_MS, RUTHLESS_SUN_REVEAL_MS, RUTHLESS_SUN_THROW_POSE_MS, ruthlessSunThrowMs, type KemorIdleStance, type RuthlessSunPhase, type RuthlessSunPower } from '../../../../shared/game/kemor';
import idle from '../../../assets/heroes/kemor/idle.webp';
import defeat from '../../../assets/heroes/kemor/kemor-defeat.webp';
import battleReady from '../../../assets/heroes/kemor/battle-stance.webp';
import armsCrossed from '../../../assets/heroes/kemor/arms-crossed.webp';
import hover from '../../../assets/heroes/kemor/hover-idle.webp';
import left from '../../../assets/heroes/kemor/wing-left.webp';
import right from '../../../assets/heroes/kemor/wing-right.webp';
import claw from '../../../assets/heroes/kemor/claw-swipe.webp';
import point from '../../../assets/heroes/kemor/kemor-point-up-inbetweens.webp';
import kick from '../../../assets/heroes/kemor/kick.webp';
import landing from '../../../assets/heroes/kemor/ashfall-charge.webp';
import palm from '../../../assets/heroes/kemor/palm.webp';
import sunCharge from '../../../assets/heroes/kemor/ruthless-sun-charge.webp';
import sunWhite from '../../../assets/heroes/kemor/ruthless-sun-white.webp';
import sunOrange from '../../../assets/heroes/kemor/ruthless-sun-orange.webp';
import sunRed from '../../../assets/heroes/kemor/ruthless-sun-red.webp';
import sunThrow from '../../../assets/heroes/kemor/ruthless-sun-throw.webp';
import './sin-boss-motion.css';
import './kemor.css';

const SUN_ART = [sunWhite, sunOrange, sunRed] as const;

const wardCellsOf = (radius: number) => Array.from({ length: 9 }, (_, col) => Array.from({ length: 11 }, (_, row) => {
  const x = radius * 1.5 * (col - 4);
  const span = radius * Math.sqrt(3);
  const y = span * (row - 5) + (col % 2) * span / 2;
  const points = Array.from({ length: 6 }, (_, i) => {
    const angle = i * Math.PI / 3;
    return (x + radius * Math.cos(angle)).toFixed(1) + ',' + (y + radius * Math.sin(angle)).toFixed(1);
  }).join(' ');
  return { x, y, points, visible: (x / 78) ** 2 + (y / 101) ** 2 <= 1 };
})).flat().filter(cell => cell.visible);
// Fewer, larger cells are readable on distant units such as Leo.
const WARD_CELLS = wardCellsOf(12);
const BLUE_WARD_CELLS = wardCellsOf(18);
const WARD_IMPACTS = [[-40, -17], [35, -30], [0, 42], [22, 4]] as const;

export function KemorHexShield({ stacks, blocks, tone }: { stacks: number; blocks: number; tone?: 'blue' }) {
  const [previous, setPrevious] = useState(blocks);
  const [pulse, setPulse] = useState(0);
  if (blocks !== previous) {
    setPrevious(blocks);
    setPulse(blocks > previous ? pulse + blocks - previous : 0);
  }
  if (stacks <= 0 && pulse === 0) return null;
  const cells = tone === 'blue' ? BLUE_WARD_CELLS : WARD_CELLS;
  const [x, y] = WARD_IMPACTS[Math.max(0, pulse - 1) % WARD_IMPACTS.length]!;
  return <svg className="kemor-sun-ward" data-ward-tone={tone} viewBox="-90 -115 180 230" data-ward-held={stacks > 0 || undefined} aria-hidden="true">
    {stacks > 0 && <g className="kemor-ward-base">{cells.map(cell =>
      <polygon key={cell.points} points={cell.points} />)}</g>}
    {pulse > 0 && <g className="kemor-ward-impact" key={pulse}>{cells.filter(cell => Math.hypot(cell.x - x, cell.y - y) < 35).map(cell =>
      <polygon key={cell.points} points={cell.points} />)}</g>}
  </svg>;
}


const PALM_CAST_TRACK = { image: palm, beats: [0, 65, 130, 215, 355, 450] };

// In-between cels follow the painted poses; the long gap is the deliberate point-up hold.
const POINT_UP_BEATS = [0, 19, 37, 56, 74, 101, 128, 155, 182, 210, 237, 265, 292,
  945, 975, 1005, 1035, 1068, 1100, 1133, 1165];

const TRACKS = new Map<string, { image: string; beats: readonly number[]; cells?: number; frameHeight?: number }>([
  [KEMOR_MOVES.swipe, { image: claw, beats: [0, 76, 146, 241], cells: 4, frameHeight: 576 }],
  [KEMOR_INTRO_POSE, { image: point, beats: POINT_UP_BEATS }],
  [KEMOR_MOVES.kick, { image: kick, beats: [0, 75, 150, 220, 350, 455], frameHeight: 576 }],
  [KEMOR_MOVES.land, { image: landing, beats: [0, 71, 156, KEMOR_ASHFALL_LAND_MS], cells: 4, frameHeight: 576 }],
  [KEMOR_MOVES.palm, PALM_CAST_TRACK],
  [KEMOR_DEMON_BARRIER, PALM_CAST_TRACK],
]);

const media = () => typeof window === 'undefined' ? undefined : window.matchMedia('(prefers-reduced-motion: reduce)');
const subscribe = (notify: () => void) => {
  const query = media();
  query?.addEventListener('change', notify);
  return () => query?.removeEventListener('change', notify);
};
const read = () => media()?.matches ?? false;

const fullSunReveal = (launching: boolean, power: RuthlessSunPower): CSSProperties | undefined =>
  launching ? {
    '--kemor-sun-reveal': (power === 3 ? RUTHLESS_SUN_REVEAL_MS : 0) + 'ms',
    '--kemor-sun-throw-pose': RUTHLESS_SUN_THROW_POSE_MS + 'ms',
  } as CSSProperties : undefined;

/** Frame-by-frame attacks are separate from the continuously flapping wing rig. */
export function KemorFigure({ move, stance, sun, launching = false }: {
  move?: string | undefined; stance?: KemorIdleStance | undefined;
  sun?: { phase: RuthlessSunPhase; ward: number; power?: RuthlessSunPower | undefined } | undefined; launching?: boolean;
}) {
  const sunImpact = move === RUTHLESS_SUN && sun?.phase === 3;
  const sunHeld = sun?.phase === 1 || sun?.phase === 2;
  const sunPose = sunHeld || launching || sunImpact;
  const wingPose = move === KEMOR_MOVES.soar ? 'charge' : move && TRACKS.has(move) && move !== KEMOR_INTRO_POSE ? 'strike' : 'idle';


  const fireId = 'kemor-fire-' + useId();
  const airFireId = fireId + '-air';
  const sunBodyClip = fireId + '-sun-body';
  const idleArt = stance === 'battleReady' ? battleReady : stance === 'armsCrossed' ? armsCrossed : idle;
  const reduced = useSyncExternalStore(subscribe, read, () => false);
  const track = move ? TRACKS.get(move) : undefined;
  const [pose, setPose] = useState<{ move: string; i: number }>();
  const [failed, setFailed] = useState<string>();
  useEffect(() => {
    if (reduced || !track || !move) return;
    const queue = track.beats.map((ms, i) => window.setTimeout(() => setPose({ move, i }), ms));
    return () => queue.forEach(id => window.clearTimeout(id));
  }, [move, reduced, track]);

  const showPose = !reduced && !!track && failed !== track.image;
  const i = pose?.move === move ? pose?.i ?? 0 : 0;
  const intro = move === KEMOR_INTRO_POSE;
  const pointCel = (i % 5) * 512 + ' ' + Math.floor(i / 5) * 548 + ' 512 548';
  if (!reduced) {
    preload(point, { as: "image" });
    preload(claw, { as: "image" });
    preload(landing, { as: "image" });
    preload(kick, { as: "image" });
  }
  preload(defeat, { as: "image" });
  for (const src of SUN_ART) preload(src, { as: "image" });
  // The same interpolated lift that moves the sprite controls which art is visible.
  // During takeoff, entrance and landing, the airborne rig takes priority over attack cels.
  const sprite = (src: string, width: number, height: number, onError?: () => void, flame = fireId) => <>
    <image href={src} width={width} height={height} onError={onError} />
    {!reduced && <image className="kemor-figure__living-flame" href={src} width={width} height={height} filter={'url(#' + flame + ')'} />}
  </>;
  return <div data-kemor-figure data-kemor-sun-pose={sunPose || undefined} data-kemor-authored-pose={showPose && (intro || move === KEMOR_MOVES.land || move === KEMOR_MOVES.swipe) ? '' : undefined} className="kemor-figure" aria-hidden="true">
    {!reduced && <svg className="absolute size-0" aria-hidden="true"><defs>
      <filter id={fireId} x="-12%" y="-12%" width="124%" height="124%" colorInterpolationFilters="sRGB">
        {/* Isolate the bright orange/yellow paint. Preserve the approved dark body and wings. */}
        <feColorMatrix in="SourceGraphic" result="yellow" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  1.3 2.8 -.35 0 -2.05" />
        <feComposite in="yellow" in2="SourceAlpha" operator="in" result="flame" />
        <feTurbulence type="fractalNoise" baseFrequency=".038 .016" numOctaves="2" seed="9" result="noise" />
        <feOffset in="noise" dy="0" result="flow">
          <animate attributeName="dy" values="0;-36;-68;0" dur="1.38s" repeatCount="indefinite" />
        </feOffset>
        <feDisplacementMap in="flame" in2="flow" scale="32" xChannelSelector="R" yChannelSelector="G" />
      </filter>
      {/* Keep the airborne flame mask static so the browser needn't repaint a noise filter each frame. */}
      <filter id={airFireId} x="0%" y="0%" width="33.3334%" height="100%" colorInterpolationFilters="sRGB">
        <feColorMatrix in="SourceGraphic" result="yellow" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  1.3 2.8 -.35 0 -2.05" />
        <feComposite in="yellow" in2="SourceAlpha" operator="in" />
      </filter>
    </defs></svg>}
    <svg className="kemor-figure__part kemor-figure__air" data-kemor-wingbeat data-wing-pose={wingPose} viewBox="0 0 1024 1495">
      <image className="kemor-figure__wing kemor-figure__wing--left" href={left} width="1024" height="1536" />
      <image className="kemor-figure__wing kemor-figure__wing--right" href={right} width="1024" height="1536" />
      <svg width="1024" height="1495" viewBox="0 0 1024 1495" overflow="hidden">
        {/* The first painted flight pose stays aligned to the moving wing hinges. */}
        {sprite(hover, 3072, 1536, undefined, airFireId)}
      </svg>
    </svg>
    {showPose
      ? intro
        ? <svg className="kemor-figure__part kemor-figure__ground" data-kemor-pose={i} data-kemor-move={move} viewBox="0 0 512 548">
            {i === 0 || i === POINT_UP_BEATS.length - 1
              ? <svg x="68" width="376" height="548" viewBox="0 0 1024 1495" overflow="hidden">
                  {sprite(idleArt, 1024, 1536)}
                </svg>
              : <svg viewBox={pointCel} width="512" height="548" overflow="hidden">
                  <image href={point} width="2560" height="2740" onError={() => setFailed(point)} />
                </svg>}
          </svg>
        : <svg className="kemor-figure__part kemor-figure__ground" data-kemor-pose={i} data-kemor-move={move}
          data-kemor-palm={track === PALM_CAST_TRACK || undefined}
          data-kemor-claw={move === KEMOR_MOVES.swipe || undefined}
          data-kemor-full-cel={track.frameHeight === 576 || undefined}
          viewBox={track === PALM_CAST_TRACK ? '0 53 512 499' : '0 0 512 ' + (track.frameHeight ?? 548)}>
            {/* Paint one clipped cel with its baked-in flame, never a filtered copy of the full atlas. */}
            <svg width="512" height="576" viewBox={i * 512 + ' 0 512 576'} overflow="hidden">
              <image href={track.image} width={(track.cells ?? 6) * 512} height="576" onError={() => setFailed(track.image)} />
            </svg>
          </svg>
      : <svg className="kemor-figure__part kemor-figure__ground" data-kemor-stance={stance} viewBox="0 0 1024 1495">
          {sprite(idleArt, 1024, 1536)}
        </svg>}
    {sunPose && <div className="kemor-sun-rig" data-launch={launching || undefined} style={fullSunReveal(launching, sun?.power ?? 3)}>
      <svg className="kemor-sun-pose kemor-sun-pose--charge" viewBox="0 0 768 1152" preserveAspectRatio="none" aria-hidden="true">
        <defs><clipPath id={sunBodyClip}>
          <path d="M230 307 Q236 235 330 207 Q398 183 468 224 Q510 246 541 285 L546 168 H597 L622 223 L618 349 Q604 396 571 438 L535 485 L515 536 Q525 552 530 579 Q501 620 481 646 L544 1120 H75 V700 L105 681 L154 632 L184 568 L219 531 L217 467 Q244 447 282 435 Q240 411 230 355Z" />
        </clipPath></defs>
        {/* Keep the painted hand-up pose and animate its wings independently. */}
        <g transform="translate(34 175) scale(.9)">
          <image className="kemor-figure__wing kemor-figure__wing--left" href={left} width="768" height="1152" />
          <image className="kemor-figure__wing kemor-figure__wing--right" href={right} width="768" height="1152" />
        </g>
        <image href={sunCharge} width="768" height="1152" clipPath={'url(#' + sunBodyClip + ')'} />
      </svg>
      <img className="kemor-sun-pose kemor-sun-pose--throw" src={sunThrow} alt="" data-released={sunImpact || undefined} />
    </div>}
  </div>;
}

export function KemorFlightStreaks({ move }: { move: string | undefined }) {
  const reduced = useSyncExternalStore(subscribe, read, () => false);
  if (reduced || (move !== KEMOR_MOVES.land && move !== KEMOR_MOVES.soar)) return null;
  return <div key={move} className="kemor-flight-streaks" data-direction={move === KEMOR_MOVES.land ? "dive" : "rise"} aria-hidden="true">
    <i/><i/><i/><i/>
    {move === KEMOR_MOVES.land && <span className="kemor-ashfall-pressure" style={{ animationDelay: KEMOR_ASHFALL_LAND_MS + "ms" }} />}
  </div>;
}

const SUN_FLARES = [12, 157, 247, 84, 307, 197, 333, 51, 274, 128, 213, 352] as const;

const SUN_FILAMENTS = [
  "M-13 3l2-2 4-.7 1-3 4 .5 2-3 2.5 1.2 2-1 2 3.3 3 .6 2.2 3 M-2-3l-1.2-2.8 2.3-2.4-.8-2.1 M6.7-2l3-2 3 .3",
  "M-11 2l1.5-3 2-.3 1.8-2.8 3.2.8 2.4-2 2.3 1.4 2-2.4 2.5 3 2.3 1.1 1.5 2.7 M-5.7-4.1l-.5-3.1-2-1.3 M4.2-6.1l1.4-2.7 2.9-.2",
  "M-12 3l2.4-2.5 2.3-.2 1.3-3.2 2 .1 1.8-3.3 3.3 1.7 2.1-.4 2.1 2.9 2.3-.2 3.1 3.7 M-6-3l-2.5-2.5 1-2.8 M3.8-4.7l-.2-2.2 2.2-1.8",
] as const;

function RuthlessSunPlasma({ stage }: { stage: 1 | 2 | 3 }) {
  return <>
    <span className="kemor-sun-bloom" />
    <svg className="kemor-sun-plasma" viewBox="0 0 100 100">
      {SUN_FLARES.slice(0, stage === 1 ? 2 : stage === 2 ? 7 : 12).map((angle, i) => (
        <g key={angle} transform={'translate(50 50) rotate(' + angle + ') translate(0 -38)'}>
          <g className="kemor-sun-flare" style={{ animationDelay: (-i * .23) + 's' }}>
            <path className="kemor-sun-filament" d={SUN_FILAMENTS[i % SUN_FILAMENTS.length]} />
          </g>
        </g>
      ))}
    </svg>
    {stage === 3 && <span className="kemor-sun-pressure" />}
  </>;
}

function RuthlessSunArtwork({ size }: { size: RuthlessSunPower }) {
  return (
  <div className="kemor-sun-surface">
  <RuthlessSunPlasma stage={size} />
  <div className="kemor-sun-rotor">
  {SUN_ART.map((src, i) => (
    <img key={src} className="kemor-sun-art" src={src} alt="" data-tone={i + 1} data-visible={size === i + 1 || undefined}/>
  ))}
  </div>

  </div>
  );
}

/** Separately rendered so Burn hugs the painted silhouette, not the orb. */
export function KemorSunEffect({ phase, move, launching, releasePower }: {
  phase: RuthlessSunPhase; move?: string | undefined; launching: boolean; releasePower?: RuthlessSunPower;
}) {
  const orb = useRef<HTMLDivElement>(null);
  const [flight, setFlight] = useState<CSSProperties>();
  const reducedMotion = useSyncExternalStore(subscribe, read, () => false);
  const power = releasePower ?? 3;
  useEffect(() => {
    if (!launching || reducedMotion) return;
    const release = window.setTimeout(() => {
      const bounds = orb.current?.getBoundingClientRect();
      if (!bounds || !bounds.width) return;
      const x = bounds.x + bounds.width / 2;
      const y = bounds.y + bounds.height / 2;
      setFlight({
        '--sun-x': x + 'px',
        '--sun-y': y + 'px',
        '--sun-dx': (window.innerWidth / 2 - x) + 'px',
        '--sun-dy': (window.innerHeight / 2 - y) + 'px',
        '--sun-diameter': bounds.width + 'px',
        '--sun-growth': Math.max(1.8, window.innerWidth * [0, .65, .95, 1.35][power]! / bounds.width),
        '--sun-white': [.0, .72, .85, .96][power],
        '--sun-flight': RUTHLESS_SUN_FLIGHT_MS + 'ms',
      } as CSSProperties);
    }, ruthlessSunThrowMs(power));
    return () => window.clearTimeout(release);
  }, [launching, power, reducedMotion]);
  if (phase === 4 && !launching) return null;
  const size = launching ? power : (phase === 1 || phase === 2) ? releasePower ?? phase : undefined;
  const impact = phase === 3 && move === RUTHLESS_SUN;
  return <div className="kemor-sun-rig" data-launch={launching || undefined} style={fullSunReveal(launching, releasePower ?? 3)}>
    {size && <div ref={orb} aria-hidden="true" className="kemor-sun-orb" data-size={size} data-in-flight={launching && !!flight || undefined}>
      <RuthlessSunArtwork size={size} />
    </div>}
    {launching && flight && !reducedMotion && createPortal(
      <div className="kemor-sun-screen" style={flight} aria-hidden="true">
        <div className="kemor-sun-projectile"><RuthlessSunArtwork size={power} /></div>
        <div className="kemor-sun-whiteout" />
      </div>,
      document.body,
    )}
    {impact && <div className="kemor-sun-impact" />}
  </div>;
}

const DEFEAT_RIFT_MS = 1040;
const AIR_DEFEAT = [[1, 245], [3, 445], [4, 680], [5, DEFEAT_RIFT_MS]] as const;
const GROUND_DEFEAT = [[3, 185], [4, 450], [5, DEFEAT_RIFT_MS]] as const;
export function KemorDefeat({ height }: { height: "air" | "hover" | "ground" }) {
  const reduced = useSyncExternalStore(subscribe, read, () => false);
  const sky = height !== "ground";
  const [cel, setCel] = useState(sky ? 0 : 2);
  useEffect(() => {
    if (reduced) return;
    const ids = (sky ? AIR_DEFEAT : GROUND_DEFEAT).map(([frame, ms]) => window.setTimeout(() => setCel(frame), ms));
    return () => ids.forEach(id => window.clearTimeout(id));
  }, [sky, reduced]);
  useEffect(() => {
    const cue = window.setTimeout(() => playSound('kemorDefeatTeleport', 1, .88),
      reduced ? 0 : DEFEAT_RIFT_MS);
    return () => window.clearTimeout(cue);
  }, [reduced]);
  return <div className="kemor-defeat" data-kemor-defeat={height}
    style={{ '--defeat-rift-at': DEFEAT_RIFT_MS + 'ms' } as CSSProperties}>
    <span className="kemor-defeat__rift" />
    <span className="kemor-defeat__shock-ring" />
    <span className="kemor-defeat__rift-edge" />
    <svg className="kemor-defeat__sparks" viewBox="-100 -100 200 200" aria-hidden="true">
      <path d="M0-20l-19-26 4-12-13-22M17-19l24-22 11 2 15-17M-19 2l-28-5-8-9-20 3M21 1l25 12 10-4 21 9M-7 21l-18 24 4 9-13 17M9 25l19 21-1 11 15 12" />
    </svg>
    {sky && <span className="kemor-defeat__impact" />}
    <div className="kemor-defeat__drop"><svg className="kemor-defeat__cel" viewBox={((reduced ? 4 : cel) * 512) + " 0 512 512"}>
      <image href={defeat} width="3072" height="512" />
    </svg></div>
  </div>;
}
