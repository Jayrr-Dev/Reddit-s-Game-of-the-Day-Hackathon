import { useEffect, useSyncExternalStore, type CSSProperties } from 'react';
import type { HeroAction } from '../../../content/heroLooks';
import { HERO_ATTACK_MS } from '../../../hooks/useHeroTurn';
import { ARTUS_EXECUTION_NAME, ARTUS_EXECUTION_WINDUP_NAME } from '../../../content/artusExecutionMotion';
import { isImageLoaded, loadFullImage, subscribeToImageLoads } from '../../../lib/imagePlaceholders';
import idle from '../../../assets/heroes/holy-king-arturus-idle.webp';
import overhead from '../../../assets/heroes/holy-king-arturus-overhead.webp';
import stab from '../../../assets/heroes/holy-king-arturus-stab.webp';
import raise from '../../../assets/heroes/holy-king-arturus-raise.webp';
import './holy-king-sprite.css';

const ATLAS = { overhead, stab, raise };

type KingPose = keyof typeof ATLAS | 'execution-windup' | 'execution-held' | 'execution-strike';
const poseFor = (action: HeroAction | null | undefined, executionReady: boolean): KingPose | undefined => {
  if (action?.moveName === ARTUS_EXECUTION_WINDUP_NAME) return 'execution-windup';
  if (action?.moveName === ARTUS_EXECUTION_NAME) return action.isCharging ? 'execution-held' : 'execution-strike';
  if (executionReady) return 'execution-held';
  if (action?.style === 'melee') return action.moveName === 'Oath of Judgment' ? 'stab' : 'overhead';
  if (action?.style === 'magic' || action?.isBuffing) return 'raise';
};

/** Art-only cues on the King's existing moves; combat timing and effects stay in the engine. */
export function HolyKingSprite({ action, executionReady = false }: { action?: HeroAction | null | undefined; executionReady?: boolean | undefined }) {
  const pose = poseFor(action, executionReady);
  const atlas = pose === 'execution-strike' ? ATLAS.overhead : pose === 'execution-held' || pose === 'execution-windup' ? ATLAS.raise : pose && ATLAS[pose];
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
      {poseReady && <div key={pose + ':' + (action?.moveName ?? '')} className="arturus-sprite-frames" />}
      {pose === 'execution-windup' && <span className="arturus-execution-notice" data-arturus-execution-notice="">!</span>}
    </div>
  </div>;
}
