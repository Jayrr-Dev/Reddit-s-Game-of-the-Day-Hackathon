import { useEffect, useLayoutEffect, useState, type CSSProperties } from 'react';
import './unitReaction.css';
import { prefersReducedMotion } from '../../../lib/motion';

type ReactionKind = 'hit' | 'death';
type Clips = Partial<Record<ReactionKind | 'smoothDeath', readonly string[]>>;
const deathTiming = new WeakMap<readonly string[], { poses: number; offsets: number[] }>();
const inbetweens = new Map<string, Map<number, string[]>>();
const artwork = import.meta.glob<string>('../../../assets/heroes/reactions/*/*.webp', { eager: true, import: 'default', query: '?url' });
const clips = new Map<string, Clips>();
const groups = new Map<string, Partial<Record<ReactionKind, string[]>>>();
for (const path of Object.keys(artwork).sort()) {
  const match = /\/reactions\/([^/]+)\/(hit|death)-\d{2}\.webp$/.exec(path);
  const url = artwork[path];
  if (!url) continue;
  const tween = /\/reactions\/([^/]+)\/death-inbetween-(\d{2})-\d{2}\.webp$/.exec(path);
  if (tween?.[1]) {
    const segments = inbetweens.get(tween[1]) ?? new Map<number, string[]>();
    const pose = Number(tween[2]);
    const frames = segments.get(pose) ?? [];
    frames.push(url);
    segments.set(pose, frames);
    inbetweens.set(tween[1], segments);
    continue;
  }
  if (!match?.[1]) continue;
  const id = match[1];
  const kind = match[2] as ReactionKind;
  const group = groups.get(id) ?? {};
  (group[kind] ??= []).push(url);
  groups.set(id, group);
}
for (const [id, group] of groups) {
  const clip: Clips = {};
  if (group.hit && group.hit.length >= 2) clip.hit = group.hit;
  if (group.death && group.death.length >= 2) {
    const original = group.death;
    clip.death = original;
    const segments = inbetweens.get(id);
    if (segments) {
      const smooth: string[] = [];
      const offsets: number[] = [];
      original.forEach((src, index) => {
        smooth.push(src);
        offsets.push(index);
        if (index === original.length - 1) return;
        const between = segments.get(index + 1) ?? [];
        between.forEach((frame, subIndex) => {
          smooth.push(frame);
          offsets.push(index + (subIndex + 1) / (between.length + 1));
        });
      });
      clip.smoothDeath = smooth;
      deathTiming.set(smooth, { poses: original.length, offsets });
    }
  }
  clips.set(id, clip);
}
const cache = new Map<readonly string[], Promise<boolean>>();
const ready = new WeakSet<readonly string[]>();
const warm = (frames: readonly string[]) => {
  let pending = cache.get(frames);
  if (!pending) {
    pending = Promise.all(frames.map(src => {
      const image = new Image();
      image.src = src;
      return image.decode().catch(() => false);
    })).then(results => {
      if (results.includes(false)) return false;
      ready.add(frames);
      return true;
    });
    cache.set(frames, pending);
  }
  return pending;
};
const HIT_MS = 220;

/** Warm only the currently fielded units. Missing or slow art leaves the normal figure intact. */
export const useUnitReactions = (unitId: string, hitId: number | null) => {
  const clip = clips.get(unitId);
  const [_, setReady] = useState(0);
  const [active, setActive] = useState<{ hitId: number; src: string }>();
  useEffect(() => {
    if (!clip || prefersReducedMotion()) return;
    let current = true;
    for (const frames of [clip.hit, clip.death]) {
      if (frames && !ready.has(frames)) void warm(frames).then(ok => {
        if (ok && current) setReady(n => n + 1);
      });
    }
    const smoothDeath = clip.smoothDeath;
    if (clip.death && smoothDeath && !ready.has(smoothDeath)) {
      void warm(clip.death).then(ok => ok && current && warm(smoothDeath)).then(ok => {
        if (ok && current) setReady(n => n + 1);
      });
    }
    return () => { current = false; };
  }, [clip]);
  useLayoutEffect(() => {
    const frames = clip?.hit;
    if (hitId === null || !frames || !ready.has(frames) || prefersReducedMotion()) return;
    const first = frames[0];
    if (!first) return;
    setActive({ hitId, src: first });
    const timers = frames.slice(1).map((src, index) =>
      window.setTimeout(() => setActive({ hitId, src }), HIT_MS * (index + 1) / frames.length));
    timers.push(window.setTimeout(() => setActive(undefined), HIT_MS));
    return () => { timers.forEach(window.clearTimeout); setActive(undefined); };
  }, [clip, hitId]);
  return {
    hitFrame: active?.hitId === hitId ? active?.src : undefined,
    hasHit: clip?.hit !== undefined && ready.has(clip.hit),
    deathFrames: clip?.death && ready.has(clip.death) && !prefersReducedMotion()
      ? (clip.smoothDeath && ready.has(clip.smoothDeath) ? clip.smoothDeath : clip.death) : undefined,
  };
};

export const UnitReactionImage = ({ src, className = '', style }: { src: string; className?: string; style?: CSSProperties }) =>
  <img src={src} alt="" aria-hidden="true" draggable={false} style={style} className={'pointer-events-none absolute bottom-0 left-1/2 h-full w-auto max-w-none -translate-x-1/2 ' + className} />;

/** Pose cels replace the generic collapse, with an opacity-only tail. */
export const UnitReactionDeath = ({ frames, className, boss = false }: {
  frames: readonly string[]; className?: string | undefined; boss?: boolean;
}) => {
  // Freeze the loaded clip at death so late downloads never restart playback.
  const [track] = useState(frames);
  const timing = deathTiming.get(track);
  const poseMs = (boss ? 860 : 360) / (timing?.poses ?? track.length);
  return (
    <span className="pointer-events-none absolute inset-0" data-unit-reaction="death"
      data-unit-reaction-interpolated={timing ? '' : undefined}>
      {track.map((src, index) => {
        const end = index === track.length - 1;
        const offset = timing?.offsets[index] ?? index;
        const next = timing?.offsets[index + 1] ?? index + 1;
        const duration = end ? (boss ? 720 : 155) : (next - offset) * poseMs;
        return <UnitReactionImage key={src} src={src} className={className ?? ''}
          style={{ animation: (end ? 'unit-reaction-fade ' : 'unit-reaction-cel ') +
            duration + 'ms linear ' + poseMs * offset + 'ms forwards', opacity: 0 }} />;
      })}
    </span>
  );
};
