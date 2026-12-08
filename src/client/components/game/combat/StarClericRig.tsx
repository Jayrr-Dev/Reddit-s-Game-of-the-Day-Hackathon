import type { HeroAction } from '../../../content/heroLooks';
import { useProgressiveImage } from '../../../hooks/useProgressiveImage';
import starClericLeft from '../../../assets/heroes/regions-rigs/star-cleric-wing-left.webp';
import starClericRight from '../../../assets/heroes/regions-rigs/star-cleric-wing-right.webp';
import starClericTorso from '../../../assets/heroes/regions-rigs/star-cleric-torso.webp';

// --- STAR CLERIC ---
// Each wing is painted behind the central body on the exact original canvas.
const WIDTH = 900;
const HEIGHT = 746;

/** Select the wind-up and release for the existing enemy move. */
const clericClip = (moveName?: string) => {
  if (moveName === 'Light Arrow' || moveName === 'Volley of Light') return 'arrow';
  if (moveName === 'Healing Light' || moveName === 'Purify') return 'heal';
  return 'idle';
};

/** Paint the independent wings only after all three layers are ready. */
export const StarClericRig = ({ action }: { action: HeroAction | null | undefined }) => {
  const left = useProgressiveImage(starClericLeft);
  const right = useProgressiveImage(starClericRight);
  const torso = useProgressiveImage(starClericTorso);
  if (left.isPlaceholder || right.isPlaceholder || torso.isPlaceholder) return null;
  const clip = clericClip(action?.moveName);
  return (
    <svg aria-hidden="true" className="regional-cleric-rig" data-cleric-clip={clip}
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="xMidYMax meet">
      <image key={clip + '-left'} className="regional-cleric-left" href={left.src} width={WIDTH} height={HEIGHT} />
      <image key={clip + '-right'} className="regional-cleric-right" href={right.src} width={WIDTH} height={HEIGHT} />
      <image href={torso.src} width={WIDTH} height={HEIGHT} />
    </svg>
  );
};

