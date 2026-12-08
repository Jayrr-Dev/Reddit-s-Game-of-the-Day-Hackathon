import { memo, type CSSProperties } from 'react';
import type { PlayerHitPop } from '../../../hooks/useHitPops';
import type { MagicElement } from '../../../../shared/game/types';
import { seeded, spread } from '../../../lib/seeded';
import './pov-damage-overlay.css';

type Ink = { glow: string; edge: string; brush: string };
const RAPTURE = { glow: '#ffe6ae', edge: '#af7627', brush: '#fff3cf' };
const ARCANE = { glow: '#fffefa', edge: '#e5edff', brush: '#ffffff' };
const ELEMENTS: Record<MagicElement, Ink> = {
  fire: { glow: '#ff8b25', edge: '#8f1405', brush: '#ffd176' },
  ice: { glow: '#65c7ff', edge: '#2273a3', brush: '#e2f8ff' },
  lightning: { glow: '#ffe049', edge: '#bd750a', brush: '#fff4a1' },
  healing: { glow: '#94f5ac', edge: '#358a54', brush: '#f0fff3' },
};
const MELEE = { glow: '#ff2b45', edge: '#8d0717', brush: '#ba102b' };
const HEX = { glow: '#8b26cc', edge: '#0c0113', brush: '#381050' };
const POISON = { glow: '#8bd839', edge: '#23390d', brush: '#a8de69' };
const PROJECTILE = { glow: '#b5bbc8', edge: '#303341', brush: '#919bad' };
const ARMOR = { glow: '#423e44', edge: '#080709', brush: '#272229' };
const GUARD = {
  glow: 'var(--color-guard)',
  edge: 'color-mix(in srgb, var(--color-guard) 36%, #080709)',
  brush: 'var(--color-guard)',
};
const W = 1000;
const H = 650;

/** Affliction ticks win over the attack that caused them. */
function inkOf(pop: PlayerHitPop): { type: string; ink: Ink } {
  if (pop.amount === 0) return pop.blocked > 0 ? { type: 'guard', ink: GUARD } : { type: 'armor', ink: ARMOR };
  if (pop.kind === 'bleedBite') return { type: 'bleed', ink: MELEE };
  if (pop.kind === 'shockBurst') return { type: 'lightning', ink: ELEMENTS.lightning };
  if (pop.tick === 'burn') return { type: 'fire', ink: ELEMENTS.fire };
  if (pop.tick === 'poison') return { type: 'poison', ink: POISON };
  if (pop.tick === 'hex' || pop.source === 'curse' || !pop.source) return { type: 'hex', ink: HEX };
  if (pop.raptureBeat !== undefined) return { type: 'rapture', ink: RAPTURE };
  if (pop.source === 'range') return { type: 'projectile', ink: PROJECTILE };
  if (pop.source === 'magic') return pop.element
    ? { type: pop.element, ink: ELEMENTS[pop.element] }
    : { type: 'arcane', ink: ARCANE };
  return { type: 'melee', ink: MELEE };
}

/** Trace a broken brush edge and scatter small flecks beside the heavier strokes. */
function brushOf(seed: number, depth: number) {
  const x = 33 + depth * 84;
  const y = 17 + depth * 51;
  const corners = [[x, y], [W - x, y], [W - x, H - y], [x, H - y]] as const;
  const inward = [[0, 1], [-1, 0], [0, -1], [1, 0]] as const;
  const steps = 36;
  const flecks: { x: number; y: number; r: number }[] = [];
  const points = corners.flatMap(([sx, sy], side) => {
    const [ex, ey] = corners[(side + 1) % 4]!;
    const [ix, iy] = inward[side]!;
    return Array.from({ length: steps }, (_, i) => {
      const t = i / steps;
      const n = side * steps + i;
      const fray = spread(seed, n + 30) * (8 + depth * 17);
      const wave = (Math.sin(t * 13 + side * 2) + Math.sin(t * 31 + side)) * (3 + depth * 7);
      const px = sx + (ex - sx) * t + ix * (fray + wave);
      const py = sy + (ey - sy) * t + iy * (fray + wave);
      if (seeded(seed, n + 174) > .77) {
        const drift = 7 + seeded(seed, n + 390) * (7 + depth * 13);
        flecks.push({ x: px + ix * drift, y: py + iy * drift, r: .55 + seeded(seed, n + 247) * (1.6 + depth * 2.4) });
      }
      return px.toFixed(1) + ' ' + py.toFixed(1);
    });
  });
  return { opening: 'M' + points.join('L') + 'Z', flecks };
}

/** Keep the center clear and grow the rough edges with the actual share of HP lost. */
export const PovDamageOverlay = memo(function PovDamageOverlay({ pop }: { pop: PlayerHitPop }) {
  const fraction = pop.hpLossFraction ?? 0;
  const guarded = pop.amount === 0 && (pop.blocked > 0 || (pop.armored ?? 0) > 0);
  if (!fraction && !guarded) return null;
  const { type, ink } = inkOf(pop);
  const depth = Math.min(1, fraction / .36);
  const regularPeak = .19 + .66 * Math.sqrt(depth);
  const peak = guarded ? .20 : type === 'lightning' ? Math.max(.52, regularPeak) : regularPeak;
  const { opening, flecks } = brushOf(pop.id * 23 + 7, depth);
  return <div className="pov-damage-wash" aria-hidden="true" data-damage-overlay={type}
    data-hp-loss-fraction={fraction} style={{
      '--hurt-glow': ink.glow, '--hurt-edge': ink.edge, '--hurt-brush': ink.brush,
      '--hurt-depth': (67 - depth * 19) + '%', '--hurt-peak': peak,
    } as CSSProperties}>
    <svg viewBox="0 0 1000 650" preserveAspectRatio="none">
      <path className="pov-damage-brush" fillRule="evenodd" d={'M0 0H1000V650H0Z' + opening} />
      <path className="pov-damage-fray" d={opening} />
      {flecks.map(({ x, y, r }, index) => <ellipse key={index} className="pov-damage-fleck" cx={x} cy={y} rx={r} ry={r * .72} />)}
    </svg>
  </div>;
});
