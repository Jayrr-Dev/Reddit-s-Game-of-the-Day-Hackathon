import { useCallback, useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '../lib/motion';
import { HERO_UID_ATTR } from './useCardDrag';

// --- CONSTANTS ---
const SLIDE_MS = 500;
const SAMPLE_MS = 36;
const WISP_LINGER_MS = 620;
const MIN_TRAVEL_PX = 2;

// --- TYPES ---
type GroundPoint = { x: number; y: number };
export type DustWisp = GroundPoint & { id: number; length: number; height: number; angle: number };
type Trail = { frame: number; timer: number };
type DustUnit = { element: Element; last: GroundPoint };

/** The center of the unit's feet, in the same coordinates as the trail. */
const feetOf = (rect: DOMRect): GroundPoint => ({ x: rect.left + rect.width / 2, y: rect.bottom - 1 });

/** Lay overlapping wisps between sampled foot positions during a lane slide. */
export function useEnemyDustTrail() {
  const [wisps, setWisps] = useState<DustWisp[]>([]);
  const nextId = useRef(0);
  const running = useRef(new Set<Trail>());

  useEffect(() => {
    const trails = running.current;
    return () => {
      for (const trail of trails) {
        window.cancelAnimationFrame(trail.frame);
        window.clearTimeout(trail.timer);
      }
      trails.clear();
    };
  }, []);

  /** Stop emitting when the unit stops, then let the existing trail disperse. */
  const start = useCallback((uids: readonly number[]) => {
    if (!uids.length || prefersReducedMotion()) return;
    const units = uids.flatMap((uid): DustUnit[] => {
      const element = document.querySelector('button[' + HERO_UID_ATTR + '="' + uid + '"]');
      return element ? [{ element, last: feetOf(element.getBoundingClientRect()) }] : [];
    });
    if (!units.length) return;
    const trail: Trail = { frame: 0, timer: 0 };
    const ids = new Set<number>();
    const started = performance.now();
    let lastSample = 0;

    const sample = (now: number) => {
      const elapsed = now - started;
      if (elapsed - lastSample >= SAMPLE_MS || elapsed >= SLIDE_MS) {
        lastSample = elapsed;
        const batch = units.flatMap(({ element, last }, index): DustWisp[] => {
          if (!element.isConnected) return [];
          const rect = element.getBoundingClientRect();
          const next = feetOf(rect);
          const dx = next.x - last.x;
          const dy = next.y - last.y;
          const travel = Math.hypot(dx, dy);
          if (travel < MIN_TRAVEL_PX) return [];
          units[index] = { element, last: next };
          const id = nextId.current++;
          ids.add(id);
          return [{
            id, x: last.x + dx / 2, y: last.y + dy / 2,
            length: travel + Math.max(12, Math.min(26, rect.width * .22)),
            height: Math.max(7, Math.min(15, rect.width * .12)),
            angle: Math.atan2(dy, dx) * 180 / Math.PI,
          }];
        });
        if (batch.length) setWisps(current => [...current, ...batch]);
      }
      if (elapsed < SLIDE_MS) trail.frame = window.requestAnimationFrame(sample);
    };

    running.current.add(trail);
    trail.frame = window.requestAnimationFrame(sample);
    trail.timer = window.setTimeout(() => {
      setWisps(current => current.filter(wisp => !ids.has(wisp.id)));
      running.current.delete(trail);
    }, SLIDE_MS + WISP_LINGER_MS + SAMPLE_MS);
  }, []);

  return { wisps, start };
}
