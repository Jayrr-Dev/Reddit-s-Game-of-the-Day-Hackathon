import { useLayoutEffect, useRef, useState } from 'react';
import { playSound } from '../../../lib/gameAudio';
import './basalt-cage.css';

// The fight is first-person: columns close in at the edges, leaving the target lane clear.
const COLUMNS = [
  { x: 86, y: 273, scale: .57, delay: 0, flip: 1 },
  { x: 914, y: 273, scale: .58, delay: 34, flip: -1 },
  { x: 17, y: 321, scale: 1.05, delay: 84, flip: 1 },
  { x: 989, y: 329, scale: 1.12, delay: 112, flip: -1 },
  { x: 215, y: 348, scale: .49, delay: 138, flip: -1 },
  { x: 788, y: 351, scale: .51, delay: 162, flip: 1 },
] as const;

const COLLAPSE_MS = 720;

export function BasaltCage({ active }: { active: boolean }) {
  const [falling, setFalling] = useState(false);
  const wasActive = useRef(active);
  const cageRef = useRef<SVGSVGElement>(null);
  useLayoutEffect(() => {
    if (active === wasActive.current) return;
    wasActive.current = active;
    const audible = !cageRef.current?.closest('[inert]');
    setFalling(!active);
    if (active) {
      if (audible) playSound('bossTouchdown', .90, .68);
      return;
    }
    if (audible) playSound('bossTouchdown', .72, .57);
    const timeout = window.setTimeout(() => setFalling(false), COLLAPSE_MS);
    return () => window.clearTimeout(timeout);
  }, [active]);
  if (!active && !falling) return null;
  return (
    <svg ref={cageRef} className="basalt-cage" data-phase={active ? 'standing' : 'falling'}
      viewBox="0 0 1000 350" preserveAspectRatio="none" aria-hidden="true">
      {COLUMNS.map(({ x, y, scale, delay, flip }) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${scale * flip} ${scale})`}>
          <g className="basalt-cage-pillar" style={{ animationDelay: `${delay}ms` }}>
            <path fill="#17161d" d="M-57 0 -65-87 -54-162 -22-195 16-203 51-171 64-93 55-12 35 4Z" />
            <path fill="#534b56" d="M-54-162 -22-195 16-203 42-175 1-161 -24-146Z" />
            <path fill="#39333f" d="M-54-162 -24-146 -32-97 -20-43 -24 1 -57 0 -65-87Z" />
            <path fill="#443d48" d="M-24-146 1-161 21-124 13-77 34-46 26 2 -24 1 -20-43 -32-97Z" />
            <path fill="#27232d" d="M42-175 51-171 64-93 55-12 35 4 26 2 34-46 13-77 21-124 1-161Z" />
            <path fill="#b3473a" opacity=".75" d="M14-150 24-117 16-94 24-77 19-61 31-47 28-29 36-48 25-61 30-78 20-95 29-118Z" />
            <path fill="#6a5b60" d="M-13-181 16-195 30-181 0-171Z" />
            <path fill="#49414b" d="M-82 5 -74-20 -54-31 -39 9ZM42 2 55-21 77-9 70 11Z" />
          </g>
          <ellipse className="basalt-cage-dust" cx="0" cy="0" rx="91" ry="12" style={{ animationDelay: `${delay + 120}ms` }} />
        </g>
      ))}
    </svg>
  );
}
