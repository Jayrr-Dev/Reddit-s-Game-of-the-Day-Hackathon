import { useEffect, useState, type CSSProperties } from 'react';
import front from '../../../assets/heroes/regions/colossus.webp';
import back from '../../../assets/heroes/regions/colossus-back.webp';
import frontCharge from '../../../assets/heroes/regions-attacks/colossus-charge-front-poses.webp';
import frontSlam from '../../../assets/heroes/regions/colossus-slam-front.webp';
import backSlam from '../../../assets/heroes/regions/colossus-slam-back.webp';
import { COLOSSUS_CHARGE_MS } from '../../../content/colossusMotion';
import './colossus-charge.css';

/** The front-view boss charges; the rear-facing summon keeps its existing attack. */
export function ColossusFigure({ rear, attacking, charging }: { rear?: boolean; attacking?: boolean; charging?: boolean }) {
  const [playing, setPlaying] = useState(false);
  const [chargeReady, setChargeReady] = useState(false);
  useEffect(() => {
    if (rear || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const atlas = new Image();
    atlas.onload = () => setChargeReady(true);
    atlas.src = frontCharge;
    return () => { atlas.onload = null; };
  }, [rear]);
  useEffect(() => {
    if (!attacking || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    setPlaying(true);
    const timer = window.setTimeout(() => setPlaying(false), 1060);
    return () => { window.clearTimeout(timer); setPlaying(false); };
  }, [attacking]);
  const showCharge = !rear && charging && chargeReady;
  return <div className="colossus-charge-stage size-full">
    <img src={playing ? (rear ? backSlam : frontSlam) : (rear ? back : front)}
      className="colossus-static size-full object-contain object-bottom" data-hero-visual-box="" alt="" draggable={false}/>
    {showCharge && <div className="colossus-charge-reel" data-colossus-charge="" aria-hidden="true"
      style={{ '--colossus-charge-poses': `url("${frontCharge}")`, '--colossus-charge-ms': `${COLOSSUS_CHARGE_MS}ms` } as CSSProperties}/>}
  </div>;
}
