import { useEffect, useId, useState, useSyncExternalStore, type CSSProperties } from 'react';
import { preload } from 'react-dom';
import { KEMOR_ASHFALL_LAND_MS, KEMOR_DEMON_BARRIER, KEMOR_INTRO_POSE, KEMOR_MOVES, RUTHLESS_SUN, RUTHLESS_SUN_REVEAL_MS, type KemorIdleStance, type RuthlessSunPhase, type RuthlessSunPower } from '../../../../shared/game/kemor';
import idle from '../../../assets/heroes/kemor/idle.webp';
import defeat from '../../../assets/heroes/kemor/kemor-defeat.webp';
import battleReady from '../../../assets/heroes/kemor/battle-stance.webp';
import armsCrossed from '../../../assets/heroes/kemor/arms-crossed.webp';
import hover from '../../../assets/heroes/kemor/hover-idle.webp';
import left from '../../../assets/heroes/kemor/wing-left.webp';
import right from '../../../assets/heroes/kemor/wing-right.webp';
import claw from '../../../assets/heroes/kemor/claw-swipe.webp';
import point from '../../../assets/heroes/kemor/kemor-point-up.webp';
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

const WARD_CELLS = Array.from({ length: 9 }, (_, col) => Array.from({ length: 11 }, (_, row) => {
  const x = 18 * (col - 4);
  const y = 21 * (row - 5) + (col % 2) * 10.5;
  const points = Array.from({ length: 6 }, (_, i) => {
    const angle = i * Math.PI / 3;
    return (x + 12 * Math.cos(angle)).toFixed(1) + ',' + (y + 12 * Math.sin(angle)).toFixed(1);
  }).join(' ');
  return { x, y, points, visible: (x / 78) ** 2 + (y / 101) ** 2 <= 1 };
})).flat().filter(cell => cell.visible);
const WARD_IMPACTS = [[-40, -17], [35, -30], [0, 42], [22, 4]] as const;

export function RuthlessSunWard({ stacks, phase, blocks }: { stacks: number; phase: RuthlessSunPhase; blocks: number }) {
  const [previous, setPrevious] = useState({ stacks, phase, blocks });
  const [pulse, setPulse] = useState(0);
  if (stacks !== previous.stacks || phase !== previous.phase || blocks !== previous.blocks) {
    setPrevious({ stacks, phase, blocks });
    if (phase !== previous.phase) setPulse(0);
    else if (blocks > previous.blocks) setPulse(n => n + blocks - previous.blocks);
  }
  const [x, y] = WARD_IMPACTS[Math.max(0, pulse - 1) % WARD_IMPACTS.length]!;
  return <svg className="kemor-sun-ward" viewBox="-90 -115 180 230" data-ward-held={stacks > 0 || undefined} aria-hidden="true">
    {stacks > 0 && <g className="kemor-ward-base">{WARD_CELLS.map(cell =>
      <polygon key={cell.points} points={cell.points} />)}</g>}
    {pulse > 0 && <g className="kemor-ward-impact" key={pulse}>{WARD_CELLS.filter(cell => Math.hypot(cell.x - x, cell.y - y) < 35).map(cell =>
      <polygon key={cell.points} points={cell.points} />)}</g>}
  </svg>;
}


const PALM_CAST_TRACK = { image: palm, beats: [0, 65, 130, 215, 355, 450] };

