// --- CURRENT LOCATION ---
import portrait from '../../assets/table/portrait.webp';
import { ProgressiveImg } from '../ui/ProgressiveImage';

/** Anchors Wraith to an actual visited location without intercepting destination taps. */
export function WraithMapPin({ x, y, label, beside }: { x: number; y: number; label: string; beside?: boolean }) {
  return <span className="wraith-map-pin" data-beside={beside || undefined} role="img" aria-label={'Wraith, current location: ' + label}
    style={{ left: x + '%', top: y + '%' }}>
    <ProgressiveImg src={portrait} alt=""/><span aria-hidden="true"/>
  </span>;
}
