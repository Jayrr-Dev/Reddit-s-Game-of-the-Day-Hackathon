// FUNERAL CRATER
// Where Funeral Star lands it leaves a crater on the field's ground plane for the rest of the
// fight: a dark pit with a molten rim that cools to scorched rock with a few embers.
import { useLayoutEffect, useState, type CSSProperties, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { FUNERAL_LANDING } from '../../../lib/waitMotion';
import './funeral-impact.css';

/** The ground plane under the units, so the crater sits beneath everyone standing in it. */
const GROUND_PLANE_SELECTOR = '[data-heaven-seal-plane]';

export function FuneralCrater({ size, viewRef }: { size: number; viewRef: RefObject<HTMLElement | null> }) {
  const [plane, setPlane] = useState<Element | null>(null);
  useLayoutEffect(() => setPlane(viewRef.current?.querySelector(GROUND_PLANE_SELECTOR) ?? null), [viewRef]);
  if (!plane) return null;
  const style = { left: FUNERAL_LANDING.x * 100 + '%', top: FUNERAL_LANDING.y * 100 + '%', '--crater': size + 'px' } as CSSProperties;
  return createPortal(
    <div className="funeral-crater" style={style} aria-hidden="true">
      <span className="funeral-crater-scorch" />
      <span className="funeral-crater-pit" />
      <span className="funeral-crater-rim" />
    </div>,
    plane,
  );
}
