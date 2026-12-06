import { useEffect, useState, type CSSProperties } from 'react';
import front from '../../../assets/heroes/regions/colossus.webp';
import back from '../../../assets/heroes/regions/colossus-back.webp';
import frontCharge from '../../../assets/heroes/regions-attacks/colossus-charge-front-poses.webp';
import frontSlam from '../../../assets/heroes/regions/colossus-slam-front.webp';
import backSlam from '../../../assets/heroes/regions/colossus-slam-back.webp';
import { COLOSSUS_CHARGE_MS } from '../../../content/colossusMotion';
import './colossus-charge.css';

function ColossusSprite({ rear, attacking }: { rear: boolean; attacking: boolean }) {
  const [playing, setPlaying] = useState(() =>
    attacking && !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => setPlaying(false), 1060);
    return () => window.clearTimeout(timer);
  }, [playing]);
  return <img src={playing ? (rear ? backSlam : frontSlam) : (rear ? back : front)}
    className={rear ? 'block w-full h-auto aspect-[2/3] object-contain object-bottom' : 'colossus-static size-full object-contain object-bottom'}
    data-hero-visual-box="" alt="" draggable={false} />;
}

/** Only the front-view boss needs a charge container. The summon supplies its own intrinsic height. */
export function ColossusFigure({ rear = false, attacking = false, charging }: { rear?: boolean; attacking?: boolean; charging?: boolean }) {
  const [chargeReady, setChargeReady] = useState(false);
  useEffect(() => {
    if (rear || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const atlas = new Image();
    atlas.onload = () => setChargeReady(true);
    atlas.src = frontCharge;
    return () => { atlas.onload = null; };
  }, [rear]);
  const sprite = <ColossusSprite key={attacking ? 'slam' : 'idle'} rear={rear} attacking={attacking} />;
  if (rear) return sprite;

  return <div className="colossus-charge-stage size-full">
    {sprite}
    {charging && chargeReady && <div className="colossus-charge-reel" data-colossus-charge="" aria-hidden="true"
      style={{ '--colossus-charge-poses': `url("${frontCharge}")`, '--colossus-charge-ms': `${COLOSSUS_CHARGE_MS}ms` } as CSSProperties}>
      <span className="colossus-charge-trail" />
    </div>}
  </div>;
}
