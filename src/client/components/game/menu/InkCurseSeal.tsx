import type { CSSProperties } from 'react';
import { DisruptCircle } from '../combat/DisruptCircle';
import './inkCurseSeal.css';

export function InkCurseSeal({ stamp, hue, variation = 0, className = '' }: {
  stamp: string; hue: number; variation?: number; className?: string;
}) {
  return <span className={`curse-ink-seal ${className}`} data-ink-curse-seal style={{
    '--ink-seal-edge': `hsl(${hue} 68% 68%)`,
    '--ink-seal-glow': `hsl(${hue} 75% 56% / .68)`,
  } as CSSProperties} aria-hidden="true">
    <DisruptCircle stamp={stamp} variation={variation}/>
  </span>;
}
