// CRIMSON EXPLOSION
// The Legendary Fire Channel. While it charges, fiery red circles open one by one in
// the sky over the field (up to three), stacked and spinning. When it fires, a molten
// laser drives down through the stack onto the field. Fired at full Channel, the
// strike whites out the screen in a bright flash and shakes it.
import { useEffect, useLayoutEffect, useState, type CSSProperties, type RefObject } from 'react';
import { getCard } from '../../../../shared/game/cards';
import { sealedTurnsOf, type PendingWaitPlay } from '../../../../shared/game/combat';
import { FIELD_ATTR } from '../../../hooks/useCardDrag';
import { CRIMSON_EXPLOSION_CARD, crimsonCirclesOf } from '../../../lib/crimsonExplosion';
import { playSound } from '../../../lib/gameAudio';
import { shakeElement } from '../../../lib/screenShake';
import { MagicCircle } from '../fx/MagicCircle';
import { CrimsonBurst } from './CrimsonBurst';
import './crimson-explosion.css';

// --- LOOK ---
/**
 * One circle per Channel level, stacked top-down like Sam's reference: Lv1 opens at the
 * top (big), Lv2 below it (medium), Lv3 (small), then Lv4 and Lv5 (LARGE) closest to
 * the field. Each spins the other way and grows more intricate (simple ward to dense sigil).
 */
const CIRCLE_LAYERS = [
  { color: '#ffd05a', seed: 59, scale: 1, rise: 190, spin: 2.4, complexity: 'small' },
  { color: '#ffb04a', seed: 47, scale: .72, rise: 140, spin: -1.9, complexity: 'large' },
  { color: '#ff8a2a', seed: 31, scale: .5, rise: 100, spin: 1.6, complexity: 'large' },
  { color: '#ff6a1f', seed: 23, scale: 1.3, rise: 50, spin: -1.4, complexity: 'complex' },
  { color: '#ff4a14', seed: 71, scale: 1.55, rise: 0, spin: 1.2, complexity: 'complex' },
] as const;
/** The Lv1 circle's width as a share of the field, and its cap (doubled per Sam). */
const BASE_CIRCLE_SHARE = .8;
const BASE_CIRCLE_MAX_PX = 480;
/** The laser is as wide as Black Hour's area pillar beam (30% of the field). */
const BEAM_FIELD_SHARE = .3;
/** The stack hangs this far down the field, so the tallest circle stays on screen. */
const SKY_ANCHOR_SHARE = .2;
/** The beam holds after landing, then the circles burn out. */
const STRIKE_HOLD_MS = 900;
const STRIKE_FADE_MS = 700;
const MAX_SHAKE_SCALE = 2;

type SkyBox = { x: number; top: number; width: number; groundY: number };

