import { useEffect, useState, type CSSProperties } from 'react';
import type { HeroAction } from '../../../content/heroLooks';
import { HERO_ATTACK_MS } from '../../../hooks/useHeroTurn';
import idleMotion from '../../../assets/heroes/stag-breathing-idle.webp';
import './winterfall-stag.css';

const atlases = import.meta.glob('../../../assets/heroes/winterfall-stag/*.webp', {
  eager: true, query: '?url', import: 'default',
}) as Record<string, string>;

type Clip = 'antler-charge' | 'winterfall-sweep' | 'lock-the-plates' | 'avalanche-slam';

const cues: Readonly<Record<string, Clip>> = {
  'Antler Charge': 'antler-charge',
  'Winterfall Sweep': 'winterfall-sweep',
  'Antler Clamp': 'winterfall-sweep',
  'Lock the Plates': 'lock-the-plates',
  'Iron Refit': 'lock-the-plates',
  'Avalanche Windup': 'avalanche-slam',
  'Avalanche Slam': 'avalanche-slam',
  'Iron Avalanche': 'avalanche-slam',
};

const atlasFor = (name: Clip) => atlases[`../../../assets/heroes/winterfall-stag/${name}.webp`];

export function WinterfallStagFigure({ src, action }: { src: string; action?: HeroAction | null | undefined }) {
  const [idleMotionFailed, setIdleMotionFailed] = useState(false);
  const [ready, setReady] = useState<ReadonlySet<string>>(() => new Set());
  useEffect(() => {
    let mounted = true;
    for (const url of Object.values(atlases)) {
      const img = new Image();
      img.src = url;
      void img.decode().then(() => {
        // Reject an animated single-cell file or a wrong-sized sheet rather than crop the boss.
        if (mounted && img.naturalWidth === 1536 && img.naturalHeight === 1536) {
          setReady(previous => previous.has(url) ? previous : new Set([...previous, url]));
        }
      }).catch(() => {});
    }
    return () => { mounted = false; };
  }, []);

  const move = action?.moveName;
  const clip = move && cues[move];
  const url = clip && atlasFor(clip);
  const playing = Boolean(url && ready.has(url));
  return <div className="winterfall-stag-stage" data-winterfall-stag="" aria-hidden="true">
    <div className="winterfall-stag-cell">
      <picture className="block size-full">
        {!idleMotionFailed && <source media="(prefers-reduced-motion: no-preference)" type="image/webp" srcSet={idleMotion} />}
        <img src={src} className="winterfall-stag-idle" draggable={false} alt="" data-hidden={playing || undefined}
          onError={() => setIdleMotionFailed(true)} />
      </picture>
      {playing && <div key={move}
        className="winterfall-stag-atlas" data-winterfall-cue={move} data-hold={move === 'Avalanche Windup' || undefined}
        style={{ backgroundImage: `url("${url}")`, '--stag-action-time': `${HERO_ATTACK_MS}ms` } as CSSProperties} />}
    </div>
  </div>;
}
