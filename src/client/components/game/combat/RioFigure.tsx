import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import rioIdle from '../../../assets/heroes/rio-grounded.webp';
import rioAirborneIdle from '../../../assets/heroes/rio-airborne-idle.webp';
import rioAirborneStill from '../../../assets/heroes/rio-airborne-still.webp';
import attackAtlas from '../../../assets/heroes/rio-action-attack.webp';
import chargeAtlas from '../../../assets/heroes/rio-action-charge.webp';
import takeoffAtlas from '../../../assets/heroes/rio-action-dive.webp';
import smiteAtlas from '../../../assets/heroes/rio-action-smite.webp';
import type { HeroAction } from '../../../content/heroLooks';
import { RIO_POSES, rioPoseOf, type RioPose } from '../../../content/rioMotion';
import { prefersReducedMotion } from '../../../lib/motion';
import { tyrellFramePosition as atlasFramePosition } from '../../../content/tyrellMotion';

const atlases = { attack: attackAtlas, charge: chargeAtlas, takeoff: takeoffAtlas, smite: smiteAtlas };
const imgClass = 'pointer-events-none size-full select-none object-contain object-bottom';

function RioPosePlayback({ pose, aloft }: { pose: RioPose; aloft: boolean }) {
  const layer = useRef<HTMLDivElement>(null);
  const holds = RIO_POSES[pose];
  useLayoutEffect(() => {
    if (!layer.current?.animate || prefersReducedMotion()) return;
    const total = holds.reduce<number>((sum, hold) => sum + hold, 0);
    let elapsed = 0;
    const frames: Keyframe[] = holds.map((hold, index) => {
      const offset = elapsed / total;
      elapsed += hold;
      return { offset, backgroundPosition: atlasFramePosition(index, 2), easing: 'steps(1,end)' };
    });
    frames.push({ offset: 1, backgroundPosition: atlasFramePosition(holds.length - 1, 2) });
    const playback = layer.current.animate(frames, { duration: total, fill: 'both' });
    return () => playback.cancel();
  }, [holds]);

  return <div className="flex size-full items-end justify-center" style={{ containerType: 'size' }} aria-hidden="true">
    <div ref={layer} data-rio-pose={pose} className="pointer-events-none shrink-0 select-none"
      style={{ width: 'min(100cqw, 100cqh)', aspectRatio: '1', backgroundImage: 'url("' + atlases[pose] + '")',
        backgroundSize: '300% 200%', backgroundRepeat: 'no-repeat',
        backgroundPosition: atlasFramePosition(holds.length - 1, 2),
        translate: pose === 'smite' && !aloft ? '0 15%' : undefined }} />
  </div>;
}

export function RioFigure({ action, aloft }: { action?: HeroAction | null | undefined; aloft?: boolean | undefined }) {
  const [ready, setReady] = useState<ReadonlySet<RioPose>>(() => new Set());
  useEffect(() => {
    let live = true;
    for (const pose of Object.keys(atlases) as RioPose[]) {
      const img = new Image();
      img.onload = () => {
        if (live) setReady(previous => previous.has(pose) ? previous : new Set([...previous, pose]));
      };
      img.src = atlases[pose];
    }
    return () => { live = false; };
  }, []);
  const pose = rioPoseOf(action);
  if (pose && ready.has(pose)) {
    return <RioPosePlayback key={action?.playbackBeat ?? pose} pose={pose} aloft={!!aloft} />;
  }
  if (aloft) return <picture className="pointer-events-none block size-full" data-rio-airborne-idle="" aria-hidden="true">
    <source media="(prefers-reduced-motion: reduce)" srcSet={rioAirborneStill} />
    <img className={imgClass} alt="" draggable={false} src={rioAirborneIdle} />
  </picture>;
  return <img data-rio-ground-idle="" className={imgClass} src={rioIdle} draggable={false} alt="" aria-hidden="true" />;
}
