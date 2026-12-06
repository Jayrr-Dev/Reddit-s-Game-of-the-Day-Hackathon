import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { HeroAction } from '../../../content/heroLooks';
import type { rosterPosesOf } from '../../../content/rosterAttackPoses';
import { HERO_ATTACK_MS } from '../../../hooks/useHeroTurn';
import { ProgressiveImg } from '../../ui/ProgressiveImage';

type PoseClip = NonNullable<ReturnType<typeof rosterPosesOf>>;

const SPRITE_CLASSES = 'pointer-events-none size-full select-none object-contain object-bottom';

/** Map an integer cell to a discrete background position in the atlas. */
const framePosition = (index: number, last: number) => `${100 * index / last}% 0%`;

/** Play a freshly mounted sequence once, stepping through authored poses without sliding the idle. */
function AttackPose({ clip }: { clip: PoseClip }) {
  const sprite = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!sprite.current?.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const last = clip.frames.length - 1;
    const keyframes: Keyframe[] = clip.frames.map((offset, index) => ({
      offset,
      backgroundPosition: framePosition(index, last),
      easing: 'steps(1, end)',
    }));
    keyframes.push({ offset: 1, backgroundPosition: framePosition(last, last) });
    const animation = sprite.current.animate(keyframes, { duration: HERO_ATTACK_MS, fill: 'both' });
    return () => animation.cancel();
  }, [clip]);
  return (
    <div className="flex size-full items-end justify-center" style={{ containerType: 'size' }} aria-hidden="true">
    <div ref={sprite} className="pointer-events-none select-none"
      style={{
        aspectRatio: clip.width / clip.height,
        width: `min(100cqw, ${100 * clip.width / clip.height}cqh)`,
        backgroundImage: `url("${clip.src}")`,
        backgroundSize: `${100 * clip.frames.length}% 100%`,
        backgroundPosition: framePosition(2, clip.frames.length - 1),
        backgroundRepeat: 'no-repeat',
      }} />
    </div>
  );
}

/** Approved art only: show the exact idle between explicit, action-matched paint-over frames. */
export function RosterAttackFigure({ idle, clip, action, onIdleError }: {
  idle: string;
  clip: PoseClip;
  action?: HeroAction | null | undefined;
  onIdleError: () => void;
}) {
  const [ready, setReady] = useState<string>();
  useEffect(() => {
    let active = true;
    const image = new Image();
    image.src = clip.src;
    void image.decode().then(() => { if (active) setReady(clip.src); }).catch(() => {});
    return () => { active = false; };
  }, [clip.src]);
  const moveName = action?.moveName;
  if (moveName && !action.isCharging && ready === clip.src && clip.moves.includes(moveName)) {
    return <AttackPose key={moveName} clip={clip} />;
  }
  return <ProgressiveImg aria-hidden="true" alt="" className={SPRITE_CLASSES}
    draggable={false} src={idle} onError={onIdleError} />;
}
