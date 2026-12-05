// CRIMSON EXPLOSION
// The Legendary Fire Channel, modelled on Sam's reference gif. While it charges, flat fire
// rings open one by one high over the field: a wide ring at the top, then smaller rings
// funnelling down toward the ground, threaded by a thin hot line. When it fires: a red
// lens-flare frame, a white-gold column through the rings, a dome of fire that swells on
// the ground and rises into a glowing sphere in smoke, then the screen whites out.
import { useEffect, useLayoutEffect, useState, type CSSProperties, type RefObject } from 'react';
import { getCard } from '../../../../shared/game/cards';
import { sealedTurnsOf, type PendingWaitPlay } from '../../../../shared/game/combat';
import { FIELD_ATTR } from '../../../hooks/useCardDrag';
import { CRIMSON_EXPLOSION_CARD, crimsonCirclesOf } from '../../../lib/crimsonExplosion';
import { playSound } from '../../../lib/gameAudio';
import { shakeElement } from '../../../lib/screenShake';
import { CrimsonBurst } from './CrimsonBurst';
import './crimson-explosion.css';

// --- LOOK ---
/**
 * One ring per Channel level, top-down like the gif: Lv1 is the wide ring at the top, each
 * later ring is smaller and lower, so the stack funnels toward the impact point. `drop` is
 * how far down the sky-to-ground distance a ring hangs; `bands` adds inner rune bands.
 */
const RING_LAYERS = [
  { scale: 1, drop: 0, bands: 3, spin: 14 },
  { scale: .74, drop: .17, bands: 2, spin: -11 },
  { scale: .54, drop: .32, bands: 2, spin: 9 },
  { scale: .4, drop: .45, bands: 1, spin: -7 },
  { scale: .3, drop: .56, bands: 1, spin: 6 },
] as const;
/** The top ring's width as a share of the field, and its cap. */
const TOP_RING_SHARE = .62;
const TOP_RING_MAX_PX = 540;
/** The white-gold column is this share of the field wide. */
const BEAM_FIELD_SHARE = .2;
/** The top ring hangs this far down the field; the impact point sits at GROUND_SHARE. */
const SKY_ANCHOR_SHARE = .07;
const GROUND_SHARE = .62;
/** After landing: the dome swells, rises into a sphere, then the screen whites out and clears. */
const STRIKE_HOLD_MS = 1500;
const STRIKE_FADE_MS = 700;
const MAX_SHAKE_SCALE = 2;

type SkyBox = { x: number; top: number; width: number; groundY: number };

// --- HOOKS ---
/**
 * Track the field's box so the sky sits over its centre on any screen size. The field can
 * move without a window resize (the inline post's frame settling, the table scaling in), so
 * it is re-measured every frame while active and only re-rendered when the box changes.
 */
function useFieldSky(viewRef: RefObject<HTMLElement | null>, isActive: boolean): SkyBox | undefined {
  const [box, setBox] = useState<SkyBox>();
  useLayoutEffect(() => {
    if (!isActive) return;
    let frame = 0;
    const measure = () => {
      const field = viewRef.current?.querySelector(`[${FIELD_ATTR}]`)?.getBoundingClientRect();
      if (field?.width) {
        const next = { x: field.left + field.width / 2, top: field.top + field.height * SKY_ANCHOR_SHARE, width: field.width, groundY: field.top + field.height * GROUND_SHARE };
        setBox(old => old && sameBox(old, next) ? old : next);
      }
      frame = window.requestAnimationFrame(measure);
    };
    measure();
    return () => window.cancelAnimationFrame(frame);
  }, [viewRef, isActive]);
  return isActive ? box : undefined;
}

/** Sub-pixel jitter is not a move. */
const sameBox = (a: SkyBox, b: SkyBox) =>
  Math.abs(a.x - b.x) < .5 && Math.abs(a.top - b.top) < .5 && Math.abs(a.width - b.width) < .5 && Math.abs(a.groundY - b.groundY) < .5;

/** The CSS variables every layer positions itself from. */
const skyVariables = (box: SkyBox): Record<string, string> => ({
  '--sky-drop': Math.max(80, box.groundY - box.top) + 'px',
  '--top-ring': Math.min(TOP_RING_MAX_PX, box.width * TOP_RING_SHARE) + 'px',
  '--field-width': box.width + 'px',
});

// --- SUBCOMPONENTS ---
/** One flat fire ring, tilted into the ground plane; its rune bands turn slowly. */
function FireRing({ layer, index }: { layer: typeof RING_LAYERS[number]; index: number }) {
  const style = {
    '--ring-scale': layer.scale, '--ring-drop': layer.drop, '--ring-spin': layer.spin + 's', '--ring-delay': index * -.6 + 's',
  } as CSSProperties;
  return (
    <div className="crimson-ring" style={style}>
      <div className="crimson-ring-disc">
        {Array.from({ length: layer.bands }, (_, band) => <span key={band} className="crimson-ring-band" data-band={band} />)}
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
export function CrimsonExplosionSky({ pending, turn, viewRef, isHidden }: {
  pending: readonly PendingWaitPlay[] | undefined; turn: number; viewRef: RefObject<HTMLElement | null>; isHidden: boolean;
}) {
  const spell = pending?.find(play => play.cardId === CRIMSON_EXPLOSION_CARD);
  const box = useFieldSky(viewRef, !!spell && !isHidden);
  if (!spell || !box) return null;
  const count = crimsonCirclesOf(sealedTurnsOf(spell, turn), getCard(spell.cardId).waitTurns ?? 1);
  return (
    <div className="crimson-sky" style={{ left: box.x, top: box.top, ...skyVariables(box) } as CSSProperties} aria-hidden="true">
      <RingFunnel count={count} />
    </div>
  );
}

// --- STRIKE ---
/**
 * The release, on the engine's Burn frame (`flight`): a red lens flare, the white-gold
 * column, then the dome, the rising sphere and the whiteout. A full Channel also shakes.
 */
export function CrimsonExplosionStrike({ circles, isMaxed, flight, reduced, viewRef, onDone }: {
  circles: number; isMaxed: boolean; flight: number; reduced: boolean; viewRef: RefObject<HTMLElement | null>; onDone: () => void;
}) {
  const box = useFieldSky(viewRef, true);
  // TIMELINE: boom and shake on impact, then let the parent unmount the strike.
  useEffect(() => {
    // The column charges as the rings flare, then the blast booms on the Burn frame.
    playSound('mikhaelRaptureBeam', .8, .7);
    const land = window.setTimeout(() => {
      playSound('barrelExplosion', isMaxed ? .55 : .7, isMaxed ? 1 : .8);
      if (isMaxed && !reduced) shakeElement(document.body, MAX_SHAKE_SCALE);
    }, flight);
    const finish = window.setTimeout(onDone, flight + STRIKE_HOLD_MS + STRIKE_FADE_MS);
    return () => { window.clearTimeout(land); window.clearTimeout(finish); };
  }, [flight, isMaxed, reduced, onDone]);
  if (!box) return null;
  const timing = {
    '--strike-ms': flight + 'ms', '--hold-ms': STRIKE_HOLD_MS + 'ms', '--fade-ms': STRIKE_FADE_MS + 'ms',
  };
  const style = {
    left: box.x, top: box.top, ...skyVariables(box), ...timing,
    '--beam-length': Math.max(80, box.groundY - box.top) + 'px',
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