// --- HOOKS ---
/** Track the field's box so the sky sits over its centre on any screen size. */
function useFieldSky(viewRef: RefObject<HTMLElement | null>, isActive: boolean): SkyBox | undefined {
  const [box, setBox] = useState<SkyBox>();
  useLayoutEffect(() => {
    if (!isActive) return;
    const measure = () => {
      const field = viewRef.current?.querySelector(`[${FIELD_ATTR}]`)?.getBoundingClientRect();
      if (field?.width) setBox({ x: field.left + field.width / 2, top: field.top + field.height * SKY_ANCHOR_SHARE, width: field.width, groundY: field.top + field.height * .62 });
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [viewRef, isActive]);
  return isActive ? box : undefined;
}

// --- SUBCOMPONENTS ---
/**
 * FLOATING CUE: the light the stack throws on the ground below it, so the circles read as
 * hanging in the air, not painted on the floor. Brighter and wider with every circle.
 */
function GroundGlow({ count, width, drop }: { count: number; width: number; drop: number }) {
  return <div className="crimson-ground-glow" style={{
    '--glow-width': Math.min(BASE_CIRCLE_MAX_PX, width * BASE_CIRCLE_SHARE) * (1 + count * .15) + 'px',
    '--glow-drop': drop + 'px',
    '--glow-strength': .3 + count * .1,
  } as CSSProperties} />;
}

/** The stacked circles: the newest opens with a burst, all of them spin. */
function CircleStack({ count, width }: { count: number; width: number }) {
  return CIRCLE_LAYERS.slice(0, count).map((layer, index) => (
    <div key={index} className="crimson-circle" style={{
      '--circle-size': Math.min(BASE_CIRCLE_MAX_PX, width * BASE_CIRCLE_SHARE) * layer.scale + 'px',
      '--circle-rise': layer.rise + 'px',
      '--bob-delay': index * -.7 + 's',
    } as CSSProperties}>
      <MagicCircle complexity={layer.complexity} seed={layer.seed} color={layer.color} placement="overhead" spinSpeed={layer.spin} />
    </div>
  ));
}

// --- CHARGING SKY ---
/** While a Crimson Explosion is sealed, its circles hang over the field. */
export function CrimsonExplosionSky({ pending, turn, viewRef, isHidden }: {
  pending: readonly PendingWaitPlay[] | undefined; turn: number; viewRef: RefObject<HTMLElement | null>; isHidden: boolean;
}) {
  const spell = pending?.find(play => play.cardId === CRIMSON_EXPLOSION_CARD);
  const box = useFieldSky(viewRef, !!spell && !isHidden);
  if (!spell || !box) return null;
  const count = crimsonCirclesOf(sealedTurnsOf(spell, turn), getCard(spell.cardId).waitTurns ?? 1);
  return (
    <div className="crimson-sky" style={{ left: box.x, top: box.top } as CSSProperties} aria-hidden="true">
      <GroundGlow count={count} width={box.width} drop={box.groundY - box.top} />
      <CircleStack count={count} width={box.width} />
    </div>
  );
}

// --- STRIKE ---
/**
 * The release: circles at full brightness, the laser lands at `flight` (the engine's Burn
 * frame), and a full Channel adds a white flash and a screen shake on that same frame.
 */
export function CrimsonExplosionStrike({ circles, isMaxed, flight, reduced, viewRef, onDone }: {
  circles: number; isMaxed: boolean; flight: number; reduced: boolean; viewRef: RefObject<HTMLElement | null>; onDone: () => void;
}) {
  const box = useFieldSky(viewRef, true);
  // TIMELINE: boom and shake on impact, then let the parent unmount the strike.
  useEffect(() => {
    // The laser charges as the circles flare, then the blast booms on the Burn frame.
    playSound('mikhaelRaptureBeam', .8, .7);
    const land = window.setTimeout(() => {
      playSound('barrelExplosion', isMaxed ? .55 : .7, isMaxed ? 1 : .8);
      if (isMaxed && !reduced) shakeElement(document.body, MAX_SHAKE_SCALE);
    }, flight);
    const finish = window.setTimeout(onDone, flight + STRIKE_HOLD_MS + STRIKE_FADE_MS);
    return () => { window.clearTimeout(land); window.clearTimeout(finish); };
  }, [flight, isMaxed, reduced, onDone]);
  if (!box) return null;
  const style = {
    left: box.x, top: box.top,
    '--beam-length': Math.max(80, box.groundY - box.top) + 'px',
    '--beam-width': Math.max(120, box.width * BEAM_FIELD_SHARE) + 'px',
    '--strike-ms': flight + 'ms',
    '--hold-ms': STRIKE_HOLD_MS + 'ms',
    '--fade-ms': STRIKE_FADE_MS + 'ms',
  } as CSSProperties;
  return (
    <>
      <div className="crimson-sky crimson-strike" style={style} data-reduced={reduced || undefined} aria-hidden="true">
        <CircleStack count={circles} width={box.width} />
        <div className="crimson-beam"><span className="crimson-beam-core" /></div>
        <div className="crimson-blast" />
        <CrimsonBurst />
      </div>
      {isMaxed && <div className="crimson-flash" style={style} aria-hidden="true" />}
    </>
  );
}
