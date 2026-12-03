import { useEffect, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import type { CardId } from '../../../../shared/game/cards';
import type { Imbue } from '../../../../shared/game/types';
import type { CardBox } from '../../../hooks/useCardDrag';
import { CardView } from '../CardView';
import './card-ash.css';

export type CardAshCue = { id: number; cardId: CardId; imbues: readonly Imbue[]; box: CardBox };

export function CardAsh({ cue, onEnd }: { cue: CardAshCue; onEnd: (id: number) => void }) {
  useEffect(() => {
    const timer = window.setTimeout(() => onEnd(cue.id), 1900);
    return () => window.clearTimeout(timer);
  }, [cue.id, onEnd]);

  return createPortal(
    <div className="card-ash" aria-hidden="true" style={{
      left: cue.box.center.x, top: cue.box.center.y, width: cue.box.width, height: cue.box.height,
    }}>
      <div className="card-ash-card"><CardView cardId={cue.cardId} imbues={cue.imbues} size="fan" /></div>
      <span className="card-ash-flame" />
      {Array.from({ length: 18 }, (_, index) => <i key={index} style={{
        '--ash-x': ((index % 4) * 26 + 10) + '%',
        '--ash-y': (92 - Math.floor(index / 3) * 16) + '%',
        '--ash-drift': ((index % 5) * 13 - 26) + 'px',
        '--ash-delay': (260 + Math.floor(index / 3) * 188 + (index % 3) * 29) + 'ms',
        '--ash-size': (2 + index % 4) + 'px',
      } as CSSProperties} />)}
    </div>,
    document.body,
  );
}
