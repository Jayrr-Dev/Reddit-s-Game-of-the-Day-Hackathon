import { useLayoutEffect, useRef } from 'react';
import { RIO_INTRO_SCREECH_HOLDS } from '../../../content/rioIntroCue';
import { RIO_THUNDERCRY_HOLDS } from '../../../content/rioThundercryMotion';
import airborneSheet from '../../../assets/heroes/rio-action-thundercry.webp';
import { rioFeatherFilter } from '../../../content/rioPalette';
import { playSound } from '../../../lib/gameAudio';

const sheets = Object.values(import.meta.glob<string>('../../../assets/heroes/rio-intro-screech.webp', { eager: true, query: '?url', import: 'default' }));
const groundedSheet = sheets[0];
const decoded = new Map<string, Promise<void>>();
function decodeScreech(sheet: string): Promise<void> {
  const existing = decoded.get(sheet);
  if (existing) return existing;
  const image = new Image();
  image.src = sheet;
  const ready = image.decode().catch(error => { decoded.delete(sheet); throw error; });
  decoded.set(sheet, ready);
  return ready;
}

export function preloadRioScreech() {
  if (groundedSheet) void decodeScreech(groundedSheet).catch(() => {});
}

/** All poses share a fixed root; airborne Proud Cry uses the authored flight cels without any bolt or seal. */
export function RioScreechMotion({ airborne = false, proud = false }: { airborne?: boolean; proud?: boolean } = {}) {
  const target = useRef<HTMLDivElement>(null);
  const sheet = airborne ? airborneSheet : groundedSheet;
  const holds = airborne ? RIO_THUNDERCRY_HOLDS : RIO_INTRO_SCREECH_HOLDS;
  useLayoutEffect(() => {
    const layer = target.current;
    if (!layer) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const duration = holds.reduce<number>((total, hold) => total + hold, 0);
    const mouthOpensAt = holds.slice(0, 3).reduce<number>((total, hold) => total + hold, 0);
    const t0 = performance.now();
    let motion: Animation | undefined;
    let removed = false;
    const sound = () => { if (!layer.closest('[inert]')) playSound('griffonTakeoff', .98, .8); };
    let soundTimer: number | undefined;
    if (proud) soundTimer = window.setTimeout(sound, mouthOpensAt);
    if (sheet && layer.animate && !reduced) void decodeScreech(sheet).then(() => {
      if (removed || performance.now() - t0 >= duration) return;
      let elapsed = 0;
      const poses: Keyframe[] = holds.map((hold, index) => {
        const offset = elapsed / duration;
        elapsed += hold;
        return { offset, backgroundPosition: '' + (index % 3) * 50 + '% ' + Math.floor(index / 3) * 50 + '%', easing: 'steps(1,end)' };
      });
      poses.push({ ...poses.at(-1), offset: 1 });
      motion = layer.animate(poses, { fill: 'both', duration });
      motion.currentTime = performance.now() - t0;
      layer.dataset.rioIntroScreech = '';
    }).catch(() => {});
    return () => {
      removed = true;
      window.clearTimeout(soundTimer);
      motion?.cancel();
      delete layer.dataset.rioIntroScreech;
    };
  }, [holds, proud, sheet]);
  return <div className="rio-screech-frame" data-rio-proud-cry={proud || undefined} aria-hidden="true">
    <div ref={target} style={{ backgroundImage: sheet && 'url("' + sheet + '")', filter: airborne ? rioFeatherFilter : undefined }} />
  </div>;
}