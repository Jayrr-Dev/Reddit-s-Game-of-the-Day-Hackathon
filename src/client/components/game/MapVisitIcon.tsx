import type { MapVisitKind } from '../../../shared/game/mapVisits';
import { Glyph } from '../ui/Glyph';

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
  // Unknown: a "?" in a silver circle (Sam, 2026-12-06). Drawn in the SVG so every map style (atlas, city, village) keeps the circle.
  if (kind === 'unknown') return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle cx="12" cy="12" r="10.6" style={{ fill: 'var(--color-silver)', stroke: 'var(--color-silver-edge)' }} strokeWidth="1.4"/>
    <path d="M9.4 9.2a2.7 2.7 0 1 1 4 2.4c-.9.5-1.4 1.1-1.4 2.1" style={{ stroke: 'var(--color-silver-ink)' }} strokeWidth="2.1" strokeLinecap="round"/>
    <circle cx="12" cy="16.9" r="1.15" style={{ fill: 'var(--color-silver-ink)' }}/>
  </svg>;
  if (kind === 'curio') return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M8 7a4 4 0 1 1 6 3.5c-1.3.75-2 1.5-2 3" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
    <circle cx="12" cy="18.3" r="1.4" fill="currentColor"/>
  </svg>;
  return <Glyph name={kind === 'fight' ? 'sword' : kind === 'rest' ? 'flame' : 'altar'} />;
}
