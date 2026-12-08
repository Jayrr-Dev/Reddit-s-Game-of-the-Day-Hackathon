import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import rioHover from '../../../assets/heroes/rio-airborne-idle.webp';
import rioStill from '../../../assets/heroes/rio-airborne-still.webp';
import sheet from '../../../assets/heroes/rio-action-thundercry.webp';
import { rioFeatherFilter } from '../../../content/rioPalette';
import {
  RIO_THUNDERCRY_DURATION_MS, RIO_THUNDERCRY_HOLDS, RIO_THUNDERCRY_MOUTH,
  rioThundercryHold, type RioThundercryPhase,
} from '../../../content/rioThundercryMotion';
import { prefersReducedMotion } from '../../../lib/motion';
import { rioBoltPath } from '../../../lib/rioTwinMotion';
import { MagicCircle } from '../fx/MagicCircle';
import { POV_ANCHOR_ATTR } from './PovImpact';
import './rio-thundercry.css';

let ready: Promise<void> | undefined;
function decodeAtlas(): Promise<void> {
  if (!ready) {
    const image = new Image();
    image.src = sheet;
    ready = image.decode().catch(error => { ready = undefined; throw error; });
  }
  return ready;
}
export function preloadRioThundercry() {
  void decodeAtlas().catch(() => {});
}

export function RioThundercryMotion({ phase }: { phase: RioThundercryPhase }) {
  const frame = useRef<HTMLDivElement>(null);
  const origin = useRef<HTMLDivElement>(null);
  const [bolt, setBolt] = useState<{ path: string; layer: Element }>();
  const reduced = prefersReducedMotion();
  useLayoutEffect(() => {
    const art = frame.current;
    if (!art?.animate || reduced) return;
    const start = performance.now();
    let cancelled = false;
    let motion: Animation | undefined;
    void decodeAtlas().then(() => {
      if (cancelled || performance.now() - start >= RIO_THUNDERCRY_DURATION_MS) return;
      let elapsed = 0;
      const frames: Keyframe[] = RIO_THUNDERCRY_HOLDS.map((hold, index) => {
        const offset = elapsed / RIO_THUNDERCRY_DURATION_MS;
        elapsed += hold;
        return { offset, backgroundPosition: `${index % 3 * 50}% ${Math.floor(index / 3) * 50}%`, easing: 'steps(1,end)' };
      });
      frames.push({ ...frames.at(-1), offset: 1 });
      motion = art.animate(frames, { duration: RIO_THUNDERCRY_DURATION_MS, fill: 'both' });
      motion.currentTime = performance.now() - start;
      motion.onfinish = () => { delete art.dataset.rioThundercryFrame; };
      art.dataset.rioThundercryFrame = '';
    }).catch(() => {});
    return () => { cancelled = true; motion?.cancel(); delete art.dataset.rioThundercryFrame; };
  }, [reduced]);

  useLayoutEffect(() => {
    if (phase !== (reduced ? 'impact' : 'release')) return;
    const seal = origin.current;
    const layer = seal?.closest('.dueling-table');
    const destination = layer?.querySelector(`[${POV_ANCHOR_ATTR}]`);
    if (!seal || !layer || !destination || layer.closest('[inert]')) return;
    const from = seal.getBoundingClientRect();
    const to = destination.getBoundingClientRect();
    setBolt({ layer, path: rioBoltPath(
      { x: from.left + from.width / 2, y: from.top + from.height / 2 },
      { x: to.left + to.width / 2, y: to.top + to.height / 2 }, 'left'
    ) });
  }, [phase, reduced]);

  return <div className="rio-thundercry" data-rio-thundercry={phase} aria-hidden="true">
    <div className="rio-thundercry__square">
      <img className="rio-thundercry__fallback" src={reduced ? rioStill : rioHover} style={{ filter: rioFeatherFilter }} alt="" draggable={false} />
      <div ref={frame} className="rio-thundercry__frame" style={{ backgroundImage: `url("${sheet}")`, filter: rioFeatherFilter }} />
      <div ref={origin} className="rio-thundercry__seal" data-rio-thundercry-seal="" style={{ left: RIO_THUNDERCRY_MOUTH.x + '%', top: RIO_THUNDERCRY_MOUTH.y + '%' }}>
        <MagicCircle complexity="large" seed={643} color="#ffcf56" isSpinning={!reduced} spinSpeed={1.12} />
      </div>
    </div>
    {bolt && createPortal(
      <svg className="rio-thundercry__bolt" data-rio-thundercry-bolt={phase} aria-hidden="true"
        style={{ '--rio-thundercry-flight': rioThundercryHold('release') + 'ms' } as CSSProperties}>
        <path d={bolt.path} pathLength={1} className="rio-thundercry__bolt-aura" />
        <path d={bolt.path} pathLength={1} className="rio-thundercry__bolt-edge" />
        <path d={bolt.path} pathLength={1} className="rio-thundercry__bolt-core" />
      </svg>, bolt.layer)}
  </div>;
}
