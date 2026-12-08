import { useLayoutEffect, useRef, useState } from 'react';
import { HERO_UID_ATTR, type Point } from '../../../hooks/useCardDrag';
import { playSound } from '../../../lib/gameAudio';
import { rioBoltPath, type RioBolt, type RioSide } from '../../../lib/rioTwinMotion';
import { MagicCircle } from '../fx/MagicCircle';
import { POV_ANCHOR_ATTR } from './PovImpact';
import './rio-twin-magic.css';

const SIDES = ['left', 'right'] as const;

/** Independent from Rio's pose so his pass through either circle doesn't pull it along. */
export const RioSkySeals = ({ skies, lightning, strike }: { skies: boolean; lightning: boolean; strike?: RioSide | undefined }) => (
  <>
    {skies && <div className="rio-sky-seals" data-rio-sky-seals="" aria-hidden="true">
      {SIDES.map((side, index) => <div key={side} className="rio-sky-seal" data-side={side} data-charging={strike === side || undefined}>
        <MagicCircle complexity="large" seed={419 + index} color="#ffe6a2" spinSpeed={.6} />
      </div>)}
    </div>}
    {lightning && <div className="rio-lightning-seals" data-rio-lightning-seals="" aria-hidden="true">
      {SIDES.map((side, index) => <div key={side} className="rio-lightning-seal" data-side={side} data-rio-lightning-origin={side}>
        <MagicCircle complexity="large" seed={421 + index} color="#ffd44d" spinSpeed={.5} />
      </div>)}
    </div>}
  </>
);

const center = (element: Element | null | undefined): Point | undefined => {
  const rect = element?.getBoundingClientRect();
  return rect && { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
};

/** One viewport-space bolt for one explicit engine cue; no timer fires another. */
export function RioTwinLightningStrike({ bolt }: { bolt: RioBolt }) {
  const [path, setPath] = useState<string>();
  const sounded = useRef(false);
  useLayoutEffect(() => {
    const actor = document.querySelector(`[${HERO_UID_ATTR}="${bolt.uid}"]`);
    const circle = actor?.querySelector(`[data-rio-lightning-origin="${bolt.side}"]`);
    const from = center(circle);
    const to = center(document.querySelector(`[${POV_ANCHOR_ATTR}]`));
    if (!from || !to) return;
    setPath(rioBoltPath(from, to, bolt.side));
  }, [bolt.uid, bolt.side]);
  useLayoutEffect(() => {
    if (!path || sounded.current) return;
    sounded.current = true;
    playSound('shock', bolt.side === 'left' ? .94 : 1.06, .58);
  }, [path, bolt.side]);
  return path ? <svg className="rio-twin-bolt" data-rio-twin-bolt={bolt.side} aria-hidden="true">
    <path d={path} pathLength={1} className="rio-twin-bolt__light" />
    <path d={path} pathLength={1} className="rio-twin-bolt__core" />
  </svg> : null;
}
