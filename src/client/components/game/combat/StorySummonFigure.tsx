import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ProgressiveImg } from '../../ui/ProgressiveImage';
import type { StorySummonMotionId } from './storySummonMotion';
import './storySummonFigure.css';

const sprites = import.meta.glob<string>('../../../assets/heroes/story-summons/summon-*.webp', {
  eager: true, query: '?url&no-inline', import: 'default',
});

const imagePath = (id: StorySummonMotionId, frame: 'rear' | 'action') =>
  sprites['../../../assets/heroes/story-summons/summon-' + id.replace(/[A-Z]/g, letter => '-' + letter.toLowerCase()) + '-' + frame + '.webp'];

/** Swap only after the supplied sprite or strip has decoded to the expected grid. */
function useSummonSprite(src: string | undefined, width: number) {
  const [loaded, setLoaded] = useState<string>();
  useEffect(() => {
    if (!src) return;
    const image = new Image();
    image.src = src;
    let active = true;
    void image.decode().then(() => {
      if (active && image.naturalWidth === width && image.naturalHeight === 256) setLoaded(src);
    }, () => { /* Keep the approved prior fallback if the asset is missing. */ });
    return () => { active = false; };
  }, [src, width]);
  return loaded === src ? loaded : undefined;
}

/** A cue is consumed once even when the same field snapshots are committed again. */
export function StorySummonFigure({ id, windup = false, event, children }: {
  id: StorySummonMotionId; windup?: boolean; event?: string | undefined; children: ReactNode;
}) {
  const rear = useSummonSprite(imagePath(id, 'rear'), 256);
  const action = useSummonSprite(imagePath(id, 'action'), 768);
  const consumed = useRef(new Set<string>());
  const [playback, setPlayback] = useState<string>();
  useEffect(() => {
    if (!windup && (!action || !event || consumed.current.has(event))) return;
    const frame = requestAnimationFrame(() => {
      if (windup) { setPlayback(undefined); return; }
      if (event && !consumed.current.has(event)) {
        consumed.current.add(event);
        setPlayback(event);
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [action, event, windup]);
  if (!rear || !action) return children;

  const phase = windup ? 'windup' : playback ? 'action' : 'idle';
  return <span className="story-summon-figure" data-story-summon-figure={id} data-story-summon-phase={phase}
    data-story-summon-guard={phase === "action" && !playback?.startsWith("attack:") || undefined}
    data-hero-visual-box="" aria-hidden="true" key={phase === 'action' ? playback : phase}>
    <ProgressiveImg className="story-summon-rear" src={rear} alt="" draggable={false} />
    {phase !== 'idle' && <span className="story-summon-poses" style={{ backgroundImage: `url("${action}")` }}
      onAnimationEnd={phase === 'action' ? () => setPlayback(current => current === playback ? undefined : current) : undefined} />}
  </span>;
}
