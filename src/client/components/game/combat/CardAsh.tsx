// ===================================================================
// CARD ASH
// A destroyed (Exhausted or Removed) card burns away like paper: a hole
// eats out from the middle while the rim chars and catches, behind a thin
// glowing ember line, with a scorched brown band ahead of it, flames
// licking up from the front and grey ash curling off (see lib/paperBurn
// for the burn field). Each frame:
//   1. MASK: cells already burned are cut out of the card (CSS mask).
//   2. BANDS: ember line and scorch are painted over the card.
//   3. SPARKS: flames, embers and ash flakes rise from the front.
// ===================================================================

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { CardId } from '../../../../shared/game/cards';
import type { Imbue } from '../../../../shared/game/types';
import type { CardBox } from '../../../hooks/useCardDrag';
import { buildBurnField, type BurnField } from '../../../lib/paperBurn';
import { CardView } from '../CardView';
import './card-ash.css';

// --- TYPES ---
export type CardAshCue = { id: number; cardId: CardId; imbues: readonly Imbue[]; box: CardBox };
type Spark = { x: number; y: number; vx: number; vy: number; life: number; age: number; kind: 'flame' | 'ember' | 'ash'; size: number; spin: number };

// --- CONSTANTS ---
/** How long the card takes to burn away (ms). */
const BURN_MS = 1500;
/** How long the cue stays mounted (the last ash settles). */
const CUE_MS = 1900;
/** Burn-field cells per card pixel (a coarse grid, smoothed by scaling). */
const CELL_PX = 2;
/** Band widths in burn time: the glowing ember line, then scorch beyond it. */
const EMBER_BAND = 0.022;
const SCORCH_BAND = 0.09;
/** The threshold's final value: past the last cell plus the bands. */
const BURN_END = 1.05;

// --- HELPERS ---
/** Eases the burn: it catches slowly, then runs. */
const burnLevel = (t: number): number => BURN_END * (t * t * (1.6 - 0.6 * t));

/** Paints this frame's mask (unburned = opaque) and bands into the two grid canvases. */
const paintFrame = (field: BurnField, level: number, mask: ImageData, bands: ImageData): void => {
  const { times } = field;
  for (let i = 0; i < times.length; i++) {
    const d = times[i]! - level;
    const p = i * 4;
    mask.data[p + 3] = d < 0 ? 0 : 255;
    if (d < 0 || d > SCORCH_BAND + 0.08) { bands.data[p + 3] = 0; continue; }
    if (d < EMBER_BAND) {
      // EMBER LINE: white-yellow at the cut, deepening to orange.
      const k = d / EMBER_BAND;
      bands.data[p] = 255; bands.data[p + 1] = 230 - 120 * k; bands.data[p + 2] = 140 - 130 * k; bands.data[p + 3] = 255;
    } else if (d < SCORCH_BAND) {
      // CHAR: black at the ember, browning toward the paper.
      const k = (d - EMBER_BAND) / (SCORCH_BAND - EMBER_BAND);
      bands.data[p] = 20 + 90 * k; bands.data[p + 1] = 10 + 50 * k; bands.data[p + 2] = 4 + 20 * k; bands.data[p + 3] = 245 - 70 * k;
    } else {
      // SCORCH: a faint brown stain ahead of the char.
      const k = (d - SCORCH_BAND) / 0.08;
      bands.data[p] = 110; bands.data[p + 1] = 62; bands.data[p + 2] = 24; bands.data[p + 3] = 150 * (1 - k);
    }
  }
};

/** A few new sparks at random cells on the ember line. */
const spawnSparks = (field: BurnField, level: number, sparks: Spark[], scaleX: number, scaleY: number): void => {
  for (let tries = 0; tries < 60; tries++) {
    const i = Math.floor(Math.random() * field.times.length);
    const d = field.times[i]! - level;
    if (d < 0 || d > EMBER_BAND) continue;
    const x = (i % field.width) * scaleX;
    const y = Math.floor(i / field.width) * scaleY;
    const roll = Math.random();
    const kind = roll < 0.5 ? 'flame' : roll < 0.78 ? 'ember' : 'ash';
    sparks.push({
      x, y, kind, age: 0, spin: Math.random() * 6,
      vx: (Math.random() - 0.5) * (kind === 'ash' ? 40 : 18),
      vy: -(kind === 'flame' ? 40 + Math.random() * 30 : kind === 'ember' ? 60 + Math.random() * 60 : 25 + Math.random() * 25),
      life: kind === 'flame' ? 260 + Math.random() * 200 : kind === 'ember' ? 500 + Math.random() * 400 : 700 + Math.random() * 500,
      size: kind === 'flame' ? 5 + Math.random() * 7 : kind === 'ember' ? 1 + Math.random() * 1.5 : 2 + Math.random() * 3,
    });
    if (sparks.length > 160) return;
  }
};

