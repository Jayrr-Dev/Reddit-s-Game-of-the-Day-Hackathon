import { useLayoutEffect, useRef } from 'react';
import { RIO_INTRO_SCREECH_DURATION_MS, RIO_INTRO_SCREECH_HOLDS } from '../../../content/rioIntroCue';

const sheets = Object.values(import.meta.glob<string>('../../../assets/heroes/rio-intro-screech.webp', { eager: true, query: '?url', import: 'default' }));
const sheet = sheets[0];
let decoded: Promise<void> | undefined;
function decodeScreech(): Promise<void> {
  if (!sheet) return Promise.reject(new Error('Rio screech atlas not available'));
  if (!decoded) {
    const image = new Image();
    image.src = sheet;
    decoded = image.decode().catch(error => { decoded = undefined; throw error; });
  }
  return decoded;
}

export function preloadRioScreech() {
  if (sheet) void decodeScreech().catch(() => {});
}

/** No stage translation: the authored cels stay planted on the same feet as idle. */
export function RioScreechMotion() {
  const target = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const layer = target.current;
    if (!layer?.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t0 = performance.now();
    let motion: Animation | undefined;
    let removed = false;
    void decodeScreech().then(() => {
      if (removed || performance.now() - t0 >= RIO_INTRO_SCREECH_DURATION_MS) return;
      let elapsed = 0;
      const poses: Keyframe[] = RIO_INTRO_SCREECH_HOLDS.map((hold, index) => {
        const offset = elapsed / RIO_INTRO_SCREECH_DURATION_MS;
        elapsed += hold;
        return { offset, backgroundPosition: `${(index % 3) * 50}% ${Math.floor(index / 3) * 50}%`, easing: 'steps(1,end)' };
      });
      poses.push({ ...poses.at(-1), offset: 1 });
      motion = layer.animate(poses, { fill: 'both', duration: RIO_INTRO_SCREECH_DURATION_MS });
      motion.currentTime = performance.now() - t0;
      layer.dataset.rioIntroScreech = '';
    }).catch(() => {});
    return () => { removed = true; motion?.cancel(); delete layer.dataset.rioIntroScreech; };
  }, []);
  if (!sheet) return null;
  return <div className="rio-screech-frame" aria-hidden="true">
    <div ref={target} style={{ backgroundImage: `url("${sheet}")` }} />
  </div>;
}
