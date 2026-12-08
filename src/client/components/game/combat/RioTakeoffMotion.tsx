import { useLayoutEffect, useRef } from 'react';
import { rioFeatherFilter } from '../../../content/rioPalette';
import { prefersReducedMotion } from '../../../lib/motion';
import './rio-takeoff.css';

export const RIO_TAKEOFF_MS = 420;
const FALLBACK_HOLDS = [45, 67, 70, 68, 80, 90] as const;
const TAKEOFF_HOLDS = [16, 30, 37, 35, 29, 29, 26, 31, 34, 39, 46, 68] as const;
const STILL_SOLE = 501;
const SHEET_EDGE = 512;
const FALLBACK_CALIBRATION = [
  { scale: 1.58, y: 387, target: STILL_SOLE },
  { scale: 1.52, y: 386, target: STILL_SOLE },
  { scale: 1.23, y: 356, target: 486 },
  { scale: 1.14, y: 368, target: 467 },
  { scale: 1.08, y: 352, target: 456 },
  { scale: .90, y: 378, target: 441 },
] as const;

export function RioTakeoffMotion({ source, expanded, onComplete }: { source: string; expanded: boolean; onComplete: () => void }) {
  const art = useRef<HTMLDivElement>(null);
  // Pin the selected atlas for this play; a newly decoded upgrade applies on the next takeoff.
  const loaded = useRef({ source, expanded }).current;
  const cols = loaded.expanded ? 4 : 3;
  const rows = loaded.expanded ? 3 : 2;
  useLayoutEffect(() => {
    if (!art.current?.animate || prefersReducedMotion()) { onComplete(); return; }
    let ms = 0;
    const frames: Keyframe[] = (loaded.expanded ? TAKEOFF_HOLDS : FALLBACK_HOLDS).map((hold, index) => {
      const offset = ms / RIO_TAKEOFF_MS;
      ms += hold;
      const frame = { offset, easing: 'steps(1,end)', backgroundPosition:
        `${(index % cols) * 100 / (cols - 1)}% ${Math.floor(index / cols) * 100 / (rows - 1)}%` };
      if (loaded.expanded) return { ...frame, filter: index === 0 ? 'none' : rioFeatherFilter };
      const { scale, y, target } = FALLBACK_CALIBRATION[index]!;
      return { ...frame, scale, translate: '0 ' + 100 * (target - STILL_SOLE - (y - STILL_SOLE) * scale) / SHEET_EDGE + '%' };
    });
    frames.push({ ...frames.at(-1), offset: 1 });
    const animation = art.current.animate(frames, { duration: RIO_TAKEOFF_MS, fill: 'both' });
    animation.onfinish = onComplete;
    return () => { animation.onfinish = null; animation.cancel(); };
  }, [cols, loaded, rows, onComplete]);
  return <div data-rio-takeoff-flight="" data-rio-takeoff-cels={cols * rows} className="flex size-full items-end justify-center" style={{ containerType: 'size' }} aria-hidden="true">
    <div ref={art} className="pointer-events-none shrink-0" style={{
      width: 'min(100cqw,100cqh)',
      aspectRatio: '1',
      backgroundImage: 'url("' + loaded.source + '")',
      backgroundSize: `${cols * 100}% ${rows * 100}%`,
      backgroundRepeat: 'no-repeat',
      transformOrigin: '50% 97.8515625%',
      filter: rioFeatherFilter,
    }} />
  </div>;
}
