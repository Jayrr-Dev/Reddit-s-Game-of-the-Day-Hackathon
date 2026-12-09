import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { getCard, type CardId } from '../../../shared/game/cards';
import { CardView } from './CardView';
import './cardZoom.css';

// ZOOM DIALOG
/** Modal that shows one thing large over a dimmed backdrop; backdrop click or Escape closes it. */
export function ZoomDialog({ label, onClose, children }: { label: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return <dialog ref={ref} className="card-zoom" aria-label={label}
    onCancel={event => { event.preventDefault(); event.stopPropagation(); onClose(); }}
    onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
    <button type="button" className="card-zoom-dismiss" autoFocus onClick={onClose}>Close</button>
    {children}
  </dialog>;
}

// CARD ZOOM
/** Enlarge the printed card without replacing its rules or tooltips. */
export function CardZoom({ id, onClose, usesSpent = 0 }: { id: CardId; onClose: () => void; usesSpent?: number }) {
  return <ZoomDialog label={getCard(id).name + ' enlarged'} onClose={onClose}>
    <div className="card-zoom-face"><CardView cardId={id} usesSpent={usesSpent} isPreview /></div>
  </ZoomDialog>;
}
