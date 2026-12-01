// --- REGIONAL MAP ART ---
import type { ComponentType } from 'react';

type ArtProps = { region: number; map: string; terrain: string };
const layers = import.meta.glob<Record<string, ComponentType<ArtProps>>>('./region-art/*Art.tsx', { eager: true });
const PAIRS = ['GlacierGrove', 'SanctumForge', 'StarsDawn', 'TwinsSummit'] as const;

/** Draw the region's landmarks underneath the map's real trails and pins. */
export function RegionalLocalArt(props: ArtProps) {
  if (props.region < 1 || props.region > 8) return null;
  const pair = PAIRS[Math.floor((props.region - 1) / 2)];
  const name = pair + 'Art';
  const Layer = layers['./region-art/' + name + '.tsx']?.[name];
  return Layer ? <g data-regional-art={props.region}><Layer {...props}/></g> : null;
}
