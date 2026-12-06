import { useEffect, useRef } from 'react';
import { playAcquisitionSound, playCardStash, playLegendaryFind } from '../lib/acquisitionAudio';
import type { AcquisitionCue } from '../lib/acquisition';

/** A reducer emits a fresh token only on gain; storage restoration never emits one. */
export function useAcquisitionCue(cue?: AcquisitionCue) {
  const heard = useRef<AcquisitionCue | undefined>(undefined);
  useEffect(() => {
    if (cue && cue !== heard.current) {
      heard.current = cue;
      if (cue.legendary) playLegendaryFind();
      else if (cue.kind === 'card') playCardStash();
      else playAcquisitionSound();
    }
  }, [cue]);
}
