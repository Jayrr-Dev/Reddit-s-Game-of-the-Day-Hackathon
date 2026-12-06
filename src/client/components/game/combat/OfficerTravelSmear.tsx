import { useLayoutEffect, useRef } from 'react';
import { HERO_ATTACK_MS } from '../../../hooks/useHeroTurn';

const AXE = 'M 61 20 C 86 26 97 46 96 62 C 96 73 92 81 87 85 L 85 82 C 94 69 92 49 81 37 C 75 29 68 24 61 20 Z';
const SUN_BLADE = 'M 10 32 C 23 24 38 24 53 31 L 53 34 C 37 28 24 28 10 32 Z';
const MOON_BLADE = 'M 93 32 C 76 23 59 24 44 31 L 44 34 C 61 27 76 28 93 32 Z';

/** Painted weapon travel accents; clean silhouette is drawn above these during contact. */
export function OfficerTravelSmear({ pose }: { pose: string }) {
  const streak = useRef<SVGSVGElement>(null);
  const axe = pose === 'ragna-frostmantle';
  const twins = pose === 'eclipse-marshal-daerys';
  useLayoutEffect(() => {
    if (!streak.current?.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const animation = streak.current.animate([
      { opacity: 0, offset: 0 },
      { opacity: 0, offset: 0.43 },
      { opacity: 0.65, offset: 0.50 },
      { opacity: 0.20, offset: 0.54 },
      { opacity: 0, offset: 0.57 },
      { opacity: 0, offset: 1 },
    ], HERO_ATTACK_MS);
    return () => animation.cancel();
  }, [pose]);

  if (!axe && !twins) return null;
  return (
    <svg ref={streak} aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 size-full opacity-0">
      {axe && <>
        <path d={AXE} fill="#80c9ef" opacity="0.70" style={{ filter: 'blur(1.8px)' }} />
        <path d={AXE} fill="#d1efff" opacity="0.61" />
      </>}
      {twins && <>
        <g opacity="0.59" style={{ filter: 'blur(1.3px)' }}>
          <path d={SUN_BLADE} fill="#f4bc65" />
          <path d={MOON_BLADE} fill="#9ed5ff" />
        </g>
        <path d={SUN_BLADE} fill="#ffe6af" opacity="0.64" />
        <path d={MOON_BLADE} fill="#d6eeff" opacity="0.64" />
      </>}
    </svg>
  );
}
