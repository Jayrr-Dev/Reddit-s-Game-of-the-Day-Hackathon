import { useEffect, useSyncExternalStore, type CSSProperties } from 'react';
import type { HeroAction } from '../../../content/heroLooks';
import { HERO_ATTACK_MS } from '../../../hooks/useHeroTurn';
import { MagicCircle } from '../fx/MagicCircle';
import { ARTUS_EXECUTION_NAME, ARTUS_EXECUTION_STRIKE_MS, ARTUS_EXECUTION_WINDUP_MS, ARTUS_EXECUTION_WINDUP_NAME } from '../../../content/artusExecutionMotion';
import { isImageLoaded, loadFullImage, subscribeToImageLoads } from '../../../lib/imagePlaceholders';
import idle from '../../../assets/heroes/holy-king-arturus-idle.webp';
import overhead from '../../../assets/heroes/holy-king-arturus-overhead.webp';
import stab from '../../../assets/heroes/holy-king-arturus-stab.webp';
import raise from '../../../assets/heroes/holy-king-arturus-raise.webp';
import executionRaise from '../../../assets/heroes/holy-king-arturus-execution-raise.webp';
import executionStrike from '../../../assets/heroes/holy-king-arturus-execution-strike.webp';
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
  const atlas = pose === 'execution-strike' ? executionStrike : pose === 'execution-held' || pose === 'execution-windup' ? executionRaise : pose && ATLAS[pose];
  const poseReady = useSyncExternalStore(subscribeToImageLoads, () => Boolean(atlas && isImageLoaded(atlas)), () => false);
  useEffect(() => {
    // CSS backgrounds are otherwise requested only when the first action is rendered.
    // Decode the authored sheets as soon as Arturus appears, and retain the idle on failure.
    void loadFullImage(overhead);
    void loadFullImage(stab);
    void loadFullImage(raise);
    void loadFullImage(executionRaise);
    void loadFullImage(executionStrike);
  }, []);
  useEffect(() => {
    if (atlas) void loadFullImage(atlas);
  }, [atlas]);
  const channeling = pose === 'execution-windup' || pose === 'execution-held';
  return <div className="arturus-sprite-wrap" data-arturus-sprite="" aria-hidden="true">
    {channeling && <div className="arturus-execution-circle" data-arturus-execution-circle="">
      <MagicCircle complexity="large" seed={217} color="#f5fbff" placement="ground" spinSpeed={.62} />
    </div>}
    <div className="arturus-sprite" data-arturus-pose={poseReady ? pose : undefined} data-arturus-move={pose ? action?.moveName : undefined} style={{
      '--arturus-idle': `url("${idle}")`,
      '--arturus-windup-time': ARTUS_EXECUTION_WINDUP_MS + 'ms',
      '--arturus-pose-time': `${pose === 'execution-strike' ? ARTUS_EXECUTION_STRIKE_MS : HERO_ATTACK_MS}ms`,
      ...(poseReady && atlas && { '--arturus-atlas': `url("${atlas}")` }),
    } as CSSProperties}>
      {poseReady && <div key={pose + ':' + (action?.moveName ?? '')} className="arturus-sprite-frames" />}
      {channeling && poseReady && <svg viewBox="0 0 480 640" className="arturus-execution-blade" data-arturus-execution-blade="">
        {['M177 306 L174 145', 'M190 316 L190 153', 'M166 251 L229 126', 'M237 183 L361 115'].map((line, index) =>
          <g key={line} data-arturus-blade-cel={index}>
            <path d={line} className="arturus-execution-blade-glow" />
            <path d={line} className="arturus-execution-blade-current" />
          </g>)}
      </svg>}
      {pose === 'execution-windup' && <span className="arturus-execution-notice" data-arturus-execution-notice="">!</span>}
    </div>
  </div>;
}
