import { useEffect, useState, type CSSProperties } from 'react';
import type { HeroAction } from '../../../content/heroLooks';
import { HERO_ATTACK_MS, HERO_SHOT_RELEASE_MS } from '../../../hooks/useHeroTurn';
import idle from '../../../assets/heroes/woodland-archers/lysa-faceted-idle.webp';
import poses from '../../../assets/heroes/woodland-archers/lysa-faceted-atlas.webp';
import './lysa-sprite.css';

export function LysaSprite({ action }: { action: HeroAction | null | undefined }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const image = new Image();
    image.src = poses;
    let cancelled = false;
    void image.decode().then(() => { if (!cancelled) setReady(true); }).catch(() => {});
    return () => { cancelled = true; };
  }, []);
  const shot = action?.style === 'range' && !action.isCharging;
  const cue = ready && shot ? 'shot' : ready && action?.moveName === 'Snare' && !action.isCharging ? 'snare' : undefined;
  return <div className="lysa-figure" data-archer-sprite="lysa" data-shooting={shot || undefined} aria-hidden="true">
    <img className="lysa-idle" data-lysa-hide={cue} src={idle} alt="" draggable={false} />
    {cue && <div key={action?.moveName ?? cue} className="lysa-pose" data-lysa-pose={cue} data-lysa-move={action?.moveName}
      style={{
        backgroundImage: `url("${poses}")`,
        '--lysa-release': HERO_SHOT_RELEASE_MS + 'ms',
        '--lysa-settle': HERO_ATTACK_MS - HERO_SHOT_RELEASE_MS + 'ms',
        '--lysa-duration': HERO_ATTACK_MS + 'ms',
      } as CSSProperties} />}
    <span data-archer-arrow-origin className="lysa-arrow-origin" />
  </div>;
}
