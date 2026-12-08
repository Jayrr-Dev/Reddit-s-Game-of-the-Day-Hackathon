import { useEffect, useSyncExternalStore, type CSSProperties } from 'react';
import type { HeroAction } from '../../../content/heroLooks';
import { HERO_ATTACK_MS } from '../../../hooks/useHeroTurn';
import { isImageLoaded, loadFullImage, subscribeToImageLoads } from '../../../lib/imagePlaceholders';
import idle from '../../../assets/heroes/holy-king-arturus-idle.webp';
import overhead from '../../../assets/heroes/holy-king-arturus-overhead.webp';
import stab from '../../../assets/heroes/holy-king-arturus-stab.webp';
import raise from '../../../assets/heroes/holy-king-arturus-raise.webp';
import './holy-king-sprite.css';

const ATLAS = { overhead, stab, raise };

const poseFor = (action: HeroAction | null | undefined): keyof typeof ATLAS | undefined => {
  if (action?.style === 'melee') return action.moveName === 'Oath of Judgment' ? 'stab' : 'overhead';
  if (action?.style === 'magic' || action?.isBuffing) return 'raise';
};

/** Art-only cues on the King's existing moves; combat timing and effects stay in the engine. */
export function HolyKingSprite({ action }: { action?: HeroAction | null | undefined }) {
  const pose = poseFor(action);
  const atlas = pose && ATLAS[pose];
  const poseReady = useSyncExternalStore(subscribeToImageLoads, () => Boolean(atlas && isImageLoaded(atlas)), () => false);
  useEffect(() => {
    // CSS backgrounds are otherwise requested only when the first action is rendered.
    // Decode the authored sheets as soon as Arturus appears, and retain the idle on failure.
    void loadFullImage(overhead);
    void loadFullImage(stab);
    void loadFullImage(raise);
  }, []);
  useEffect(() => {
    if (atlas) void loadFullImage(atlas);
  }, [atlas]);
  return <div className="arturus-sprite-wrap" data-arturus-sprite="" aria-hidden="true">
    <div className="arturus-sprite" data-arturus-pose={poseReady ? pose : undefined} data-arturus-move={pose ? action?.moveName : undefined} style={{
      '--arturus-idle': `url("${idle}")`,
      '--arturus-pose-time': `${HERO_ATTACK_MS}ms`,
      ...(poseReady && atlas && { '--arturus-atlas': `url("${atlas}")` }),
    } as CSSProperties}>
      {poseReady && <div key={action?.moveName ?? pose} className="arturus-sprite-frames" />}
    </div>
  </div>;
}
