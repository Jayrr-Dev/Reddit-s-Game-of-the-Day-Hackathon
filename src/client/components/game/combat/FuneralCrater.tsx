// Funeral Star leaves a temporary impact scar on the ground plane beneath the units.
import { useEffect, useId, useLayoutEffect, useState, type CSSProperties, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { FUNERAL_LANDING } from '../../../lib/waitMotion';
import './funeral-impact.css';

const GROUND_PLANE_SELECTOR = '[data-heaven-seal-plane]';
const CRATER_MS = 8000;
const CRACKS = [
  'M56 38l-11-6-11 3-13-5-14 1m29 4-6 5-11 3',
  'M78 57l-13 4-5 8-19 4-8 9m28-14 6 6-4 8',
  'M115 54l10 9 17 3 8 8m-24-11 2 11 12 6',
  'M138 37l13-8 15 3 10-5 16 2m-27 3 3 7 9 4',
  'M103 27l-6-9 5-5-2-9m-3 14-13-4-6-7',
] as const;
const RIM = 'M32 43L41 34 59 33 68 26 90 27 105 22 119 27 136 27 153 34 166 38 174 46 166 56 149 62 132 63 116 68 97 65 79 67 60 61 43 59 31 50Z';

export function FuneralCrater({ id, size, viewRef, onExpire, point = FUNERAL_LANDING, burning = false }: {
  id: string; size: number; viewRef: RefObject<HTMLElement | null>; onExpire: (id: string) => void;
  point?: { x: number; y: number } | undefined; burning?: boolean | undefined;
}) {
  const artId = useId();
  const [plane, setPlane] = useState<Element | null>(null);
  useLayoutEffect(() => setPlane(viewRef.current?.querySelector(GROUND_PLANE_SELECTOR) ?? null), [viewRef]);
  useEffect(() => {
    const timer = window.setTimeout(() => onExpire(id), CRATER_MS);
    return () => window.clearTimeout(timer);
  }, [id, onExpire]);
  if (!plane) return null;
  const style = { left: point.x * 100 + '%', top: point.y * 100 + '%',
    '--crater': size + 'px', '--crater-duration': CRATER_MS + 'ms' } as CSSProperties;
  return createPortal(
    <div className="funeral-crater" style={style} aria-hidden="true">
      <svg viewBox="0 0 200 88" preserveAspectRatio="none" className="funeral-crater-ground">
        <defs>
          <radialGradient id={artId + '-scorch'} cx=".51" cy=".51" r=".52">
            <stop stopColor="#140d0b" stopOpacity=".82" />
            <stop offset=".57" stopColor="#3c261a" stopOpacity=".52" />
            <stop offset="1" stopColor="#332018" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={artId + '-rim'} x2=".1" y2="1">
            <stop stopColor="#251511" /><stop offset=".62" stopColor="#4d2d1e" /><stop offset="1" stopColor="#85543a" />
          </linearGradient>
          <radialGradient id={artId + '-bowl'} cx=".51" cy=".66" r=".65">
            <stop stopColor="#170b09" /><stop offset=".63" stopColor="#2b1612" /><stop offset="1" stopColor="#5b3323" />
          </radialGradient>
        </defs>
        <path fill={'url(#' + artId + '-scorch)'} d="M1 44 8 31 22 26 25 19 38 22 59 10 69 14 84 5 107 9 123 5 142 15 159 15 172 21 188 23 198 36 194 55 182 62 173 74 155 75 146 84 118 81 95 88 78 83 62 85 44 76 27 77 17 67 7 64Z" />
        <g fill="none" stroke="#301e17" strokeWidth="1.65" strokeLinejoin="round" opacity=".8">
          {CRACKS.map(d => <path key={d} d={d} />)}
        </g>
        <path fill={'url(#' + artId + '-rim)'} d={RIM} />
        <path fill={'url(#' + artId + '-bowl)'} d="M42 44 50 38 64 36 73 31 90 32 105 27 118 32 134 32 148 38 158 41 163 46 156 52 144 56 128 57 116 61 98 59 80 61 64 56 50 54 41 49Z" />
        <path d="m33 50 10 9 17 2 19 6 18-2 19 3 16-5 17-1 17-6 8-10-14 7-15 4-16 1-13 4-18-2-18 3-17-5-14-2Z" fill="#956348" opacity=".6" />
        <path d="m24 56 7 3-4 4-8-2zm145 8 9-5 4 3-5 5zM46 70l9-1 4 4-11 3zm71 1 7-1 4 4-10 3zm37-42 5-4 8 2-5 4z" fill="#6a4933" />
        <g className="funeral-crater-heat" fill="none" stroke="#ff9440" strokeWidth="1" strokeLinejoin="round">
          {CRACKS.map(d => <path key={d} d={d} />)}
          <path d="m42 47 10 6 12 2 17 6 17-2 18 2 12-4 17-1 11-4" stroke="#ffc66b" />
        </g>
        {burning && <g className="crimson-crater-flames">
          {[[62, 47, 1], [86, 53, .72], [108, 45, 1.15], [135, 49, .85]].map(([x, y, scale], i) =>
            <g key={x} transform={`translate(${x} ${y}) scale(${scale})`}>
              <g className="crimson-crater-flame" style={{ animationDelay: i * -.19 + 's' }}>
                <path d="M-8 0C-15-7-3-11-6-19c6 2 6 7 7 10 4-4 5-9 2-13C15-13 12-3 7 0Z" fill="#ff6426"/>
                <path d="M-3 0c-4-3-3-6 2-11 0 4 3 5 6 1C8-5 5-1 3 0Z" fill="#ffd66e"/>
              </g>
            </g>)}
        </g>}

      </svg>
    </div>,
    plane,
  );
}
