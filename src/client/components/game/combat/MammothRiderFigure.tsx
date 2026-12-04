import { useEffect, useState, type CSSProperties } from 'react';
import type { HeroAction } from '../../../content/heroLooks';
import buff from '../../../assets/heroes/regions-attacks/mammoth-rider-buff-poses.webp';
import swing from '../../../assets/heroes/regions-attacks/mammoth-rider-swing-poses.webp';
import charge from '../../../assets/heroes/regions-attacks/mammoth-rider-charge-poses.webp';
import { mammothMotionOf } from './mammothMotion';
import './mammoth-rider.css';

const ATLAS = { buff, swing, charge };

export function MammothRiderFigure({ src, action, onIdleError }: {
  src: string;
  action: HeroAction | null | undefined;
  onIdleError: () => void;
}) {
  const [ready, setReady] = useState<ReadonlySet<string>>(() => new Set());
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const images = Object.values(ATLAS).map(url => {
      const image = new Image();
      image.onload = () => setReady(previous => new Set([...previous, url]));
      image.src = url;
      return image;
    });
    return () => { for (const image of images) image.onload = null; };
  }, []);
  const phase = mammothMotionOf(action);
  const atlas = phase && ready.has(ATLAS[phase]) ? ATLAS[phase] : undefined;
  return <div className="regional-figure mammoth-rider-figure" data-regional-sprite="mammothRider" data-regional-weapon="mace">
    <img className="mammoth-rider-idle pointer-events-none size-full select-none object-contain object-bottom" src={src}
      data-hero-visual-box="" alt="" draggable={false} onError={onIdleError}/>
    {atlas && <div key={phase + ":" + action?.moveName} className="mammoth-rider-reel" data-mammoth-motion={phase}
      aria-hidden="true" style={{ '--mammoth-poses': `url("${atlas}")` } as CSSProperties}/>}
  </div>;
}
