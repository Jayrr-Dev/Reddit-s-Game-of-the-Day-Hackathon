import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { FIELD_ATTR, HERO_ANCHOR_ATTR, HERO_UID_ATTR, HERO_ROW_ATTR, type Point } from '../../../hooks/useCardDrag';
import { RIO_LIGHTNING_SHOCK, RIO_SKIES_SHOCK, rioSealUid, type RioSealPair } from '../../../../shared/game/rioAir';
import { Glyph } from '../../ui/Glyph';
import { Tooltip } from '../../ui/Tooltip';
import { INTENT_LOOK } from '../../../content/visuals';
import { playSound } from '../../../lib/gameAudio';
import { RIO_BOLT_TRAVEL_MS, rioBoltPath, rioLightningAnchorPair, type RioBolt, type RioSide } from '../../../lib/rioTwinMotion';
import { MagicCircle } from '../fx/MagicCircle';
import { POV_ANCHOR_ATTR } from './PovImpact';
import './rio-twin-magic.css';

const SIDES = ['left', 'right'] as const;
const RIO_RING_CHARGE_MS = 105;
const RIO_RING_FADE_MS = 640;
const LIGHTNING_TARGET_HINT = '\nTargetable by directly aimed ranged attacks and damage spells.';
const sealSeed = (side: RioSide): number => side === 'left' ? 421 : 422;

type SealAnchors = { field: Element; uid: string; y: number; x: Record<RioSide, number> };
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

function SealShards() {
  return <span className="rio-seal-shards" aria-hidden="true">
    {Array.from({ length: 12 }, (_, index) => {
      const angle = (index + .4) * Math.PI / 6;
      const x = Math.cos(angle);
      const y = Math.sin(angle);
      const travel = 24 + (index * 11 % 23);
      return <i key={index} style={{
        left: 50 + x * 39 + '%', top: 50 + y * 39 + '%',
        '--shard-x': x * travel + 'px', '--shard-y': y * travel + 'px',
        '--shard-angle': angle + 'rad', '--shard-spin': (index % 2 ? -1 : 1) * (28 + index * 13) + 'deg',
        '--shard-size': 7 + index % 5 + 'px',
      } as CSSProperties} />;
    })}
  </span>;
}

type SealTargeting = {
  ownerUid: number;
  broken: readonly RioSide[] | undefined;
  onTap: (uid: number) => void;
  aimOf: ((uid: number) => string) | undefined;
};
function RioLightningSeals({ aloft, targeting, pair = 'lightning' }: { aloft: boolean; targeting?: SealTargeting | undefined; pair?: RioSealPair }) {
  const small = pair === 'skies';
  const shock = small ? RIO_SKIES_SHOCK : RIO_LIGHTNING_SHOCK;
  const description = 'Applies Shock ' + shock + ' when Rio lands a hit.';
  const marker = useRef<HTMLSpanElement>(null);
  const airborneAtReveal = useRef(aloft);
  const [target, setTarget] = useState<SealAnchors>();
  useLayoutEffect(() => {
    const field = marker.current?.closest('[' + FIELD_ATTR + ']');
    const uid = marker.current?.closest('[' + HERO_UID_ATTR + ']')?.getAttribute(HERO_UID_ATTR);
    if (!field || uid === null || uid === undefined) return;
    const f = field.getBoundingClientRect();
    const actor = marker.current?.closest('[' + HERO_ANCHOR_ATTR + ']')?.getBoundingClientRect();
    const placed = airborneAtReveal.current && actor && f.width > 0 && f.height > 0;
    // Capture the cast in battlefield coordinates once. Neither Rio's subsequent
    // movement nor crossing from Aloft to ground can re-parent or move a seal.
    const x = placed ? (actor.left + actor.width * .5 - f.left) / f.width : .5;
    const y = placed ? (actor.top + actor.height * .34 - f.top) / f.height : .30;
    const spread = placed ? clamp(actor.width * .56 / f.width, .135, .24) : .18;
    // Put the lighter pair in its own vertical band, away from the larger seals.
    setTarget({ field, uid, x: small ? { left: .18, right: .82 } : rioLightningAnchorPair(x, spread),
      y: small ? .59 : clamp(y, .17, .42) });
  }, [small]);
  return <>
    <span hidden ref={marker} />
    {target && createPortal(
      <div className="rio-lightning-seals" data-rio-lightning-seals="" data-rio-seal-pair={pair} data-rio-drifting-seals-for={target.uid}>
        {SIDES.map(side => {
          const broken = targeting?.broken?.includes(side) ?? false;
          const uid = targeting && rioSealUid(targeting.ownerUid, side, pair);
          return <div key={side} className="rio-lightning-seal" data-side={side} data-rio-lightning-origin={broken ? undefined : side} data-rio-seal-broken={broken || undefined}
            role={targeting ? undefined : 'img'} aria-label={targeting ? undefined : side + ' seal: Shock ' + shock + ' when Rio lands a hit'}
            style={{ left: 100 * target.x[side] + '%', top: 100 * target.y + '%' }}>
            <div className="rio-lightning-seal__spin" aria-hidden="true">
              <MagicCircle complexity={small ? 'small' : 'large'} seed={sealSeed(side)} color={small ? '#fff0a7' : '#ffd44d'} isSpinning={false} />
            </div>
            {broken && <SealShards />}
            {!broken && <Tooltip opensOn="click" fitToViewport triggerClassName="rio-lightning-seal__intent" content={{ title: 'Shock ' + shock, description: description + (targeting ? LIGHTNING_TARGET_HINT : ''), look: INTENT_LOOK.shock }}>
              <button type="button" className="rio-lightning-seal__info" aria-label={small ? 'Inspect small seal intent' : 'Inspect seal intent'}>
                <Glyph name="bolt" className="size-4" />{shock}
              </button>
            </Tooltip>}
            {targeting && uid !== undefined && !broken && <button type="button" className="rio-lightning-seal__target"
              {...{ [HERO_UID_ATTR]: uid, [HERO_ROW_ATTR]: 'horizon' }} data-rio-seal-aim={targeting.aimOf?.(uid)}
              aria-label={side + (small ? ' small seal. Shock ' : ' seal. Shock ') + shock + ' when Rio lands a hit. Break with a direct shot or spell.'}
              onClick={event => { event.stopPropagation(); targeting.onTap(uid); }} />}
          </div>;
        })}
      </div>,
      target.field,
    )}
  </>;
}