/** Draws one spark: a flame tongue, a hot ember dot, or a curling grey ash flake. */
const drawSpark = (ctx: CanvasRenderingContext2D, s: Spark): void => {
  const k = s.age / s.life;
  if (s.kind === 'flame') {
    const h = s.size * (1.6 - k);
    const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y - h * 0.4, h);
    g.addColorStop(0, `rgba(255,240,170,${0.9 * (1 - k)})`);
    g.addColorStop(0.45, `rgba(255,140,30,${0.7 * (1 - k)})`);
    g.addColorStop(1, 'rgba(200,40,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(s.x, s.y - h * 0.4, h * 0.45, h, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (s.kind === 'ember') {
    ctx.fillStyle = `rgba(255,${180 - 120 * k},60,${1 - k})`;
    ctx.fillRect(s.x, s.y, s.size, s.size);
  } else {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.spin + k * 4);
    ctx.fillStyle = `rgba(${90 - 40 * k},${84 - 40 * k},${80 - 40 * k},${0.9 * (1 - k)})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, s.size, s.size * 0.45, 0, 0, Math.PI * 1.4);
    ctx.fill();
    ctx.restore();
  }
};

// --- COMPONENT ---
export function CardAsh({ cue, onEnd }: { cue: CardAshCue; onEnd: (id: number) => void }) {
  const [maskUrl, setMaskUrl] = useState<string>();
  const bandsRef = useRef<HTMLCanvasElement>(null);
  const sparksRef = useRef<HTMLCanvasElement>(null);
  const { width, height } = cue.box;

  // LIFETIME: clear the cue once the last ash settles.
  useEffect(() => {
    const timer = window.setTimeout(() => onEnd(cue.id), CUE_MS);
    return () => window.clearTimeout(timer);
  }, [cue.id, onEnd]);

  // BURN LOOP: one field per card; mask, bands and sparks each frame.
  useEffect(() => {
    const cols = Math.max(8, Math.round(width / CELL_PX));
    const rows = Math.max(8, Math.round(height / CELL_PX));
    const field = buildBurnField(cols, rows, cue.id);
    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = cols; maskCanvas.height = rows;
    const maskCtx = maskCanvas.getContext('2d');
    const bandsCtx = bandsRef.current?.getContext('2d');
    const sparksCtx = sparksRef.current?.getContext('2d');
    if (!maskCtx || !bandsCtx || !sparksCtx) return;
    const mask = maskCtx.createImageData(cols, rows);
    const bands = bandsCtx.createImageData(cols, rows);
    const sparks: Spark[] = [];
    const start = performance.now();
    let last = start;
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / BURN_MS);
      const level = burnLevel(t);
      const dt = now - last;
      last = now;
      paintFrame(field, level, mask, bands);
      maskCtx.putImageData(mask, 0, 0);
      bandsCtx.putImageData(bands, 0, 0);
      setMaskUrl(maskCanvas.toDataURL());
      if (t < 1) spawnSparks(field, level, sparks, width / cols, height / rows);
      // SPARKS: rise, drift and age; flames and embers glow additively.
      sparksCtx.clearRect(0, 0, width, height + 80);
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i]!;
        s.age += dt;
        if (s.age >= s.life) { sparks.splice(i, 1); continue; }
        s.x += (s.vx * dt) / 1000;
        s.y += (s.vy * dt) / 1000;
        if (s.kind === 'ash') s.vy += (dt / 1000) * 30;
        sparksCtx.globalCompositeOperation = s.kind === 'ash' ? 'source-over' : 'lighter';
        drawSpark(sparksCtx, { ...s, y: s.y + 80 });
      }
      if (t < 1 || sparks.length) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [cue.id, width, height]);

  const masked = maskUrl ? { maskImage: `url(${maskUrl})`, WebkitMaskImage: `url(${maskUrl})` } : undefined;
  return createPortal(
    <div className="card-ash" aria-hidden="true" style={{ left: cue.box.center.x, top: cue.box.center.y, width, height }}>
      <div className="card-ash-card" style={masked}><CardView cardId={cue.cardId} imbues={cue.imbues} size="fan" /></div>
      <canvas ref={bandsRef} className="card-ash-bands" width={Math.max(8, Math.round(width / CELL_PX))} height={Math.max(8, Math.round(height / CELL_PX))} />
      <canvas ref={sparksRef} className="card-ash-sparks" width={Math.round(width)} height={Math.round(height) + 80} />
    </div>,
    document.body,
  );
}