const TRACKS = new Map<string, { image: string; beats: readonly number[]; cells?: number }>([
  [KEMOR_MOVES.swipe, { image: claw, beats: [0, 76, 146, 241], cells: 4 }],
  [KEMOR_INTRO_POSE, { image: point, beats: [0, 115, 255, 960, 1165], cells: 4 }],
  [KEMOR_MOVES.kick, { image: kick, beats: [0, 75, 150, 220, 350, 455] }],
  [KEMOR_MOVES.land, { image: landing, beats: [0, 71, 156, KEMOR_ASHFALL_LAND_MS], cells: 4 }],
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
  launching && power === 3 ? { '--kemor-sun-reveal': RUTHLESS_SUN_REVEAL_MS + 'ms' } as CSSProperties : undefined;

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
  const pointGradeId = fireId + '-point-grade';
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
  if (!reduced) preload(point, { as: "image" });
  preload(defeat, { as: "image" });
  for (const src of SUN_ART) preload(src, { as: "image" });
  // The same interpolated lift that moves the sprite controls which art is visible.
  // During takeoff, entrance and landing, the airborne rig takes priority over attack cels.
  const sprite = (src: string, width: number, height: number, onError?: () => void, flame = fireId) => <>
    <image href={src} width={width} height={height} onError={onError} />
    {!reduced && <image className="kemor-figure__living-flame" href={src} width={width} height={height} filter={'url(#' + flame + ')'} />}
  </>;
  return <div data-kemor-figure data-kemor-sun-pose={sunPose || undefined} data-kemor-dive={showPose && (intro || move === KEMOR_MOVES.land) ? '' : undefined} className="kemor-figure" aria-hidden="true">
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
      {/* Sampled from the approved idle art: charcoal facets, crimson trim, and gold fire.
          Grade only the four point-up cels; their poses, alpha, and timing stay intact. */}
      {intro && <filter id={pointGradeId} colorInterpolationFilters="sRGB">
        <feComponentTransfer>
          <feFuncR type="table" tableValues="0 0.027 0.055 0.072 0.090 0.111 0.133 0.156 0.180 0.207 0.234 0.273 0.312 0.355 0.398 0.442 0.487 0.529 0.570 0.606 0.642 0.678 0.715 0.746 0.777 0.809 0.840 0.869 0.899 0.928 0.957 0.979 1.000" />
          <feFuncG type="table" tableValues="0 0.031 0.063 0.088 0.113 0.141 0.168 0.195 0.223 0.256 0.289 0.322 0.355 0.406 0.458 0.510 0.561 0.601 0.640 0.679 0.719 0.749 0.780 0.810 0.840 0.865 0.890 0.914 0.938 0.955 0.970 0.985 1.000" />
          <feFuncB type="table" tableValues="0 0.029 0.059 0.088 0.117 0.141 0.164 0.193 0.223 0.256 0.289 0.322 0.355 0.391 0.427 0.464 0.500 0.531 0.563 0.594 0.625 0.656 0.688 0.719 0.750 0.781 0.813 0.844 0.875 0.906 0.938 0.969 1.000" />
        </feComponentTransfer>
      </filter>}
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
            {[0, 1, 2, 3].map(cel => <svg key={cel} className="kemor-point-cel" data-active={i === cel || undefined}
              viewBox={cel * 512 + ' 0 512 548'} width="512" height="548" overflow="hidden">
              <g filter={'url(#' + pointGradeId + ')'}>{sprite(point, 2048, 548, () => setFailed(point))}</g>
            </svg>)}
            <svg className="kemor-point-cel" data-active={i === 4 || undefined}
              x="68" width="376" height="548" viewBox="0 0 1024 1495" overflow="hidden">
              {sprite(idleArt, 1024, 1536)}
            </svg>
          </svg>
        : <svg className="kemor-figure__part kemor-figure__ground" data-kemor-pose={i} data-kemor-move={move} viewBox={(i * 512) + ' 0 512 548'}>
            {sprite(track.image, (track.cells ?? 6) * 512, 576, () => setFailed(track.image))}
          </svg>
      : <svg className="kemor-figure__part kemor-figure__ground" data-kemor-stance={stance} viewBox="0 0 1024 1495">
          {sprite(idleArt, 1024, 1536)}
        </svg>}
    {sunPose && <div className="kemor-sun-rig" data-launch={launching || undefined} style={fullSunReveal(launching, sun?.power ?? 3)}>
      <img className="kemor-sun-pose kemor-sun-pose--charge" src={sunCharge} alt="" />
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
        <g key={angle} transform={'translate(50 50) rotate(' + angle + ') translate(0 -42)'}>
          <g className="kemor-sun-flare" style={{ animationDelay: (-i * .23) + 's' }}>
            <path className="kemor-sun-filament" d={SUN_FILAMENTS[i % SUN_FILAMENTS.length]} />
          </g>
        </g>
      ))}
    </svg>
    {stage === 3 && <span className="kemor-sun-pressure" />}
  </>;
}

/** Separately rendered so Burn hugs the painted silhouette, not the orb or ward. */
export function KemorSunEffect({ phase, ward, blocks = 0, move, launching, releasePower }: {
  phase: RuthlessSunPhase; ward: number; blocks?: number; move?: string | undefined; launching: boolean; releasePower?: RuthlessSunPower;
}) {
  if (phase === 4) return null;
  const size = launching ? releasePower ?? 3 : phase < 3 ? releasePower ?? phase : undefined;
  const impact = phase === 3 && move === RUTHLESS_SUN;
  return <div className="kemor-sun-rig" data-launch={launching || undefined} style={fullSunReveal(launching, releasePower ?? 3)} aria-hidden="true">
    {size && <div className="kemor-sun-orb" data-size={size}>
      <div className="kemor-sun-surface">
      <RuthlessSunPlasma stage={size} />
      <div className="kemor-sun-rotor">
      {SUN_ART.map((src, i) => (
        <img key={src} className="kemor-sun-art" src={src} alt="" data-tone={i + 1} data-visible={size === i + 1 || undefined}/>
      ))}
      </div>
      {size >= 2 && <svg className="kemor-sun-stars" viewBox="0 0 100 100">
        {[[44, 36, 0], [74, 52, -.85], [23, 65, -1.5], [62, 21, -1.95], [60, 71, -.45]].slice(0, size === 2 ? 3 : 5).map(([x, y], i) => (
          <g key={i} transform={'translate(' + x + ' ' + y + ')'}>
            <path className="kemor-sun-twinkle" d="M0 -11Q1 -1 11 0Q1 1 0 11Q-1 1 -11 0Q-1 -1 0 -11Z"/>
          </g>
        ))}
      </svg>}
      </div>
    </div>}
    <RuthlessSunWard stacks={ward} phase={phase} blocks={blocks} />
    {size === 3 && <span className="kemor-sun-caster-glow" />}
    {impact && <div className="kemor-sun-impact" />}
  </div>;
}

const AIR_DEFEAT = [[1, 245], [3, 445], [4, 680], [5, 1040]] as const;
const GROUND_DEFEAT = [[3, 185], [4, 450], [5, 1040]] as const;
export function KemorDefeat({ height }: { height: "air" | "hover" | "ground" }) {
  const reduced = useSyncExternalStore(subscribe, read, () => false);
  const sky = height !== "ground";
  const [cel, setCel] = useState(sky ? 0 : 2);
  useEffect(() => {
    if (reduced) return;
    const ids = (sky ? AIR_DEFEAT : GROUND_DEFEAT).map(([frame, ms]) => window.setTimeout(() => setCel(frame), ms));
    return () => ids.forEach(id => window.clearTimeout(id));
  }, [sky, reduced]);
  return <div className="kemor-defeat" data-kemor-defeat={height}>
    <span className="kemor-defeat__rift" />
    {sky && <span className="kemor-defeat__impact" />}
    <div className="kemor-defeat__drop"><svg className="kemor-defeat__cel" viewBox={((reduced ? 4 : cel) * 512) + " 0 512 512"}>
      <image href={defeat} width="3072" height="512" />
    </svg></div>
  </div>;
}
