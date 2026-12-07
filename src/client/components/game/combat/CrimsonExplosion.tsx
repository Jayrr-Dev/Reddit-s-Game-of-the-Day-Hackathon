// CRIMSON EXPLOSION
// The Legendary Fire Channel, modelled on Sam's reference gif. While it charges, flat fire
// rings open one by one high over the field: a wide ring at the top, then smaller rings
// funnelling down toward the ground, threaded by a thin hot line. When it fires: a red
// lens-flare frame, a white-gold column through the rings, a dome of fire that swells on
// the ground and rises into a glowing sphere in smoke, then the screen whites out.
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { getCard } from '../../../../shared/game/cards';
import { sealedTurnsOf, type PendingWaitPlay } from '../../../../shared/game/combat';
import { FIELD_ATTR, HERO_UID_ATTR, type Point } from '../../../hooks/useCardDrag';
import { CRIMSON_EXPLOSION_CARD, crimsonCirclesOf, crimsonGroundPoint } from '../../../lib/crimsonExplosion';
import { playSound } from '../../../lib/gameAudio';
import { shakeElement } from '../../../lib/screenShake';
import { CrimsonBurst } from './CrimsonBurst';
import './crimson-explosion.css';

// --- LOOK ---
/**
 * One ring per Channel level, top-down like the gif: the opening rings taper downward and the final ring expands near the impact point. `drop` is
 * how far down the sky-to-ground distance a ring hangs; `bands` adds inner rune bands.
 */
const OPENING_RING_SCALE = .2;
const RING_TAPER = 2 / 3;
const RING_LAYERS = [
  { scale: OPENING_RING_SCALE, drop: 0, bands: 3, spin: 14 },
  { scale: OPENING_RING_SCALE * RING_TAPER, drop: .041, bands: 2, spin: -11 },
  { scale: OPENING_RING_SCALE * RING_TAPER ** 2, drop: .073, bands: 2, spin: 9 },
  { scale: OPENING_RING_SCALE * RING_TAPER ** 3, drop: .099, bands: 1, spin: -7 },
  { scale: .5, drop: .149, bands: 3, spin: 6 },
] as const;
/** The reference diameter as a share of the field, before applying each ring's scale. */
const TOP_RING_SHARE = .62;
const TOP_RING_MAX_PX = 540;
/** The white-gold column is this share of the field wide. */
const BEAM_FIELD_SHARE = .2;
/** The first ring is high in the sky, but its whole funnel shares the impact axis. */
const SKY_ANCHOR_SHARE = .045;
/** After landing: the dome swells, rises into a sphere, then the screen whites out and clears. */
const STRIKE_HOLD_MS = 3000;
const STRIKE_FADE_MS = 700;
const MAX_SHAKE_SCALE = 2;

type SkyBox = { x: number; top: number; width: number; groundY: number };

function measureSky(view: HTMLElement | null, targets: readonly number[], impact?: Point) {
  const field = view?.querySelector(`[${FIELD_ATTR}]`)?.getBoundingClientRect();
  if (!field?.width || !field.height) return;
  const feet = impact ? [] : targets.flatMap(uid => {
    // Measure the lane slot, not the moving or airborne sprite inside it.
    const slot = view?.querySelector(`[${HERO_UID_ATTR}="${uid}"].field-hero-slot`)?.getBoundingClientRect();
    return slot?.width && slot.height ? [slot] : [];
  });
  const point = impact ? { x: field.left + impact.x * field.width, y: field.top + impact.y * field.height } : crimsonGroundPoint(field, feet);
  const top = field.top + field.height * SKY_ANCHOR_SHARE;
  const groundY = Math.max(top + 1, point.y);
  return { box: { x: point.x, top, width: field.width, groundY }, impact: { x: (point.x - field.left) / field.width, y: (groundY - field.top) / field.height } };
}

/** Track embed and camera movement. After impact, keep the blast on the tile it hit. */
function useFieldSky(viewRef: RefObject<HTMLElement | null>, isActive: boolean, targets: readonly number[], landed?: RefObject<Point | undefined>): SkyBox | undefined {
  const [box, setBox] = useState<SkyBox>();
  useLayoutEffect(() => {
    if (!isActive) return;
    let frame = 0;
    const measure = () => {
      const next = measureSky(viewRef.current, targets, landed?.current)?.box;
      if (next) setBox(old => old && sameBox(old, next) ? old : next);
      frame = window.requestAnimationFrame(measure);
    };
    measure();
    return () => window.cancelAnimationFrame(frame);
  }, [viewRef, isActive, targets, landed]);
  return isActive ? box : undefined;
}

