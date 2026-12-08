import { useId, type CSSProperties } from 'react';
import './rio-dive-claw.css';

const TALON_CUTS = [
  'M 3 19 Q 126 0 375 19 Q 448 26 508 43 Q 408 28 355 29 Q 118 18 3 19 Z',
  'M 24 47 Q 166 28 407 48 Q 467 55 530 76 Q 428 58 373 58 Q 179 44 24 47 Z',
  'M 55 76 Q 201 57 416 81 Q 462 89 506 110 Q 421 90 378 88 Q 201 73 55 76 Z',
] as const;

/** Brief, directional talon smear timed to the same contact as the dive hit and sound. */
export function RioDiveClaw({ impactMs }: { impactMs: number }) {
  const uid = useId();
  const smear = uid + '-smear';
  const color = uid + '-color';
  return <div className="rio-dive-claw" data-rio-dive-claw="" aria-hidden="true"
    style={{ '--rio-claw-delay': impactMs + 'ms' } as CSSProperties}>
    <svg viewBox="0 0 660 440" preserveAspectRatio="xMidYMid meet" className="rio-dive-claw__canvas">
      <defs>
        <filter id={smear} x="-20%" y="-65%" width="140%" height="230%">
          <feGaussianBlur stdDeviation="19 3.6" />
        </filter>
        <linearGradient id={color} x1="3%" x2="100%">
          <stop offset="0" stopColor="#fb693b" stopOpacity="0" />
          <stop offset=".2" stopColor="#f97046" stopOpacity=".76" />
          <stop offset=".56" stopColor="#fff7dd" />
          <stop offset=".78" stopColor="#ffc47d" />
          <stop offset="1" stopColor="#f66c35" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g transform="translate(198 150) rotate(28) scale(.72)">
        <g className="rio-dive-claw__smear" fill="#ff8a42" stroke="#ffb654" strokeWidth="9" filter={`url(#${smear})`}>
          {TALON_CUTS.map(cut => <path key={cut} d={cut} />)}
        </g>
        <g fill={`url(#${color})`}>
          {TALON_CUTS.map(cut => <path key={cut} d={cut} />)}
        </g>
      </g>
    </svg>
  </div>;
}
