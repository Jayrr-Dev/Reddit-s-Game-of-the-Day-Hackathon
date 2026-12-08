import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { HeroAction } from '../../../content/heroLooks';
import { TYRELL_ATLAS_COLUMNS, tyrellClipMs, tyrellClipOf, tyrellFootworkKeyframes, tyrellFramePosition, type TyrellFootworkSide } from '../../../content/tyrellMotion';
import { prefersReducedMotion } from '../../../lib/motion';

const atlases = import.meta.glob<string>('../../../assets/heroes/tyrell-*.webp', { eager: true, query: '?url', import: 'default' });
type Clip = NonNullable<ReturnType<typeof tyrellClipOf>>;

function TyrellPose({ src, clip, footworkSide }: { src: string; clip: Clip; footworkSide: TyrellFootworkSide | undefined }) {
  const layer = useRef<HTMLDivElement>(null);
  const rows = Math.ceil(clip.holds.length / TYRELL_ATLAS_COLUMNS);
  const total = tyrellClipMs(clip);
  useLayoutEffect(() => {
    if (!layer.current?.animate || prefersReducedMotion()) return;
    let preceding = 0;
    const keys: Keyframe[] = clip.holds.map((hold, i) => {
      const offset = preceding / total;
      preceding += hold;
      return { offset, backgroundPosition: tyrellFramePosition(i, rows), easing: 'steps(1, end)' };
    });
    keys.push({ offset: 1, backgroundPosition: tyrellFramePosition(clip.holds.length - 1, rows) });
    const timing = { duration: total, fill: 'both' } as const;
    const play = layer.current.animate(keys, timing);
    const footwork = footworkSide !== undefined
      ? layer.current.animate(tyrellFootworkKeyframes(clip, footworkSide), timing)
      : undefined;
    return () => { play.cancel(); footwork?.cancel(); };
  }, [clip, footworkSide, rows, total]);
  return <div className="flex size-full items-end justify-center" style={{ containerType: 'size' }} aria-hidden="true">
    <div ref={layer} data-tyrell-pose={clip.file} className="pointer-events-none shrink-0 select-none"
      style={{ width: 'min(100cqw, 100cqh)', aspectRatio: '1', backgroundImage: `url("${src}")`,
        backgroundSize: `${TYRELL_ATLAS_COLUMNS * 100}% ${rows * 100}%`, backgroundRepeat: 'no-repeat',
        backgroundPosition: tyrellFramePosition(clip.holds.length - 1, rows) }} />
  </div>;
}

export function TyrellFigure({ idle, action }: { idle: string; action?: HeroAction | null | undefined }) {
  const [ready, setReady] = useState<ReadonlySet<string>>(() => new Set());
  useEffect(() => {
    let mounted = true;
    for (const src of Object.values(atlases)) {
      const image = new Image();
      image.onload = () => {
        if (mounted) setReady(previous => previous.has(src) ? previous : new Set([...previous, src]));
      };
      image.src = src;
    }
    return () => { mounted = false; };
  }, []);
  const clip = tyrellClipOf(action?.moveName);
  const src = clip && atlases[`../../../assets/heroes/tyrell-${clip.file}.webp`];
  if (clip && src && ready.has(src)) return <TyrellPose key={action?.tyrellPlayback ?? action?.playbackBeat ?? clip.file}
    src={src} clip={clip} footworkSide={action?.tyrellFootworkSide} />;
  return <img data-tyrell-idle="" className="pointer-events-none size-full select-none object-contain object-bottom"
    src={idle} draggable={false} alt="" aria-hidden="true" />;
}
