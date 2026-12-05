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
import './crimson-explosion.css';

// --- LOOK ---
/** Each higher circle is smaller and spins the other way, like the stacked seals in the art. */
const CIRCLE_LAYERS = [
  { color: '#ff5a1f', seed: 31, scale: 1, spin: 1.4 },
  { color: '#ff8a2a', seed: 47, scale: .72, spin: -1.9 },
  { color: '#ffc04a', seed: 59, scale: .5, spin: 2.4 },
] as const;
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
      if (field?.width) setBox({ x: field.left + field.width / 2, top: field.top, width: field.width, groundY: field.top + field.height * .62 });
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [viewRef, isActive]);
  return isActive ? box : undefined;
}

// --- SUBCOMPONENTS ---
/** The stacked circles: the newest opens with a burst, all of them spin. */
function CircleStack({ count, width }: { count: number; width: number }) {
  return CIRCLE_LAYERS.slice(0, count).map((layer, index) => (
    <div key={index} className="crimson-circle" style={{
      '--circle-size': Math.min(340, width * .72) * layer.scale + 'px',
      '--circle-rise': index * 34 + 'px',
    } as CSSProperties}>
      <MagicCircle complexity="complex" seed={layer.seed} color={layer.color} placement="overhead" spinSpeed={layer.spin} />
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
      </div>
      {isMaxed && <div className="crimson-flash" style={style} aria-hidden="true" />}
    </>
  );
}