const RIO_LIGHTNING_SUMMON_MS = 270;

/** The cast starts inside Rio's silhouette, not at either seal's eventual sky anchor. */
function RioLightningCast({ aloft, summoning, targeting }: { aloft: boolean; summoning: boolean; targeting?: SealTargeting | undefined }) {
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
  return revealed ? <RioLightningSeals aloft={aloft} targeting={targeting} /> : <div data-rio-lightning-summon-pulse="" aria-hidden="true" />;
}
/** Independent from Rio's pose so his pass through either circle doesn't pull it along. */
export const RioSkySeals = ({ skies, lightningCastTurn, lightningTargets, skiesCastTurn, skiesTargets, aloft, strike, summoning = false }: {
  skies: boolean; lightningCastTurn: number | undefined; lightningTargets?: SealTargeting | undefined;
  skiesCastTurn?: number | undefined; skiesTargets?: SealTargeting | undefined; aloft: boolean; summoning?: boolean; strike?: RioSide | undefined;
}) => (
  <>
    {skies && <div className="rio-sky-seals" data-rio-sky-seals="" data-rio-seals-aloft={aloft || undefined} aria-hidden="true">
      {SIDES.map((side, index) => <div key={side} className="rio-sky-seal" data-side={side} data-charging={strike === side || undefined}>
        <MagicCircle complexity="large" seed={419 + index} color="#ffe6a2" spinSpeed={.6} />
      </div>)}
    </div>}
    {lightningCastTurn !== undefined && <RioLightningCast key={'lightning-' + lightningCastTurn} aloft={aloft} summoning={summoning} targeting={lightningTargets} />}
    {skiesCastTurn !== undefined && <RioLightningSeals key={'skies-' + skiesCastTurn} aloft={aloft} targeting={skiesTargets} pair="skies" />}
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
        <MagicCircle complexity={streak.pair === 'skies' ? 'small' : 'large'} seed={sealSeed(streak.side)} color={streak.pair === 'skies' ? '#fff0a7' : '#ffd44d'} isSpinning={false} />
      </div>
    </div>
    <svg className="rio-twin-bolt" style={{ '--rio-bolt-draw-ms': (RIO_BOLT_TRAVEL_MS - RIO_RING_CHARGE_MS) + 'ms' } as CSSProperties} data-rio-twin-bolt={streak.side}
    data-rio-bolt-pair={streak.pair} data-rio-bolt-active={active || undefined} aria-hidden="true">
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
  const pair = bolt?.pair ?? 'lightning';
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
    const source = field?.querySelector<HTMLElement>('[data-rio-drifting-seals-for="' + uid + '"][data-rio-seal-pair="' + pair + '"] ' + ring);
    if (!source) return;
    const spin = source.querySelector('.rio-lightning-seal__spin');
    const rotation = spin?.getAnimations().find(item => (item as CSSAnimation).animationName === 'rio-ring-turn');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame = 0;
    let fired = false;
    lastDrawn.current = key;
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
      setStreaks(current => [...current, { key, uid, side, pair, from, ringAngle, ringSize: source.getBoundingClientRect().width, path: rioBoltPath(from, to, side) }]);
      playSound('shock', side === 'left' ? .94 : 1.06, pair === 'skies' ? .37 : .58);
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
  }, [key, side, uid, pair]);
  const remove = useCallback((expiredKey: string) => setStreaks(current => current.filter(item => item.key !== expiredKey)), []);
  return <>{streaks.map(streak => <RioBoltAfterglow key={streak.key} streak={streak} active={key === streak.key} onDone={remove} />)}</>;
}
