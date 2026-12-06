import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { prefersReducedMotion } from '../../../lib/motion';
import { buildBurnField, paintPaperBurnFrame } from '../../../lib/paperBurn';
import { KemorBackdrop } from './KemorBackdrop';
import './corrupted-sun.css';

const BURN_MS = 1500;
const COLS = 144;
const ROWS = 88;

/** Burn only the old backdrop with the same paper mask as a Removed card. */
export function CorruptedSunBackdrop({ children }: { children: ReactNode }) {
  const old = useRef<HTMLDivElement>(null);
  const bands = useRef<HTMLCanvasElement>(null);

  useLayoutEffect(() => {
    const plate = old.current;
    const rim = bands.current;
    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = COLS;
    maskCanvas.height = ROWS;
    const mask = maskCanvas.getContext('2d');
    const burn = rim?.getContext('2d');
    if (!plate || !rim) return;
    if (!mask || !burn || prefersReducedMotion()) { plate.style.visibility = 'hidden'; return; }
    const field = buildBurnField(COLS, ROWS, 158);
    const maskBuffer = mask.createImageData(COLS, ROWS);
    const bandBuffer = burn.createImageData(COLS, ROWS);
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / BURN_MS));
      const level = 1.05 * t * t * (1.6 - 0.6 * t);
      paintPaperBurnFrame(field, level, maskBuffer, bandBuffer);
      mask.putImageData(maskBuffer, 0, 0);
      burn.putImageData(bandBuffer, 0, 0);
      plate.style.maskImage = `url(${maskCanvas.toDataURL()})`;
      if (t < 1) frame = requestAnimationFrame(tick);
      else {
        plate.style.visibility = 'hidden';
        burn.clearRect(0, 0, COLS, ROWS);
      }
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      plate.style.maskImage = '';
      plate.style.visibility = '';
      burn.clearRect(0, 0, COLS, ROWS);
    };
  }, []);

  return <div className="corrupted-sun-backdrop" data-corrupted-sun-backdrop aria-hidden="true">
    <KemorBackdrop revealed/>
    <div ref={old} className="corrupted-sun-backdrop__old">{children}</div>
    <canvas ref={bands} width={COLS} height={ROWS} className="corrupted-sun-backdrop__rim"/>
  </div>;
}
