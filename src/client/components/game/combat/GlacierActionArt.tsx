import { useId, type CSSProperties, type ReactNode } from 'react';
import type { HeroId } from '../../../../shared/game/heroes';
import type { HeroAction } from '../../../content/heroLooks';
import { HERO_ATTACK_MS } from '../../../hooks/useHeroTurn';
import { GLACIER_PARTS, glacierActionOf } from './glacierAction';
import './glacier-action.css';

function PaintedParts({ id, src }: { id: HeroId; src: string }) {
  const key = useId();
  const paint = GLACIER_PARTS[id];
  if (!paint) return null;
  const { width, height, parts } = paint;
  return (
    <svg aria-hidden="true" className="glacier-painted-parts" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMax meet">
      <defs>
        <image id={`${key}-paint`} href={src} width={width} height={height} />
        <mask id={`${key}-body`} maskUnits="userSpaceOnUse" x="0" y="0" width={width} height={height}>
          <rect width={width} height={height} fill="white" />
          {parts.map(part => <path key={part.motion} d={part.outline} fill="black" />)}
        </mask>
        {parts.map(part => <clipPath key={part.motion} id={`${key}-${part.motion}`}><path d={part.outline} /></clipPath>)}
      </defs>
      <use href={`#${key}-paint`} mask={`url(#${key}-body)`} />
      {parts.flatMap(part => part.backing?.map(([outline, color]) => <path key={outline} d={outline} fill={color} />) ?? [])}
      {parts.map(part => <g key={part.motion} data-glacier-part={part.motion} style={{ transformOrigin: part.pivot }}>
        <use href={`#${key}-paint`} clipPath={`url(#${key}-${part.motion})`} />
        {part.motion === 'bow-limb' && (
          <g className="glacier-bow-draw" fill="none" strokeLinecap="round">
            <path d="M201 26 198 214 212 418" stroke="#dbc6a1" strokeWidth="2.5" />
            <path d="M198 214 244 204l-6-2m6 2-5 5" stroke="#e4eaf3" strokeWidth="3" />
          </g>
        )}
      </g>)}
    </svg>
  );
}

export function GlacierActionArt({ id, src, action, children }: {
  id: HeroId;
  src: string;
  action: HeroAction | null | undefined;
  children: ReactNode;
}) {
  const motion = glacierActionOf(id, action?.style);
  if (!motion) return children;
  return (
    <div className="glacier-action-art" data-glacier-action={motion} data-glacier-move={action?.moveName}
      style={{ '--glacier-action-time': `${HERO_ATTACK_MS}ms` } as CSSProperties}>
      <div className="glacier-action-body">
        {children}
        {motion !== 'brace' && <PaintedParts id={id} src={src} />}
      </div>
      {motion === 'mammoth' && <div className="glacier-mammoth-snow" aria-hidden="true"><i /><i /><i /><i /><i /></div>}
    </div>
  );
}
