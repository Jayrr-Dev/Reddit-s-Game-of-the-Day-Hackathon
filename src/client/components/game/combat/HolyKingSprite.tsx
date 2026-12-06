import type { CSSProperties } from 'react';
import type { HeroAction } from '../../../content/heroLooks';
import { HERO_ATTACK_MS } from '../../../hooks/useHeroTurn';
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
  return <div className="arturus-sprite-wrap" data-arturus-sprite="" aria-hidden="true">
    <div className="arturus-sprite" data-arturus-pose={pose} data-arturus-move={pose ? action?.moveName : undefined} style={{
      '--arturus-idle': `url("${idle}")`,
      '--arturus-pose-time': `${HERO_ATTACK_MS}ms`,
      ...(pose && { '--arturus-atlas': `url("${ATLAS[pose]}")` }),
    } as CSSProperties}>
      {pose && <div key={action?.moveName ?? pose} className="arturus-sprite-frames" />}
    </div>
  </div>;
}
