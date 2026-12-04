import { useEffect, useState, type CSSProperties } from 'react';
import type { Point } from '../../../hooks/useCardDrag';
import { spiritBombChargeOf } from '../../../lib/channelHeat';
import './spirit-bomb-impact.css';

export function SpiritBombImpact({ point, turns, flight, reduced, grid }: {
  point: Point; turns: number; flight: number; reduced: boolean; grid: HTMLElement | null;
}) {
  const [phase, setPhase] = useState<'falling' | 'landed' | 'done'>('falling');
  const { gridShakePx, whiteoutMs, orbDiameter, ready } = spiritBombChargeOf(turns);
  useEffect(() => {
    let shake: Animation | undefined;
    const land = window.setTimeout(() => {
      setPhase('landed');
      if (grid && gridShakePx > 0 && !reduced) {
        shake = grid.animate([
          { translate: '0 0' },
          { translate: `${gridShakePx}px ${-gridShakePx * .5}px` },
          { translate: `${-gridShakePx * .74}px ${gridShakePx * .3}px` },
          { translate: `${gridShakePx * .4}px 0` },
          { translate: `${-gridShakePx * .18}px 0` },
          { translate: '0 0' },
        ], { duration: 420 });
      }
    }, flight);
    const clear = window.setTimeout(() => setPhase('done'), flight + Math.max(620, reduced ? 0 : whiteoutMs));
    return () => { window.clearTimeout(land); window.clearTimeout(clear); shake?.cancel(); };
  }, [flight, grid, gridShakePx, reduced, whiteoutMs]);
  if (phase === 'done') return null;
  const style = {
    left: point.x, top: point.y,
    '--spirit-size': orbDiameter + 'px',
    '--spirit-flight': flight + 'ms',
    '--spirit-drop': -point.y - orbDiameter + 'px',
  } as CSSProperties;
  return <><div className="spirit-impact" style={style} data-spirit-full={ready || undefined} aria-hidden="true">
    {phase === 'falling' && !reduced && <span className="spirit-orb" />}
    {phase === 'landed' && <span className="spirit-explosion" data-spirit-reduced={reduced || undefined}>
      <i /><i /><i />
    </span>}
  </div>{phase === 'landed' && whiteoutMs > 0 && !reduced && <div className="spirit-whiteout" aria-hidden="true" style={{ animationDuration: whiteoutMs + 'ms' }} />}</>;
}
