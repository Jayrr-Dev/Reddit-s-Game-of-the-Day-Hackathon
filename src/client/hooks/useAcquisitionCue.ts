import { useEffect, useRef } from 'react';
import { playAcquisitionSound } from '../lib/acquisitionAudio';

/** A reducer emits a fresh token only on gain; storage restoration never emits one. */
export function useAcquisitionCue(cue?: object) {
  const heard = useRef<object | undefined>(undefined);
  useEffect(() => {
    if (cue && cue !== heard.current) {
      heard.current = cue;
      playAcquisitionSound();
    }
  }, [cue]);
}
