// ===================================================================
// USE REPLAY ON HIT
// A hit's flinch used to replay by re-keying the wrapper around the
// figure, which unmounted and rebuilt the whole drawing on every hit.
// For big rigs (Mikhael's 25-cel wind atlas, masks and filters) a
// multi-hit card like Shadow Barrage rebuilt it 4 times in a row and
// the fight stuttered. This rewinds the wrapper's own CSS animation
// instead, so the figure stays mounted and the flinch looks the same.
// ===================================================================

import { useLayoutEffect, useRef } from 'react';

// --- HOOK ---
/** Ref for an element whose CSS animations restart each time `hitId` changes. */
export const useReplayOnHit = <T extends HTMLElement>(hitId: number | null) => {
  const ref = useRef<T>(null);
  useLayoutEffect(() => {
    // getAnimations is missing in test DOMs; the class change still plays it.
    if (hitId === null) return;
    ref.current?.getAnimations?.().forEach((animation) => {
      animation.currentTime = 0;
      animation.play();
    });
  }, [hitId]);
  return ref;
};
