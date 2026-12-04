// MAGIC BEAM (not wired to any card yet)
// Built for Soultraak, then unhooked at Sam's request; kept for the spell he names next.
// Soultraak (card id soulLance) opens a blue magic circle, then fires a cyan-white
// beam with violet edges through its target and off the screen. The beam lands on the engine's damage
// frame, holds a moment, then thins down to nothing while the circle fades.
import { type CSSProperties } from 'react';
import type { Point } from '../../../hooks/useCardDrag';
import { MagicCircle } from '../fx/MagicCircle';
import './soul-lance-beam.css';

// --- TIMING ---
/** The beam's travel from the circle to the target; the circle opens for the rest of the flight. */
export const SOUL_BEAM_TRAVEL_MS = 130;
/** How long the beam holds full width, then how long it takes to thin away. */
const BEAM_HOLD_MS = 140;
const BEAM_FADE_MS = 480;
const CIRCLE_SIZE_PX = 150;
const CIRCLE_COLOR = '#9fe6ff';

/** Total time on screen, so the parent can clear it. */
export const soulBeamDurationMs = (flight: number) => flight + BEAM_HOLD_MS + BEAM_FADE_MS;

export function SoulLanceBeam({ from, to, flight, reduced, onDone }: {
  from: Point; to: Point; flight: number; reduced: boolean; onDone: () => void;
}) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  // The beam runs on past its target and off the screen, so it reads as piercing through everything.
  const length = Math.hypot(dx, dy) + Math.hypot(window.innerWidth, window.innerHeight);
  const angle = Math.atan2(dy, dx) * 180 / Math.PI;
  const circleMs = Math.max(0, flight - SOUL_BEAM_TRAVEL_MS);
  const style = {
    left: from.x, top: from.y,
    '--beam-angle': angle + 'deg',
    '--beam-length': length + 'px',
    '--circle-size': CIRCLE_SIZE_PX + 'px',
    '--circle-ms': circleMs + 'ms',
    '--travel-ms': SOUL_BEAM_TRAVEL_MS + 'ms',
    '--hold-ms': BEAM_HOLD_MS + 'ms',
    '--fade-ms': BEAM_FADE_MS + 'ms',
  } as CSSProperties;
  return (
    <div className="soul-beam" style={style} data-reduced={reduced || undefined} aria-hidden="true">
      {/* CIRCLE: turned side-on toward the target, like a gun sight the beam fires through. */}
      <div className="soul-beam-circle">
        <MagicCircle complexity="complex" seed={11} color={CIRCLE_COLOR} spinSpeed={2.2} />
      </div>
      <div className="soul-beam-ray" onAnimationEnd={event => { if (event.animationName === 'soul-beam-thin') onDone(); }}>
        <span className="soul-beam-core" />
      </div>
    </div>
  );
}
