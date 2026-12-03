// --- CARD PLACEMENT DEMO ---
import { useRef, useState, type PointerEvent } from 'react';
import { CardView } from '../CardView';
import { CardAltar, CardAltarButton } from '../CardAltar';
import { getCard, type CardId } from '../../../../shared/game/cards';

const CARD = 'emberRune';
const THRESHOLD = 5;
type DragSession = { pointerId: number; x: number; y: number; bounds: DOMRect; moved: boolean };

/** Preview-only drag surface; a regular button provides equal access without dragging. */
export function CardPlacementSurface({ card, placed, onPlace }: { card: CardId; placed: boolean; onPlace: () => void }) {
  const [over, setOver] = useState(false);
  const recess = useRef<HTMLDivElement>(null);
  const drag = useRef<DragSession>(null);

  /** Remember the target geometry before moving the card. */
  const start = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary || event.button !== 0 || !recess.current) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { pointerId:event.pointerId, x:event.clientX, y:event.clientY,
      bounds:recess.current.getBoundingClientRect(), moved:false };
  };

  /** Test the release point against the actual recess, not its ornamental ring. */
  const inside = (event: PointerEvent<HTMLDivElement>, bounds: DOMRect) =>
    event.clientX >= bounds.left && event.clientX <= bounds.right
    && event.clientY >= bounds.top && event.clientY <= bounds.bottom;

  /** Move only the card layer, without rerendering the game card on each pixel. */
  const move = (event: PointerEvent<HTMLDivElement>) => {
    const session = drag.current;
    if (!session || event.pointerId !== session.pointerId) return;
    const dx = event.clientX - session.x;
    const dy = event.clientY - session.y;
    if (!session.moved && Math.hypot(dx, dy) < THRESHOLD) return;
    session.moved = true;
    event.currentTarget.dataset.dragging = 'true';
    event.currentTarget.style.transform = `translate3d(${dx}px,${dy}px,0)`;
    setOver(inside(event, session.bounds));
  };

  /** Snap valid drops into the altar; invalid or cancelled drags return to the tray. */
  const finish = (event: PointerEvent<HTMLDivElement>) => {
    const session = drag.current;
    if (!session || event.pointerId !== session.pointerId) return;
    drag.current = null;
    delete event.currentTarget.dataset.dragging;
    event.currentTarget.style.removeProperty('transform');
    setOver(false);
    if (event.type === 'pointerup' && session.moved && inside(event, session.bounds)) onPlace();
  };

  return <div className="placement-board">
      <CardAltar charged={placed || over} recessRef={recess}
        card={placed ? <CardView cardId={card} size="offer" isPreview/> : undefined}/>
      <div className="placement-tray" aria-label="Card tray">
        {!placed ? <div className="placement-card" onPointerDown={start} onPointerMove={move}
          onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish}>
          <CardView cardId={card} size="offer" isPreview/>
        </div> : <span>Card offered</span>}
      </div>
    </div>;
}

/** Free demo uses the same placement surface as offering events. */
export function CardPlacementDemo() {
  const [placed, setPlaced] = useState(false);
  const name = getCard(CARD).name;
  return <section className="demo-table placement-demo" aria-label="Card Altar">
    <header className="demo-table-heading">
      <span>Free demo</span><h1>Card Altar</h1>
      <p>Drag the card into the altar's center or choose Place card.</p>
    </header>
    <CardPlacementSurface card={CARD} placed={placed} onPlace={() => setPlaced(true)} />
    <div className="demo-table-actions placement-actions">
      <CardAltarButton onClick={() => setPlaced(!placed)}>{placed ? 'Reset altar' : 'Place card'}</CardAltarButton>
      <p role="status">{placed ? name + ' placed.' : 'No run changes.'}</p>
    </div>
  </section>;
}
