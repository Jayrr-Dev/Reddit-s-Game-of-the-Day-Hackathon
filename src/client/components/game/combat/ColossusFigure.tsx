import { useEffect, useState } from 'react';
import front from '../../../assets/heroes/regions/colossus.webp';
import back from '../../../assets/heroes/regions/colossus-back.webp';
import frontSlam from '../../../assets/heroes/regions/colossus-slam-front.webp';
import backSlam from '../../../assets/heroes/regions/colossus-slam-back.webp';

/** Each perspective has a painted attack. The static originals remain the idle pose. */
export function ColossusFigure({ rear, attacking }: { rear?: boolean; attacking?: boolean }) {
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!attacking || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    setPlaying(true);
    const timer = window.setTimeout(() => setPlaying(false), 1060);
    return () => { window.clearTimeout(timer); setPlaying(false); };
  }, [attacking]);
  return <img src={playing ? rear ? backSlam : frontSlam : rear ? back : front}
    className="size-full object-contain object-bottom" data-hero-visual-box="" alt="" draggable={false}/>;
}
