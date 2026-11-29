import { useId, type CSSProperties } from 'react';
import { magicImpactScaleOf } from '../../../lib/effectScale';
import { seeded } from '../../../lib/seeded';
import './fire-impact.css';

const RAYS = [[-16, 1], [52, .85], [121, .72], [194, .95], [264, .8]] as const;

/** A hot contact flash with uneven flame jets, then embers and smoke. */
export function FireImpact({ id, damage }: { id: number; damage: number }) {
  const uid = useId();
  const rotation = Math.round(seeded(id, 7) * 45 - 22);
  return (
    <span className="fire-contact" data-fire-contact aria-hidden="true"
      style={{ '--fire-contact-size': magicImpactScaleOf(damage) } as CSSProperties}>
      <svg viewBox="0 0 160 160">
        <defs>
          <radialGradient id={uid + '-heat'}>
            <stop stopColor="#fffde4" /><stop offset=".26" stopColor="#fff098" />
            <stop offset=".58" stopColor="#fa6819" stopOpacity=".85" />
            <stop offset="1" stopColor="#e6310b" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={uid + '-jet'} x2="0" y2="1">
            <stop stopColor="#f44110" stopOpacity=".17" /><stop offset=".48" stopColor="#ff7b20" />
            <stop offset=".76" stopColor="#ffcc59" /><stop offset="1" stopColor="#fff8c9" />
          </linearGradient>
        </defs>
        <circle className="fire-contact-smoke" cx="80" cy="80" r="35" fill="none" stroke="#3e2422" strokeWidth="9"
          strokeOpacity=".56" strokeDasharray="16 8 9 11 18 5" />
        <g className="fire-contact-flames">
          <circle cx="80" cy="80" r="43" fill={'url(#' + uid + '-heat)'} />
          <g transform={'rotate(' + rotation + ' 80 80)'}>
            {RAYS.map(([angle, size]) => (
              <g key={angle} transform={'rotate(' + angle + ' 80 80) translate(80 80) scale(' + size + ')'}>
                <path d="M-9 9C-17-3-13-16-7-25c6-10 0-18 5-33 1 11 7 13 9 22 2 8-1 11 5 20C18-5 14 8 5 12Z"
                  fill={'url(#' + uid + '-jet)'} />
                <path d="M0 8c-6-5-6-14-3-20 3-6 6-10 5-18 8 11 0 16 5 27C9 4 4 9 0 8Z" fill="#fff4b7" />
              </g>
            ))}
          </g>
          <path d="M61 79 72 74 77 63 85 72 100 76 90 84 89 96 78 89 65 93 69 84Z" fill="#fff9d7" />
        </g>
        <g className="fire-contact-embers" strokeLinecap="round">
          {Array.from({ length: 19 }, (_, index) => {
            const angle = (index / 19) * 2 * Math.PI + seeded(id, index + 21) * .23;
            const r = 30 + seeded(id, index + 40) * 24;
            const d = 2 + seeded(id, index + 60) * 9;
            return <line key={index}
              x1={80 + Math.cos(angle) * r} y1={80 + Math.sin(angle) * r}
              x2={80 + Math.cos(angle) * (r + d)} y2={80 + Math.sin(angle) * (r + d)}
              stroke={index % 3 === 0 ? '#ffeb9e' : '#ff801f'} strokeWidth={index % 4 === 0 ? 2.4 : 1.25} />;
          })}
        </g>
      </svg>
    </span>
  );
}
