import { useLayoutEffect, type RefObject } from 'react';
import type { FieldObject } from '../../shared/game/fieldObjects';
import type { HeroUnit } from '../../shared/game/types';

const GAP_PX = 8;
const SETTLE_MS = 540;

/** Choose the closest visible horizontal offset without crossing a unit silhouette. */
function clearCenter(center: number, half: number, bounds: DOMRect, obstacles: readonly DOMRect[]) {
  const margin = half + GAP_PX;
  const intervals = obstacles.map(body => [body.left - margin, body.right + margin]);
  return [center, ...intervals.flat()]
    .filter(x => x >= bounds.left + margin && x <= bounds.right - margin
      && intervals.every(([start, end]) => x <= start! || x >= end!))
    .sort((a, b) => Math.abs(a - center) - Math.abs(b - center))[0] ?? center;
}

/** Keep the actual tile and row fixed; move only the barrel art and its labels. */
function placeBarrelArt(field: HTMLElement) {
  const bounds = field.getBoundingClientRect();
  const bodies = [...field.querySelectorAll('[data-row-label]:not([data-barrel-hit-pause]) [data-hero-visual-box]')]
    .map(body => body.getBoundingClientRect());
  const placements = [...field.querySelectorAll<HTMLElement>('.field-object-moving')].flatMap(lane => {
    const art = lane.querySelector<HTMLElement>('.field-barrel[data-field-object-kind="explodingBarrel"]');
    const target = lane.querySelector<HTMLElement>('.field-barrel-target');
    if (!art || !target || !art.offsetWidth) return [];
    const model = art.getBoundingClientRect();
    const center = lane.getBoundingClientRect().left;
    const intent = art.querySelector('.field-barrel-intent')?.getBoundingClientRect();
    const health = art.querySelector('.field-barrel-health')?.getBoundingClientRect();
    const half = Math.max(model.width, intent?.width ?? 0, health?.width ?? 0) / 2;
    const top = Math.min(model.top, intent?.top ?? model.top);
    const bottom = Math.max(model.bottom, health?.bottom ?? model.bottom);
    const blockers = bodies.filter(body => body.bottom > top && body.top < bottom);
    const x = clearCenter(center, half, bounds, blockers);
    const scale = model.width / art.offsetWidth || 1;
    return [{ art, offset: Math.round((x - center) / scale) + 'px' }];
  });
  for (const { art, offset } of placements) {
    if (art.style.getPropertyValue('--field-relief-x') !== offset) art.style.setProperty('--field-relief-x', offset);
  }
}

/** Follow the board's short movement transitions, then stop measuring. */
export function useBarrelRelief(fieldRef: RefObject<HTMLDivElement | null>, heroes: readonly HeroUnit[], objects?: readonly FieldObject[]) {
  useLayoutEffect(() => {
    const field = fieldRef.current;
    if (!field || !objects?.length) return;
    let frame: number;
    const started = performance.now();
    const update = (now: number) => {
      placeBarrelArt(field);
      if (now - started < SETTLE_MS) frame = requestAnimationFrame(update);
    };
    frame = requestAnimationFrame(update);
    const observer = new ResizeObserver(() => placeBarrelArt(field));
    observer.observe(field);
    return () => { cancelAnimationFrame(frame); observer.disconnect(); };
  }, [fieldRef, heroes, objects]);
}
