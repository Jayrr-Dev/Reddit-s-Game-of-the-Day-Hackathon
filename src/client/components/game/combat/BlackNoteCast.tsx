import { useEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';
import type { PendingWaitPlay } from '../../../../shared/game/combat';
import type { Point } from '../../../hooks/useCardDrag';
import { playBlackNoteCue } from '../../../lib/gameAudio';
import { BLACK_NOTE_SEAL_MS, isBlackNoteCard } from '../../../lib/waitMotion';
import { BlackNoteSeal, blackNoteSealPoint } from './BlackNoteSeal';

type CastStamp = { id: string; target: number; point: Point };

/** Stamp the named enemy only when gameplay accepts a newly paid Black Note. */
export function BlackNoteCast({ pending, viewRef }: {
  pending: readonly PendingWaitPlay[] | undefined;
  viewRef: RefObject<HTMLElement | null>;
}) {
  const seen = useRef(pending);
  const clear = useRef<number | undefined>(undefined);
  const [stamp, setStamp] = useState<CastStamp>();
  useEffect(() => () => window.clearTimeout(clear.current), []);

  useEffect(() => {
    const previous = seen.current;
    seen.current = pending;
    const cast = pending?.find(spell => isBlackNoteCard(spell.cardId) && !previous?.some(old => old.id === spell.id));
    const target = cast?.plan.picks[0];
    const view = viewRef.current;
    if (!cast || target === undefined || target < 0 || !view || view.closest('[inert]')) return;
    const point = blackNoteSealPoint(view, target);
    let live = true;
    queueMicrotask(() => {
      if (!live) return;
      playBlackNoteCue('cast');
      if (!point) return;
      window.clearTimeout(clear.current);
      setStamp({ id: cast.id, target, point });
      clear.current = window.setTimeout(() => setStamp(undefined), BLACK_NOTE_SEAL_MS);
    });
    return () => { live = false; };
  }, [pending, viewRef]);

  return stamp && <div className="black-note-landing" key={stamp.id} data-black-note-cast={stamp.target} aria-hidden="true"
    style={{ left: stamp.point.x, top: stamp.point.y, visibility: 'visible',
      '--black-note-delay': '0ms', '--black-note-duration': BLACK_NOTE_SEAL_MS + 'ms' } as CSSProperties}>
    <BlackNoteSeal/>
  </div>;
}
