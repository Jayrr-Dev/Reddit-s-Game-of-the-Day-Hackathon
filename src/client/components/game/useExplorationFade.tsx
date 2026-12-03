import { useEffect, useRef, useState } from 'react';
import './explorationFade.css';

type FadePhase = 'out' | 'in';
const COVER_MS = 620;
const REVEAL_MS = 760;

export function useExplorationFade() {
  const [phase, setPhase] = useState<FadePhase>();
  const pending = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(pending.current), []);

  function play(reveal: () => void) {
    if (pending.current !== undefined) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      reveal();
      return;
    }
    setPhase('out');
    pending.current = window.setTimeout(() => {
      try {
        reveal();
      } finally {
        setPhase('in');
        pending.current = window.setTimeout(() => {
          pending.current = undefined;
          setPhase(undefined);
        }, REVEAL_MS);
      }
    }, COVER_MS);
  }

  return { play, busy: !!phase, curtain: phase ? <div key={phase} className="exploration-fade" data-fade={phase} aria-hidden="true"
    style={{ animationDuration: (phase === 'out' ? COVER_MS : REVEAL_MS) + 'ms' }} /> : null };
}