/** Sub-pixel jitter is not a move. */
const sameBox = (a: SkyBox, b: SkyBox) =>
  Math.abs(a.x - b.x) < .5 && Math.abs(a.top - b.top) < .5 && Math.abs(a.width - b.width) < .5 && Math.abs(a.groundY - b.groundY) < .5;

/** The CSS variables every layer positions itself from. */
const skyVariables = (box: SkyBox): Record<string, string> => ({
  '--sky-drop': (box.groundY - box.top) + 'px',
  '--top-ring': Math.min(TOP_RING_MAX_PX, box.width * TOP_RING_SHARE) + 'px',
  '--field-width': box.width + 'px',
});

// --- SUBCOMPONENTS ---
// Stroke-built sigils stay readable without depending on a font or a thin dashed border.
const RUNE_STROKES = [
  'M-4 4 0-5 4 4M-3 1H3', 'M-4 4V-4L4 0-4 4M0-2V3',
  'M-5 2 0-4 5 2M0-4V5', 'M-4-3 0 3 4-3M-4 3 0-3 4 3',
  'M-4 4V-4H3L-1 0H3', 'M-4 0 0-4 4 0 0 4ZM0-4V4',
] as const;

function RingRunes({ index }: { index: number }) {
  const count = index === RING_LAYERS.length - 1 ? 30 : index === 0 ? 20 : index < 3 ? 16 : 10;
  return <svg className="crimson-ring-runes" viewBox="0 0 200 200">
    {Array.from({ length: count }, (_, mark) => {
      const angle = mark * 2 * Math.PI / count;
      const x = 100 + 78 * Math.cos(angle);
      const y = 100 + 78 * Math.sin(angle);
      return <path key={mark} transform={`translate(${x} ${y}) scale(1.23 1.65)`}
        d={RUNE_STROKES[(mark + index) % RUNE_STROKES.length]} />;
    })}
  </svg>;
}


/** Tangential wisps trace the rim; feathered filigree branches out from the hot center. */
function RingFire({ index }: { index: number }) {
  const large = index === 0 || index === RING_LAYERS.length - 1;
  return <svg className="crimson-ring-fire" viewBox="0 0 200 200" aria-hidden="true">
    <g className="crimson-ring-flames" data-track="0">
      {Array.from({ length: large ? 18 : 12 }, (_, i) => {
        const angle = 360 * (i + .18 * (i % 3)) / (large ? 18 : 12);
        const scale = .76 + .09 * ((i + index) % 4);
        return <g key={i} transform={`rotate(${angle} 100 100) translate(100 10) scale(${scale})`}>
          <path className="crimson-flame-ribbon" d="M-17 4C-10 2-9-3-3-4C2-5 5-3 9-5C13-7 14-8 17-8C13-4 10 0 4 0C-1 0-1 4-7 5C-11 6-14 4-17 4Z" />
          <path className="crimson-flame-thread" d="M-11 5C-7 3-7 0-2-1C4-2 10 0 15-4M-7-3C-4-8 1-8 4-7" />
        </g>;
      })}
    </g>
    <g className="crimson-ring-flames" data-track="1">
      {Array.from({ length: large ? 8 : 5 }, (_, i) => (
        <g key={i} transform={`translate(100 100) rotate(${i * 360 / (large ? 8 : 5) + index * 7}) scale(${.82 + .06 * (i % 4)})`}>
          <path className="crimson-flame-ribbon" d="M0 7C-8-11 13-20 10-36C8-45-1-50 1-61C-4-51 1-42 3-35C8-19-13-11 0 7Z" />
          <path className="crimson-flame-thread" d="M0 4C-5-15 10-25 7-37C5-46-1-50 1-61M1-15C-10-21-10-31-19-35C-11-34-3-29 2-22M7-32C18-34 20-42 24-49C21-39 20-34 9-30" />
        </g>
      ))}
    </g>
  </svg>;
}

/** One flat fire ring, tilted into the ground plane; its rune bands turn slowly. */
function FireRing({ layer, index }: { layer: typeof RING_LAYERS[number]; index: number }) {
  const style = {
    '--ring-scale': layer.scale, '--ring-drop': layer.drop, '--ring-spin': Math.abs(layer.spin) + 's', '--rune-direction': layer.spin < 0 ? 'reverse' : 'normal',
  } as CSSProperties;
  return (
    <div className="crimson-ring" style={style}>
      <div className="crimson-ring-disc">
        <RingFire index={index} />
        <RingRunes index={index} />
        {Array.from({ length: Math.min(2, layer.bands) }, (_, band) => <span key={band} className="crimson-ring-band" data-band={band} />)}
        <span className="crimson-ring-core" />
      </div>
    </div>
  );
}

