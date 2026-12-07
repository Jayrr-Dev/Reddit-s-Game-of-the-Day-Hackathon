import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import type { HeroAction } from '../../../content/heroLooks';
import type { rosterPayoffOf, rosterPosesOf } from '../../../content/rosterAttackPoses';
import { HERO_ATTACK_MS } from '../../../hooks/useHeroTurn';
import { ProgressiveImg } from '../../ui/ProgressiveImage';
import { OfficerTravelSmear } from './OfficerTravelSmear';

type PoseClip = NonNullable<ReturnType<typeof rosterPayoffOf> | ReturnType<typeof rosterPosesOf>>;

const SPRITE_CLASSES = 'pointer-events-none size-full select-none object-contain object-bottom';

/** Map an integer cell to a discrete background position in the atlas. */
const framePosition = (index: number, columns: number, rows: number) => {
  const x = columns > 1 ? (index % columns) * 100 / (columns - 1) : 0;
  const y = rows > 1 ? Math.floor(index / columns) * 100 / (rows - 1) : 0;
  return `${x}% ${y}%`;
};

/** Play a freshly mounted sequence once, stepping through authored poses without sliding the idle. */
function AttackPose({ clip }: { clip: PoseClip }) {
  const sprite = useRef<HTMLDivElement>(null);
  const columns = clip.columns ?? clip.frames.length;
  const rows = clip.rows ?? Math.ceil(clip.frames.length / columns);
  useLayoutEffect(() => {
    if (!sprite.current?.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const keyframes: Keyframe[] = clip.frames.map((offset, index) => ({
      offset,
      backgroundPosition: framePosition(clip.cells?.[index] ?? index, columns, rows),
      easing: 'steps(1, end)',
    }));
    keyframes.push({ offset: 1, backgroundPosition: framePosition(clip.cells?.at(-1) ?? clip.frames.length - 1, columns, rows) });
    const animation = sprite.current.animate(keyframes, { duration: HERO_ATTACK_MS, fill: 'both' });
    return () => animation.cancel();
  }, [clip, columns, rows]);
  return (
    <div className="flex size-full items-end justify-center" style={{ containerType: 'size' }} aria-hidden="true">
      <div className="pointer-events-none relative shrink-0 select-none"
        style={{
          aspectRatio: clip.width / clip.height,
          width: `min(${100 * (clip.span ?? 1)}cqw, ${100 * clip.width / clip.height}cqh)`,
        }}>
        <OfficerTravelSmear pose={clip.pose} />
        <div ref={sprite} data-roster-pose={clip.pose} className="absolute inset-0"
          style={{
            backgroundImage: `url("${clip.src}")`,
            backgroundSize: `${100 * columns}% ${100 * rows}%`,
            backgroundPosition: framePosition(clip.cells?.[clip.impactFrame ?? 2] ?? clip.impactFrame ?? 2, columns, rows),
            backgroundRepeat: 'no-repeat',
          }} />
      </div>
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
  return (
    <RosterPosePlayback clip={clip} action={action}>
      <ProgressiveImg aria-hidden="true" alt="" className={SPRITE_CLASSES}
        draggable={false} src={idle} onError={onIdleError} />
    </RosterPosePlayback>
  );
}

/** Preload a supplemental atlas; preserve the regular figure if its move is not playing. */
export function RosterPosePlayback({ clip, action, children }: {
  clip: PoseClip;
  action?: HeroAction | null | undefined;
  children: ReactNode;
}) {
  const [ready, setReady] = useState<PoseClip>();
  useEffect(() => {
    let active = true;
    const preload = (candidate: PoseClip) => {
      const image = new Image();
      image.src = candidate.src;
      void image.decode().then(
        () => {
          if (!active) return;
          const columns = candidate.columns ?? candidate.frames.length;
          const rows = candidate.rows ?? Math.ceil(candidate.frames.length / columns);
          if (image.naturalWidth === candidate.width * columns && image.naturalHeight === candidate.height * rows) {
            setReady(candidate);
          } else if (candidate.fallback) preload(candidate.fallback);
        },
        () => { if (active && candidate.fallback) preload(candidate.fallback); },
      );
    };
    preload(clip);
    return () => { active = false; };
  }, [clip]);
  const moveName = action?.moveName;
  if (moveName && !action.isCharging && ready && (ready === clip || ready === clip.fallback) && clip.moves.includes(moveName)) {
    return <AttackPose key={moveName} clip={ready} />;
  }
  return children;
}
