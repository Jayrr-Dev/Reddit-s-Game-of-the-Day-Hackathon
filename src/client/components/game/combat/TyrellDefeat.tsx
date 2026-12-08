import { useLayoutEffect, useRef, type CSSProperties } from 'react';
import sheet from '../../../assets/heroes/tyrell-defeat.svg';
import neutral from '../../../assets/heroes/regions/kings-hand-tyrell.webp';
import {
  TYRELL_DEFEAT_CEL_START_MS, TYRELL_DEFEAT_CONTACT_MS, TYRELL_DEFEAT_FADE_MS, TYRELL_DEFEAT_MS,
} from '../../../content/tyrellDefeatMotion';
import { tyrellFramePosition, TYRELL_LEGACY_DISPLAY_SCALE } from '../../../content/tyrellMotion';
import { prefersReducedMotion } from '../../../lib/motion';
import './tyrell-defeat.css';

const last = TYRELL_DEFEAT_CEL_START_MS.length - 2;
const position = (index: number) => tyrellFramePosition(index, 2);

let preloaded = false;
export function preloadTyrellDefeat() {
  if (preloaded) return;
  preloaded = true;
  const image = new Image();
  image.src = sheet;
  void image.decode().catch(() => { preloaded = false; });
}

/** Draws only the defeated body: the shared formation keeps its original seat. */
export function TyrellDefeat({ scale = TYRELL_LEGACY_DISPLAY_SCALE }: { scale?: number }) {
  const art = useRef<HTMLDivElement>(null);
  const start = useRef<HTMLImageElement>(null);
  useLayoutEffect(() => {
    const sprite = art.current;
    const standing = start.current;
    if (!sprite?.animate || !standing?.animate || prefersReducedMotion()) return;
    const playback = { duration: TYRELL_DEFEAT_MS, fill: 'both' as const };
    const first = TYRELL_DEFEAT_CEL_START_MS[1]! / TYRELL_DEFEAT_MS;
    const neutralMotion = standing.animate([
      { visibility: 'visible', easing: 'steps(1,end)' },
      { visibility: 'hidden', offset: first },
      { visibility: 'hidden' },
    ], playback);
    const spriteMotion = sprite.animate([
      { backgroundPosition: position(0), visibility: 'hidden', easing: 'steps(1,end)' },
      ...TYRELL_DEFEAT_CEL_START_MS.slice(1).map((ms, index) => ({
        backgroundPosition: position(index), visibility: 'visible',
        offset: ms / TYRELL_DEFEAT_MS, easing: 'steps(1,end)',
      })),
      { backgroundPosition: position(last), offset: 1 },
    ], playback);
    return () => { spriteMotion.cancel(); neutralMotion.cancel(); };
  }, []);
  return <div className="tyrell-defeat" data-tyrell-defeat="" aria-hidden="true" style={{
    scale, '--tyrell-impact': TYRELL_DEFEAT_CONTACT_MS + 'ms',
    '--tyrell-fade': TYRELL_DEFEAT_FADE_MS + 'ms',
    '--tyrell-fade-start': (TYRELL_DEFEAT_MS - TYRELL_DEFEAT_FADE_MS) + 'ms',
  } as CSSProperties}>
    <div className="tyrell-defeat-square">
      <img ref={start} className="tyrell-defeat-neutral" src={neutral} alt="" draggable={false} />
      <div ref={art} className="tyrell-defeat-cel" data-tyrell-defeat-cel=""
        style={{ backgroundImage: 'url("' + sheet + '")', backgroundPosition: position(last) }} />
      <i className="tyrell-defeat-dust" />
    </div>
  </div>;
}