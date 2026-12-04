import { useEffect, useState, type CSSProperties } from 'react';
import idle from '../../../assets/heroes/regions/kuromori-summon-idle.webp';
import slam from '../../../assets/heroes/regions-attacks/kuromori-summon-poses.webp';
import './kuromori-summon.css';

/** Swap to the slam frame on the same combat beat as the damage. */
export function KuromoriSummonFigure({ windingUp, attack }: { windingUp?: boolean | undefined; attack?: string | undefined }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const atlas = new Image();
    atlas.onload = () => setReady(true);
    atlas.src = slam;
    return () => { atlas.onload = null; };
  }, []);
  const phase = windingUp ? 'windup' : attack ? 'impact' : undefined;
  return <span className="kuromori-summon-figure" data-kuromori-phase={phase}>
    <img src={idle} data-hero-visual-box="" alt="" draggable={false} />
    {ready && phase && <span key={phase + ':' + (attack ?? '')} className="kuromori-summon-poses" aria-hidden="true"
      style={{ '--kuromori-summon-poses': `url("${slam}")` } as CSSProperties}/>}
  </span>;
}
