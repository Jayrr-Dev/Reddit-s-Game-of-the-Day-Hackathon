import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { FIELD_ATTR, HERO_UID_ATTR, type Point } from '../../../hooks/useCardDrag';
import { playSound } from '../../../lib/gameAudio';
import { rioBoltPath, type RioBolt, type RioSide } from '../../../lib/rioTwinMotion';
import { MagicCircle } from '../fx/MagicCircle';
import { POV_ANCHOR_ATTR } from './PovImpact';
import './rio-twin-magic.css';

const SIDES = ['left', 'right'] as const;

function RioLightningSeals({ aloft }: { aloft: boolean }) {
  const marker = useRef<HTMLSpanElement>(null);
  const [target, setTarget] = useState<{ field: Element; uid: string }>();
  useLayoutEffect(() => {
    if (!aloft) { setTarget(undefined); return; }
    const field = marker.current?.closest('[' + FIELD_ATTR + ']');
    const uid = marker.current?.closest('[' + HERO_UID_ATTR + ']')?.getAttribute(HERO_UID_ATTR);
    if (field && uid) setTarget({ field, uid });
  }, [aloft]);
  const seals = <div className="rio-lightning-seals" data-rio-lightning-seals="" data-rio-seals-aloft={aloft || undefined}
    data-rio-drifting-seals-for={aloft ? target?.uid : undefined} aria-hidden="true">
    {SIDES.map((side, index) => <div key={side} className="rio-lightning-seal" data-side={side} data-rio-lightning-origin={side}>
      <MagicCircle complexity="large" seed={421 + index} color="#ffd44d" spinSpeed={.5} />
    </div>)}
  </div>;
  return <>
    <span hidden ref={marker} />
    {aloft && target ? createPortal(seals, target.field) : seals}
  </>;
}

/** Independent from Rio's pose so his pass through either circle doesn't pull it along. */
export const RioSkySeals = ({ skies, lightning, aloft, strike }: { skies: boolean; lightning: boolean; aloft: boolean; strike?: RioSide | undefined }) => (
  <>
    {skies && <div className="rio-sky-seals" data-rio-sky-seals="" data-rio-seals-aloft={aloft || undefined} aria-hidden="true">
      {SIDES.map((side, index) => <div key={side} className="rio-sky-seal" data-side={side} data-charging={strike === side || undefined}>
        <MagicCircle complexity="large" seed={419 + index} color="#ffe6a2" spinSpeed={.6} />
      </div>)}
    </div>}
    {lightning && <RioLightningSeals aloft={aloft} />}
  </>
);

const center = (element: Element | null | undefined): Point | undefined => {
  const rect = element?.getBoundingClientRect();
  return rect && { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
};
type DrawnBolt = RioBolt & { path: string };

function RioBoltAfterglow({ streak, active, onDone }: { streak: DrawnBolt; active: boolean; onDone: (key: string) => void }) {
  useEffect(() => {
    // Match the CSS fade, even when the browser suspends CSS animations.
    const lifetime = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 290 : 630;
    const timer = window.setTimeout(() => onDone(streak.key), lifetime);
    return () => window.clearTimeout(timer);
  }, [streak.key, onDone]);
  return <svg className="rio-twin-bolt" data-rio-twin-bolt={streak.side}
    data-rio-bolt-active={active || undefined} aria-hidden="true">
    <path d={streak.path} pathLength={1} className="rio-twin-bolt__bloom" />
    <path d={streak.path} pathLength={1} className="rio-twin-bolt__light" />
    <path d={streak.path} pathLength={1} className="rio-twin-bolt__core" />
  </svg>;
}

/** Each engine cue adds one strike. The visual afterglow outlives its playback beat. */
export function RioTwinLightningLayer({ bolt }: { bolt: RioBolt | undefined }) {
  const [streaks, setStreaks] = useState<DrawnBolt[]>([]);
  const lastDrawn = useRef<string | undefined>(undefined);
  const key = bolt?.key;
  const side = bolt?.side;
  const uid = bolt?.uid;
  useLayoutEffect(() => {
    if (key === undefined) {
      lastDrawn.current = undefined;
      return;
    }
    if (side === undefined || uid === undefined || key === lastDrawn.current) return;
    const actor = document.querySelector(`[${HERO_UID_ATTR}="${uid}"]`);
    const field = actor?.closest('[' + FIELD_ATTR + ']');
    const ring = '[data-rio-lightning-origin="' + side + '"]';
    // Sample the currently transformed portal seal on the bolt's launch beat.
    const driftOrigin = field?.querySelector('[data-rio-drifting-seals-for="' + uid + '"] ' + ring);
    const from = center(driftOrigin ?? actor?.querySelector(ring));
    const to = center(document.querySelector(`[${POV_ANCHOR_ATTR}]`));
    if (!from || !to) return;
    lastDrawn.current = key;
    setStreaks(current => [...current, { key, uid, side, path: rioBoltPath(from, to, side) }]);
    playSound('shock', side === 'left' ? .94 : 1.06, .58);
  }, [key, side, uid]);
  const remove = useCallback((expiredKey: string) => setStreaks(current => current.filter(item => item.key !== expiredKey)), []);
  return <>{streaks.map(streak => <RioBoltAfterglow key={streak.key} streak={streak} active={key === streak.key} onDone={remove} />)}</>;
}
