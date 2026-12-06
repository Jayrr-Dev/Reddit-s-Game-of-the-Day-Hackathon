import { useId } from 'react';
import './disrupt-circle.css';

const RUNE_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315] as const;

// --- CURSE MARKS ---
/** Inner sigils: Disrupt's broken bolt, Enfeeble's snapped blade, Vex's cracked shield. */
const CURSE_MARKS = {
  disrupt: 'M60 30l13 17-7 7 9 6-15 30-13-17 7-7-9-6zM35 61l26-11-3 12 27-4',
  enfeeble: 'M48 32h24M60 32v20m0 10v26M48 76l12 12 12-12M50 60l20-6',
  vex: 'M60 30l24 9v19c0 16-10 27-24 34-14-7-24-18-24-34V39zM60 30l-5 18 9 8-6 12 4 24',
} as const;
export type CurseMark = keyof typeof CURSE_MARKS;

/** An ink-black seal with broken rings and a thin edge that reads on dark arenas. */
export const DisruptCircle = ({ active, stamp, variation = 0, compact = false, mark = 'disrupt' }: { active?: boolean; stamp?: string; variation?: number; compact?: boolean; mark?: CurseMark }) => {
  const shadow = useId();
  const seal = useId();
  return (
    <svg viewBox="0 0 120 120" className="disrupt-circle" data-disrupt-circle data-curse-mark={mark}
      data-disrupt-compact={compact || undefined} data-disrupt-active={active} data-disrupt-stamp={stamp !== undefined || undefined} aria-hidden="true">
      <defs>
        <radialGradient id={shadow}>
          <stop stopColor="#110e13" stopOpacity=".2" />
          <stop offset=".6" stopColor="#070509" stopOpacity=".42" />
          <stop offset="1" stopColor="#070509" stopOpacity="0" />
        </radialGradient>
        <g id={seal} fill="none" strokeLinejoin="round" strokeLinecap="round">
          <circle cx="60" cy="60" r="49" strokeDasharray="53 11 32 7" strokeDashoffset={variation * 4} />
          <circle cx="60" cy="60" r="38" strokeDasharray="13 8 2 5" strokeDashoffset={variation * -3} />
          {RUNE_ANGLES.map(angle => <path key={angle} transform={`rotate(${angle} 60 60)`}
            d="M60 4v10m-4 0h8m-7 9 3-4 3 4" />)}
          {stamp ? <path d={stamp} transform="translate(34 34) scale(2.16)" />
            : <path d={CURSE_MARKS[mark]} />}
        </g>
      </defs>
      {stamp && <circle cx="60" cy="60" r="44" fill="#120e17" fillOpacity=".92"/>}
      <circle cx="60" cy="60" r="60" fill={`url(#${shadow})`} />
      <use href={`#${seal}`} className="disrupt-circle-edge" strokeWidth="4.6" />
      <use href={`#${seal}`} stroke="#070509" strokeWidth="3" />
    </svg>
  );
};
