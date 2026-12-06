import type { MapVisitKind } from '../../../shared/game/mapVisits';
import { useId } from 'react';
import { Glyph } from '../ui/Glyph';

// --- UNKNOWN STONE ---
/** Chipped outline of the old stone disc (slightly irregular, so it reads as worn rock, not a button). */
const STONE_OUTLINE = 'M12 1.5c2.3-.1 3.7.6 5.3 1.6 1.9 1.2 3.1 2.6 3.9 4.7.6 1.6.9 3.2.7 4.8-.1 1.3-.6 2.4-1 3.4-.8 1.9-2.1 3.3-3.9 4.4-1.6 1-3.1 1.6-5 1.6-1.7 0-3.3-.4-4.8-1.3-1.9-1.1-3.4-2.6-4.3-4.6-.7-1.5-1-3-.9-4.7.1-1.9.7-3.5 1.8-5 1-1.4 2.2-2.4 3.8-3.2C8.9 1.9 10.3 1.6 12 1.5Z';
const STONE_CRACKS = 'M4.6 7.3l2 1.1.6 1.9M19.1 15.2l-1.8-.4-1 1.3-.2 1.6M8.6 19.6l.9-1.6 1.6-.3M17 4.3l-.8 1.7';
const QUESTION_MARK = 'M9.3 9.1a2.75 2.75 0 1 1 4.1 2.4c-.9.5-1.4 1.1-1.4 2.2';

/** Unknown: a "?" carved into an old, weathered stone disc (Sam, 2026-12-06). Drawn in the SVG so every map style keeps it. */
function UnknownStoneIcon() {
  const id = useId();
  const [face, grain] = [id + 'face', id + 'grain'];
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <defs>
      <radialGradient id={face} cx="38%" cy="32%" r="75%">
        <stop offset="0" style={{ stopColor: 'var(--color-stone-light)' }} />
        <stop offset=".6" style={{ stopColor: 'var(--color-stone)' }} />
        <stop offset="1" style={{ stopColor: 'var(--color-stone-dark)' }} />
      </radialGradient>
      {/* Fractal noise, darkened into speckles, gives the disc a pitted stone grain. */}
      <filter id={grain} x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="1.3" numOctaves="2" seed="7" result="noise" />
        <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.6 1.05" result="specks" />
        <feComposite in="specks" in2="SourceGraphic" operator="in" />
      </filter>
    </defs>
    <path d={STONE_OUTLINE} fill={'url(#' + face + ')'} style={{ stroke: 'var(--color-stone-edge)' }} strokeWidth="1.3" strokeLinejoin="round" />
    <path d={STONE_OUTLINE} filter={'url(#' + grain + ')'} opacity=".4" style={{ fill: 'var(--color-stone-edge)' }} />
    <path d={STONE_CRACKS} style={{ stroke: 'var(--color-stone-edge)' }} strokeWidth=".9" strokeLinecap="round" strokeLinejoin="round" opacity=".9" />
    {/* Carved look: a pale lip below-right of the dark groove. */}
    <g transform="translate(.45 .5)" opacity=".75">
      <path d={QUESTION_MARK} style={{ stroke: 'var(--color-stone-light)' }} strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="12" cy="17" r="1.15" style={{ fill: 'var(--color-stone-light)' }} />
    </g>
    <path d={QUESTION_MARK} style={{ stroke: 'var(--color-stone-ink)' }} strokeWidth="2.2" strokeLinecap="round" />
    <circle cx="12" cy="17" r="1.15" style={{ fill: 'var(--color-stone-ink)' }} />
  </svg>;
}

/** The boss crest reads distinctly from the single sword on regular encounters. */
export function MapVisitIcon({ kind }: { kind: MapVisitKind }) {
  if (kind === 'boss') return <svg width="21" height="21" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M3 4.5 8 7l4-4 4 4 5-2.5-2 9.5-7 7-7-7L3 4.5Z" fill="currentColor" fillOpacity=".16" stroke="currentColor" strokeWidth="1.45" strokeLinejoin="round"/>
    <path d="M7.75 11.2c0-2.4 1.7-3.7 4.25-3.7s4.25 1.3 4.25 3.7c0 1.6-.7 2.3-1.7 2.8v2.1h-5.1V14c-1-.5-1.7-1.2-1.7-2.8Z" fill="currentColor"/>
    <path d="M10 11.4h.6m2.8 0h.6" stroke="#412727" strokeWidth="1.45" strokeLinecap="round"/>
    <path d="M12 12.8l-.65 1.2h1.3l-.65-1.2Z" fill="#412727"/>
  </svg>;
  if (kind === 'shop') return <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 11v9h14v-9M10 20v-6h4v6"/><path d="M3 9 6 4h12l3 5v2H3Z" fill="currentColor" fillOpacity=".26"/><path d="M8 9 9.5 4M16 9l-1.5-5M3 9h18"/>
  </svg>;
  if (kind === 'unknown') return <UnknownStoneIcon />;
  if (kind === 'curio') return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M8 7a4 4 0 1 1 6 3.5c-1.3.75-2 1.5-2 3" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
    <circle cx="12" cy="18.3" r="1.4" fill="currentColor"/>
  </svg>;
  // Respite: a high-backed armchair, a seat to catch your breath before the boss (Sam, 2026-12-06).
  if (kind === 'respite') return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
    <path d="M7 12V5.5C7 4.1 8 3 9.5 3h5C16 3 17 4.1 17 5.5V12" fill="currentColor" fillOpacity=".26"/>
    <path d="M4.5 10.5c1.1 0 1.8.8 1.8 1.9V14h11.4v-1.6c0-1.1.7-1.9 1.8-1.9s1.5.9 1.5 1.9V17H3v-4.6c0-1 .4-1.9 1.5-1.9Z" fill="currentColor" fillOpacity=".26"/>
    <path d="M6.3 14h11.4M5 17v3.5M19 17v3.5"/>
  </svg>;
  return <Glyph name={kind === 'fight' ? 'sword' : kind === 'rest' ? 'flame' : 'altar'} />;
}
