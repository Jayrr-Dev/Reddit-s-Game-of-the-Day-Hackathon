import { useLayoutEffect, useRef } from 'react';
import { getCard, type CardId } from '../../../shared/game/cards';
import { CardView } from './CardView';
import './cardZoom.css';

/** Enlarge the printed card without replacing its rules or tooltips. */
export function CardZoom({ id, onClose }: { id: CardId; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return <dialog ref={ref} className="card-zoom" aria-label={getCard(id).name + ' enlarged'}
    onCancel={event => { event.preventDefault(); event.stopPropagation(); onClose(); }}
    onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
    <button type="button" className="card-zoom-dismiss" autoFocus onClick={onClose}>Close enlarged card</button>
    <div className="card-zoom-face"><CardView cardId={id} isPreview /></div>
  </dialog>;
}
