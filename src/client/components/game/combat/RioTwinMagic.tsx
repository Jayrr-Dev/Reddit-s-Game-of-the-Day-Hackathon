import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { FIELD_ATTR, HERO_UID_ATTR, type Point } from '../../../hooks/useCardDrag';
import { playSound } from '../../../lib/gameAudio';
import { RIO_BOLT_TRAVEL_MS, rioBoltPath, type RioBolt, type RioSide } from '../../../lib/rioTwinMotion';
import { MagicCircle } from '../fx/MagicCircle';
import { POV_ANCHOR_ATTR } from './PovImpact';
import './rio-twin-magic.css';

const SIDES = ['left', 'right'] as const;
const RIO_RING_CHARGE_MS = 105;
const RIO_RING_FADE_MS = 640;
const RIO_RING_REFORM_MS = 170;
const sealSeed = (side: RioSide): number => side === 'left' ? 421 : 422;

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
    {SIDES.map(side => <div key={side} className="rio-lightning-seal" data-side={side} data-rio-lightning-origin={side}>
      <div className="rio-lightning-seal__spin"><MagicCircle complexity="large" seed={sealSeed(side)} color="#ffd44d" isSpinning={false} /></div>
    </div>)}
  </div>;
  return <>
    <span hidden ref={marker} />
    {aloft && target ? createPortal(seals, target.field) : seals}
  </>;
}

const RIO_LIGHTNING_SUMMON_MS = 270;

/** The cast starts inside Rio's silhouette, not at either seal's eventual sky anchor. */
function RioLightningCast({ aloft, summoning }: { aloft: boolean; summoning: boolean }) {
  const [revealed, setRevealed] = useState(!summoning);
  const screeched = useRef(false);
  useLayoutEffect(() => {
    if (revealed) return;
    if (!screeched.current) {
      screeched.current = true;
      playSound('griffonTakeoff', 1.02, .85);
    }
    const timer = window.setTimeout(() => setRevealed(true), RIO_LIGHTNING_SUMMON_MS);
    return () => window.clearTimeout(timer);
  }, [revealed]);
  return revealed ? <RioLightningSeals aloft={aloft} /> : <div data-rio-lightning-summon-pulse="" aria-hidden="true" />;
}
/** Independent from Rio's pose so his pass through either circle doesn't pull it along. */
export const RioSkySeals = ({ skies, lightning, aloft, strike, summoning = false }: { skies: boolean; lightning: boolean; aloft: boolean; summoning?: boolean; strike?: RioSide | undefined }) => (
  <>
    {skies && <div className="rio-sky-seals" data-rio-sky-seals="" data-rio-seals-aloft={aloft || undefined} aria-hidden="true">
      {SIDES.map((side, index) => <div key={side} className="rio-sky-seal" data-side={side} data-charging={strike === side || undefined}>
        <MagicCircle complexity="large" seed={419 + index} color="#ffe6a2" spinSpeed={.6} />
      </div>)}
    </div>}
    {lightning && <RioLightningCast aloft={aloft} summoning={summoning} />}
  </>
);

const center = (element: Element | null | undefined): Point | undefined => {
  const rect = element?.getBoundingClientRect();
  return rect && { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
};
type DrawnBolt = RioBolt & { path: string; from: Point; ringSize: number; ringAngle: string };

function RioBoltAfterglow({ streak, active, onDone }: { streak: DrawnBolt; active: boolean; onDone: (key: string) => void }) {
  useEffect(() => {
    // Match the CSS fade, even when the browser suspends CSS animations.
    const lifetime = RIO_RING_FADE_MS + 20;
    const timer = window.setTimeout(() => onDone(streak.key), lifetime);
    return () => window.clearTimeout(timer);
  }, [streak.key, onDone]);
  return <>
    <div className="rio-lightning-ring-echo" data-rio-ring-echo={streak.side} aria-hidden="true"
      style={{ left: streak.from.x, top: streak.from.y, width: streak.ringSize, animationDuration: RIO_RING_FADE_MS + 'ms' }}>
      <div className="rio-lightning-ring-echo__art" style={{ transform: streak.ringAngle }}>
        <MagicCircle complexity="large" seed={sealSeed(streak.side)} color="#ffd44d" isSpinning={false} />
      </div>
    </div>
    <svg className="rio-twin-bolt" style={{ '--rio-bolt-draw-ms': (RIO_BOLT_TRAVEL_MS - RIO_RING_CHARGE_MS) + 'ms' } as CSSProperties} data-rio-twin-bolt={streak.side}
    data-rio-bolt-active={active || undefined} aria-hidden="true">
    <path d={streak.path} pathLength={1} className="rio-twin-bolt__bloom" />
    <path d={streak.path} pathLength={1} className="rio-twin-bolt__light" />
    <path d={streak.path} pathLength={1} className="rio-twin-bolt__core" />
    </svg>
  </>;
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
    const driftOrigin = field?.querySelector<HTMLElement>('[data-rio-drifting-seals-for="' + uid + '"] ' + ring);
    const source = driftOrigin ?? actor?.querySelector<HTMLElement>(ring);
    if (!source) return;
    const spin = source.querySelector('.rio-lightning-seal__spin');
    const rotation = spin?.getAnimations().find(item => (item as CSSAnimation).animationName === 'rio-ring-turn');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame = 0;
    let fired = false;
    lastDrawn.current = key;
    delete source.dataset.rioSealSpent;
    source.dataset.rioSealCharging = key;
    const started = performance.now();
    const accelerate = (now: number) => {
      const progress = Math.max(0, Math.min(1, (now - started) / RIO_RING_CHARGE_MS));
      rotation?.updatePlaybackRate(1 + 18 * progress * progress);
      if (progress < 1) frame = window.requestAnimationFrame(accelerate);
    };
    if (!reduced && rotation?.updatePlaybackRate) frame = window.requestAnimationFrame(accelerate);
    const launch = window.setTimeout(() => {
      fired = true;
      window.cancelAnimationFrame(frame);
      const from = center(source);
      const to = center(document.querySelector('[' + POV_ANCHOR_ATTR + ']'));
      const ringAngle = spin ? getComputedStyle(spin).transform : 'none';
      rotation?.updatePlaybackRate?.(1);
      delete source.dataset.rioSealCharging;
      if (!from || !to) return;
      source.dataset.rioSealSpent = key;
      setStreaks(current => [...current, { key, uid, side, from, ringAngle, ringSize: source.getBoundingClientRect().width, path: rioBoltPath(from, to, side) }]);
      playSound('shock', side === 'left' ? .94 : 1.06, .58);
      // A still-active circle reforms after the fading echo. A new cue may reform it sooner.
      window.setTimeout(() => { if (source.dataset.rioSealSpent === key) delete source.dataset.rioSealSpent; }, RIO_RING_FADE_MS + RIO_RING_REFORM_MS);
    }, RIO_RING_CHARGE_MS);
    return () => {
      window.clearTimeout(launch);
      window.cancelAnimationFrame(frame);
      if (!fired && source.dataset.rioSealCharging === key) {
        delete source.dataset.rioSealCharging;
        rotation?.updatePlaybackRate?.(1);
        if (lastDrawn.current === key) lastDrawn.current = undefined;
      }
    };
  }, [key, side, uid]);
  const remove = useCallback((expiredKey: string) => setStreaks(current => current.filter(item => item.key !== expiredKey)), []);
  return <>{streaks.map(streak => <RioBoltAfterglow key={streak.key} streak={streak} active={key === streak.key} onDone={remove} />)}</>;
}
