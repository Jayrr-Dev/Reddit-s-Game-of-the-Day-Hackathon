import type { CSSProperties } from 'react';
import { CURIO_COIN_FACES, CURIO_WHEEL_LABELS } from '../../../shared/game/storyCurioLuck';
import './curioWagerVisual.css';

export const CURIO_WAGER_MS = 1200;

/** The replay result, not the animation, determines the face under the pointer. */
export function CurioWagerVisual({ kind, face, moving }: {
  kind: 'coin' | 'wheel'; face: number | undefined; moving: boolean;
}) {
  const angle = kind === 'coin' ? (face ?? 0) * 180 : -(face ?? 0) * 120;
  const style = {
    '--curio-wager-angle': angle + 'deg',
    '--curio-wager-time': CURIO_WAGER_MS + 'ms',
  } as CSSProperties;
  return <div className="curio-wager-prop" data-moving={moving || undefined} style={style} aria-hidden="true">
    {kind === 'coin' ? <div className="curio-wager-coin">
      {CURIO_COIN_FACES.map((name, index) => <div className="curio-wager-face" key={name}>
        <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2.2">
          {index === 0 ? <path d="M9 34 5 15l10 6 9-13 9 13 10-6-4 19ZM10 40h28" strokeLinejoin="round"/> :
            <path d="M24 4c1 13 7 19 20 20-13 1-19 7-20 20C23 31 17 25 4 24 17 23 23 17 24 4Z" strokeLinejoin="round"/>}
        </svg>
        <span>{name}</span>
      </div>)}
    </div> : <div className="curio-wager-wheel">
      <svg className="curio-wager-dial" viewBox="0 0 160 160">
        {CURIO_WHEEL_LABELS.map((label, index) => <g key={label} transform={'rotate(' + index * 120 + ' 80 80)'}>
          <path d="M80 80 19.38 45a70 70 0 0 1 121.24 0Z" fill={['#65461f', '#263e4e', '#563031'][index]} stroke="#ca9d60" strokeWidth="2"/>
          <text x="80" y="43" textAnchor="middle" fill="#fff0ce" fontSize="10" fontWeight="700">{label}</text>
        </g>)}
        <circle cx="80" cy="80" r="71" fill="none" stroke="#c39454" strokeWidth="5"/>
        <circle cx="80" cy="80" r="8" fill="#ddbc7a" stroke="#533719" strokeWidth="3"/>
      </svg>
      <svg className="curio-wager-pointer" viewBox="0 0 24 24"><path d="M3 3h18L12 22Z" fill="#ffe2a4" stroke="#2c1a10" strokeWidth="2"/></svg>
    </div>}
  </div>;
}
