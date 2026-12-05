// FUNERAL STAR IMPACT
// One BIG meteor for the whole cast, after Sam's references: it slams in at an angle, a fire
// column bursts back up along its trail, a white-hot ring flashes across the ground, a crown of
// molten spray and rubble flies out, and it leaves a crater (FuneralCrater) for the rest of the fight.
import { useEffect, useState, type CSSProperties } from 'react';
import type { Point } from '../../../hooks/useCardDrag';
import { playSound } from '../../../lib/gameAudio';
import { shakeElement } from '../../../lib/screenShake';
import { FuneralMeteor } from './FuneralMeteor';
import './funeral-impact.css';

// --- TIMING ---
/** How long the blast plays after landing, before the layer clears itself. */
const BLAST_MS = 1600;
/**
 * The rock lands this much before the engine's damage frame. Twelve damage numbers render on
 * that frame and can stall the main thread, so landing a beat early keeps the blast ahead of them.
 */
const LAND_LEAD_MS = 140;

// --- SPRAY AND RUBBLE ---
/** Molten spray spikes in the crown: [angle from straight up, length share]. */
const CROWN_SPIKES = [[-78, .5], [-62, .75], [-48, .62], [-34, .92], [-20, .7], [-8, 1], [6, .82], [18, .95], [30, .66], [44, .86], [58, .6], [72, .48]] as const;
/** Rubble chunks: [x, peak y, size] as shares of the blast size; they arc out and fall back. */
const RUBBLE = [[-.62, -.42, .07], [-.44, -.6, .05], [-.28, -.34, .06], [-.12, -.7, .04], [.1, -.55, .06], [.3, -.66, .05], [.46, -.38, .07], [.6, -.5, .045], [-.52, -.2, .04], [.54, -.22, .05]] as const;

/** The blast itself, centred on the landing point. */
function MeteorBlast({ size }: { size: number }) {
  return (
    <div className="funeral-blast" style={{ '--blast': size + 'px' } as CSSProperties}>
      <span className="funeral-blast-glow" />
      <span className="funeral-blast-ring" />
      <span className="funeral-blast-ring funeral-blast-ring-late" />
      <span className="funeral-blast-column"><span /></span>
      {CROWN_SPIKES.map(([angle, share]) => (
        <span key={angle} className="funeral-blast-spike" style={{ '--spike-angle': angle + 'deg', '--spike-share': share } as CSSProperties} />
      ))}
      {RUBBLE.map(([x, y, chunk], index) => (
        <span key={index} className="funeral-blast-rubble" style={{ '--rubble-x': x, '--rubble-y': y, '--rubble-size': chunk, '--rubble-delay': index * 12 + 'ms' } as CSSProperties} />
      ))}
      <span className="funeral-blast-core" />
    </div>
  );
}

// --- IMPACT ---
/** Falls, lands on the engine's damage frame, calls `onLand` (the crater), then `onDone` to unmount. */
export function FuneralStarImpact({ point, size, flight, reduced, onLand, onDone }: {
  point: Point; size: number; flight: number; reduced: boolean; onLand: () => void; onDone: () => void;
}) {
  const [hasLanded, setHasLanded] = useState(false);
  const fallMs = Math.max(0, flight - LAND_LEAD_MS);
  useEffect(() => {
    const land = window.setTimeout(() => {
      setHasLanded(true);
      onLand();
      // IMPACT: the barrel's boom and a heavy shake.
      playSound('barrelExplosion', .8, 1);
      if (!reduced) shakeElement(document.body, 2);
    }, fallMs);
    const remove = window.setTimeout(onDone, fallMs + BLAST_MS);
    return () => { window.clearTimeout(land); window.clearTimeout(remove); };
  }, [fallMs, reduced, onLand, onDone]);
  return <div className="pointer-events-none fixed inset-0 z-[43]" aria-hidden="true">
    {!hasLanded && !reduced && <FuneralMeteor x={point.x} y={point.y} size={size * .62} duration={fallMs} />}
    {hasLanded && <div data-funeral-star-impact className="absolute" style={{ left: point.x, top: point.y }} data-reduced={reduced || undefined}>
      <MeteorBlast size={reduced ? size * .6 : size} />
    </div>}
  </div>;
}
