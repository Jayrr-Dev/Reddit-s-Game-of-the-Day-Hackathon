import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { getCard, type CardId } from '../../../shared/game/cards';
import { CardInspection } from './CardInspection';
import { CardView } from './CardView';

type Grab = { id: number; start: number; scroll: number; dragging: boolean };
const DRAG_THRESHOLD_PX = 5;

/** A single row of real card faces. Touch uses native scrolling. */
export function DraftedCardRow({ cards }: { cards: readonly CardId[] }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const grab = useRef<Grab | null>(null);
  const suppressClick = useRef(false);
  const [inspected, setInspected] = useState<CardId | null>(null);

  // Mark only directions with content beyond the edge, including after a resize or a new pick.
  useLayoutEffect(() => {
    const strip = scrollRef.current;
    if (!strip) return;
    const updateEdges = () => {
      strip.toggleAttribute('data-more-left', strip.scrollLeft > 1);
      strip.toggleAttribute('data-more-right', strip.scrollWidth - strip.clientWidth - strip.scrollLeft > 1);
    };
    const observer = new ResizeObserver(updateEdges);
    observer.observe(strip);
    if (strip.firstElementChild) observer.observe(strip.firstElementChild);
    strip.addEventListener('scroll', updateEdges, { passive: true });
    updateEdges();
    return () => {
      strip.removeEventListener('scroll', updateEdges);
      observer.disconnect();
    };
  }, []);

  /** Start a mouse grab only when there are more cards offscreen. */
  function startGrab(event: PointerEvent<HTMLDivElement>) {
    suppressClick.current = false;
    const strip = event.currentTarget;
    if (event.pointerType !== 'mouse' || event.button !== 0 || strip.scrollWidth <= strip.clientWidth) return;
    grab.current = { id: event.pointerId, start: event.clientX, scroll: strip.scrollLeft, dragging: false };
  }

  /** Capture after moving so an ordinary click still opens the card. */
  function drag(event: PointerEvent<HTMLDivElement>) {
    const state = grab.current;
    if (!state || state.id !== event.pointerId) return;
    const strip = event.currentTarget;
    const delta = event.clientX - state.start;
    if (!state.dragging) {
      if (Math.abs(delta) < DRAG_THRESHOLD_PX) return;
      state.dragging = true;
      suppressClick.current = true;
      strip.setPointerCapture(event.pointerId);
      strip.dataset.dragging = '';
    }
    strip.scrollLeft = state.scroll - delta;
  }

  /** Release capture after an up or cancel, without opening a card. */
  function endGrab(event: PointerEvent<HTMLDivElement>) {
    const state = grab.current;
    if (!state || state.id !== event.pointerId) return;
    grab.current = null;
    const strip = event.currentTarget;
    delete strip.dataset.dragging;
    if (strip.hasPointerCapture(state.id)) strip.releasePointerCapture(state.id);
  }

  return <>
    <div ref={scrollRef} role="region" aria-label="Drafted cards" tabIndex={0} className="drafted-card-scroll"
      onPointerDown={startGrab} onPointerMove={drag} onPointerUp={endGrab} onPointerCancel={endGrab}
      onPointerLeave={event => { if (!grab.current?.dragging) endGrab(event); }}
      onLostPointerCapture={endGrab} onDragStart={event => event.preventDefault()}
      onClickCapture={event => {
        if (!suppressClick.current || event.detail === 0) return;
        suppressClick.current = false;
        event.stopPropagation();
      }}>
      <ul className="drafted-card-row">
        {cards.map((id, index) => <li key={index + ':' + id}>
          <CardView cardId={id} size="fan" label={'Inspect ' + getCard(id).name}
            onClick={() => setInspected(id)} />
        </li>)}
      </ul>
    </div>
    {inspected && <CardInspection id={inspected} onClose={() => setInspected(null)} />}
  </>;
}
