import { useEffect, useState, type CSSProperties } from 'react';
import type { Point } from '../../../hooks/useCardDrag';
import { spiritBombChargeOf } from '../../../lib/channelHeat';
import { playSound } from '../../../lib/gameAudio';
import './spirit-bomb-impact.css';

// --- TIMING ---
/** Share of the flight spent falling; the rest is the squash as the orb hits the ground. */
const FALL_SHARE = .84;
/** How long the crater, shockwave and explosion play after the landing. */
const AFTERMATH_MS = 1700;
const REDUCED_AFTERMATH_MS = 500;
/** The bomb blast, slowed down so the landing booms deep and heavy. */
const IMPACT_SOUND_RATE = .62;
const IMPACT_SOUND_GAIN = .95;

type Phase = 'falling' | 'impact';

/**
 * Spirit Bomb's drop: the orb falls (slower the bigger it is), squashes flat on the
 * ground, then craters the field with an expanding blue shockwave and explosion.
 * `flight` matches the engine beat, so the damage lands on the squash's last frame.
 */
export function SpiritBombImpact({ point, turns, flight, reduced, grid, onDone }: {
  point: Point; turns: number; flight: number; reduced: boolean; grid: HTMLElement | null; onDone: () => void;
}) {
  const [phase, setPhase] = useState<Phase>('falling');
  const { gridShakePx, whiteoutMs, orbDiameter, ready } = spiritBombChargeOf(turns);

  // TIMELINE: land, shake the grid, then hand control back so the parent unmounts the bomb.
  useEffect(() => {
    let shake: Animation | undefined;
    const land = window.setTimeout(() => {
      setPhase('impact');
      playSound('barrelExplosion', IMPACT_SOUND_RATE, IMPACT_SOUND_GAIN);
      if (grid && gridShakePx > 0 && !reduced) shake = shakeGrid(grid, gridShakePx);
    }, flight);
    const aftermath = reduced ? REDUCED_AFTERMATH_MS : Math.max(AFTERMATH_MS, whiteoutMs);
    const finish = window.setTimeout(onDone, flight + aftermath);
    return () => { window.clearTimeout(land); window.clearTimeout(finish); shake?.cancel(); };
  }, [flight, grid, gridShakePx, onDone, reduced, whiteoutMs]);

  const style = {
    left: point.x, top: point.y,
    '--spirit-size': orbDiameter + 'px',
    '--spirit-flight': flight + 'ms',
    '--spirit-fall-share': FALL_SHARE,
    '--spirit-drop': -point.y - orbDiameter + 'px',
  } as CSSProperties;
  return <>
    <div className="spirit-impact" style={style} data-spirit-full={ready || undefined} data-spirit-reduced={reduced || undefined} aria-hidden="true">
      {phase === 'falling' && !reduced && <span className="spirit-orb" onAnimationEnd={() => setPhase('impact')} />}
      {phase === 'impact' && <SpiritBombAftermath />}
    </div>
    {phase === 'impact' && whiteoutMs > 0 && !reduced && <div className="spirit-whiteout" aria-hidden="true" style={{ animationDuration: whiteoutMs + 'ms' }} />}
  </>;
}

/** Crater, two growing shockwave rings and the blast, all centred on the landing point. */
const SpiritBombAftermath = () => <>
  <span className="spirit-crater" />
  <span className="spirit-shockwave" />
  <span className="spirit-shockwave" data-spirit-late="" />
  <span className="spirit-explosion" />
</>;

/** A short rattle of the battlefield, strongest at the moment of impact. */
const shakeGrid = (grid: HTMLElement, px: number) => grid.animate([
  { translate: '0 0' },
  { translate: `${px}px ${-px * .5}px` },
  { translate: `${-px * .74}px ${px * .3}px` },
  { translate: `${px * .4}px 0` },
  { translate: `${-px * .18}px 0` },
  { translate: '0 0' },
], { duration: 480 });