/** The funnel of rings with the thin hot thread running through their centres to the ground. */
function RingFunnel({ count }: { count: number }) {
  return (
    <>
      <span className="crimson-thread" style={{ '--thread-strength': .25 + count * .15 } as CSSProperties} />
      <span className="crimson-hotspot" style={{ '--thread-strength': .25 + count * .15 } as CSSProperties} />
      {RING_LAYERS.slice(0, count).map((layer, index) => <FireRing key={index} layer={layer} index={index} />)}
    </>
  );
}

// --- CHARGING SKY ---
/** While a Crimson Explosion is sealed, its rings hang over the field. */
export function CrimsonExplosionSky({ pending, turn, viewRef, targets, isHidden, releaseCircles = 0 }: {
  pending: readonly PendingWaitPlay[] | undefined; turn: number; viewRef: RefObject<HTMLElement | null>; targets: readonly number[]; isHidden: boolean; releaseCircles?: number | undefined;
}) {
  const spell = pending?.find(play => play.cardId === CRIMSON_EXPLOSION_CARD);
  const box = useFieldSky(viewRef, !!spell && !isHidden, targets);
  const count = spell ? crimsonCirclesOf(sealedTurnsOf(spell, turn), getCard(spell.cardId).waitTurns ?? 1) : 0;
  const finalRing = (isHidden ? releaseCircles : count) >= RING_LAYERS.length;
  return (
    <>
      <span className="crimson-final-glow" data-active={finalRing || undefined} aria-hidden="true" />
      {box && <div className="crimson-sky" style={{ left: box.x, top: box.top, ...skyVariables(box) } as CSSProperties} aria-hidden="true">
        <RingFunnel count={count} />
      </div>}
    </>
  );
}

// --- STRIKE ---
/**
 * The release, on the engine's Burn frame (`flight`): a red lens flare, the white-gold
 * column, then the dome, the rising sphere and the whiteout. A full Channel also shakes.
 */
export function CrimsonExplosionStrike({ circles, isMaxed, flight, reduced, viewRef, targets, onDone, onLand }: {
  circles: number; isMaxed: boolean; flight: number; reduced: boolean; viewRef: RefObject<HTMLElement | null>; targets: readonly number[]; onDone: () => void;
  onLand: (point: { x: number; y: number }, size: number) => void;
}) {
  const landed = useRef<Point | undefined>(undefined);
  const box = useFieldSky(viewRef, true, targets, landed);
  // TIMELINE: boom and shake on impact, then let the parent unmount the strike.
  useEffect(() => {
    // The column charges as the rings flare, then the blast booms on the Burn frame.
    playSound('mikhaelRaptureBeam', .8, .7);
    const land = window.setTimeout(() => {
      playSound('barrelExplosion', isMaxed ? .55 : .7, isMaxed ? 1 : .8);
      const hit = measureSky(viewRef.current, targets);
      const ground = viewRef.current?.querySelector<HTMLElement>('[data-heaven-seal-plane]');
      const plane = ground?.getBoundingClientRect();
      if (hit) landed.current = hit.impact;
      if (hit && plane?.width && plane.height) {
        onLand({ x: (hit.box.x - plane.left) / plane.width, y: (hit.box.groundY - plane.top) / plane.height },
          Math.min(460, hit.box.width * (isMaxed ? .58 : .4)) * ((ground?.offsetWidth || plane.width) / plane.width));
      }

      if (isMaxed && !reduced) shakeElement(document.body, MAX_SHAKE_SCALE);
    }, flight);
    const finish = window.setTimeout(onDone, flight + STRIKE_HOLD_MS + STRIKE_FADE_MS);
    return () => { window.clearTimeout(land); window.clearTimeout(finish); };
  }, [flight, isMaxed, reduced, onDone, onLand, viewRef, targets]);
  if (!box) return null;
  const timing = {
    '--strike-ms': flight + 'ms', '--hold-ms': STRIKE_HOLD_MS + 'ms', '--fade-ms': STRIKE_FADE_MS + 'ms',
  };
  const style = {
    left: box.x, top: box.top, ...skyVariables(box), ...timing,
    '--beam-rise': Math.max(64, box.top + 64) + 'px',
    '--beam-width': Math.max(70, box.width * BEAM_FIELD_SHARE) + 'px',
  } as CSSProperties;
  return (
    <>
      <div className="crimson-sky crimson-strike" style={style} data-reduced={reduced || undefined} aria-hidden="true">
        <RingFunnel count={circles} />
        <div className="crimson-beam"><span className="crimson-beam-core" /></div>
        <CrimsonBurst />
      </div>
      {!reduced && <div className="crimson-flare" style={timing as CSSProperties} aria-hidden="true"><span /></div>}
      {!reduced && <div className="crimson-whiteout" data-maxed={isMaxed || undefined} style={timing as CSSProperties} aria-hidden="true" />}
    </>
  );
}
