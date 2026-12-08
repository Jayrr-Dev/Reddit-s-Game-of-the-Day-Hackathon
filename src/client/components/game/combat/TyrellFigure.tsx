import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { HeroAction } from '../../../content/heroLooks';
import { TYRELL_ATLAS_COLUMNS, TYRELL_PARRY_MS, tyrellClipMs, tyrellClipOf, tyrellFootworkKeyframes, tyrellFramePosition,
  tyrellParryClips, tyrellParryKeyframes, type TyrellFootworkSide } from '../../../content/tyrellMotion';
import { prefersReducedMotion } from '../../../lib/motion';

const atlases = import.meta.glob<string>('../../../assets/heroes/tyrell-*.webp', { eager: true, query: '?url', import: 'default' });
type Clip = NonNullable<ReturnType<typeof tyrellClipOf>>;
const atlasOf = (file: string): string | undefined => atlases['../../../assets/heroes/tyrell-' + file + '.webp'];

/** Play an authored attack or Block strip at its existing in-combat timing. */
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

/** Draw Tyrell and briefly replace his figure with an actual parry reaction on contact. */
export function TyrellFigure({ idle, action, parryBlocks = 0 }: {
  idle: string; action?: HeroAction | null | undefined; parryBlocks?: number | undefined;
}) {
  const [ready, setReady] = useState<ReadonlySet<string>>(() => new Set());
  const priorBlocks = useRef(parryBlocks);
  const base = useRef<HTMLDivElement>(null);
  const parry = useRef<HTMLDivElement>(null);
  const parryAnimations = useRef<Animation[]>([]);
  useLayoutEffect(() => {
    const clips = tyrellParryClips(priorBlocks.current, parryBlocks);
    priorBlocks.current = parryBlocks;
    if (!clips.length || !base.current?.animate || !parry.current?.animate || prefersReducedMotion()) return;
    const sources = clips.flatMap(clip => {
      const src = atlasOf(clip);
      return src && ready.has(src) ? [src] : [];
    });
    if (sources.length === 0) return;
    for (const animation of parryAnimations.current) animation.cancel();
    const duration = sources.length * TYRELL_PARRY_MS;
    parryAnimations.current = [
      base.current.animate([{ opacity: 0, easing: 'steps(1, end)' }, { opacity: 1 }], duration),
      parry.current.animate(tyrellParryKeyframes(sources), duration),
    ];
  }, [parryBlocks, ready]);
  useLayoutEffect(() => () => {
    for (const animation of parryAnimations.current) animation.cancel();
  }, []);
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
  const src = clip && atlasOf(clip.file);
  return <div className="relative size-full">
    <div ref={base} className="size-full">
      {clip && src && ready.has(src)
        ? <TyrellPose key={action?.tyrellPlayback ?? action?.playbackBeat ?? clip.file}
          src={src} clip={clip} footworkSide={action?.tyrellFootworkSide} />
        : <img data-tyrell-idle="" className="pointer-events-none size-full select-none object-contain object-bottom"
          src={idle} draggable={false} alt="" aria-hidden="true" />}
    </div>
    <div className="pointer-events-none absolute inset-0 flex items-end justify-center" style={{ containerType: 'size' }} aria-hidden="true">
      <div ref={parry} data-tyrell-parry="" className="shrink-0 select-none opacity-0"
        style={{ width: 'min(100cqw, 100cqh)', aspectRatio: '1', backgroundRepeat: 'no-repeat',
          backgroundSize: TYRELL_ATLAS_COLUMNS * 100 + '% 100%' }} />
    </div>
  </div>;
}
