import { useCallback, useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '../lib/motion';
import { HERO_UID_ATTR } from './useCardDrag';

// --- CONSTANTS ---
const SLIDE_MS = 500;
const SAMPLE_MS = 78;
const PUFF_LINGER_MS = 520;

// --- TYPES ---
export type DustPuff = { id: number; x: number; y: number; width: number };
type Trail = { frame: number; timer: number };

/** Samples the unit's real on-screen ground position as its lane slide plays. */
export function useEnemyDustTrail() {
  const [puffs, setPuffs] = useState<DustPuff[]>([]);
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

  /** Drops small, stationary dust puffs along the path of the moving units. */
  const start = useCallback((uids: readonly number[]) => {
    if (!uids.length || prefersReducedMotion()) return;
    const units = uids.map(uid => document.querySelector('button[' + HERO_UID_ATTR + '="' + uid + '"]'))
      .filter(element => element !== null);
    if (!units.length) return;
    const trail: Trail = { frame: 0, timer: 0 };
    const ids = new Set<number>();
    const started = performance.now();
    let lastSample = -SAMPLE_MS;

    const sample = (now: number) => {
      const elapsed = now - started;
      if (elapsed >= SLIDE_MS) return;
      if (elapsed - lastSample >= SAMPLE_MS) {
        lastSample = elapsed;
        const batch = units.flatMap(unit => {
          if (!unit.isConnected) return [];
          const rect = unit.getBoundingClientRect();
          const id = nextId.current++;
          ids.add(id);
          return [{ id, x: rect.left + rect.width / 2, y: rect.bottom, width: Math.max(18, Math.min(46, rect.width * .38)) }];
        });
        if (batch.length) setPuffs(current => [...current, ...batch]);
      }
      trail.frame = window.requestAnimationFrame(sample);
    };

    running.current.add(trail);
    trail.frame = window.requestAnimationFrame(sample);
    trail.timer = window.setTimeout(() => {
      setPuffs(current => current.filter(puff => !ids.has(puff.id)));
      running.current.delete(trail);
    }, SLIDE_MS + PUFF_LINGER_MS);
  }, []);

  return { puffs, start };
}
