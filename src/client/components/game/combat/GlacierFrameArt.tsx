import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import type { HeroId } from '../../../../shared/game/heroes';
import type { HeroAction } from '../../../content/heroLooks';
import { HERO_ATTACK_MS } from '../../../hooks/useHeroTurn';
import { glacierClipOf } from './glacierClips';
import { glacierMouthAtlasOf } from './glacierMouthAtlas';
import './glacier-frames.css';

const atlasUrls = import.meta.glob('../../../assets/heroes/regions-attacks/*-attack.webp', {
  eager: true, query: '?url', import: 'default',
}) as Record<string, string>;

const clipUrl = (clip: ReturnType<typeof glacierClipOf>) =>
  clip && atlasUrls[`../../../assets/heroes/regions-attacks/${clip.asset}-attack.webp`];

export function GlacierFrameArt({ id, action, children }: {
  id: HeroId;
  action: HeroAction | null | undefined;
  children: ReactNode;
}) {
  const clip = glacierClipOf(id, action?.style);
  const url = clipUrl(clip);
  const attackUrl = clipUrl(glacierClipOf(id));
  const supportUrl = clipUrl(glacierClipOf(id, 'support'));
  const [loaded, setLoaded] = useState<string[]>([]);
  useEffect(() => {
    const images = [...new Set([attackUrl, supportUrl])].flatMap(src => {
      if (!src) return [];
      const atlas = new Image();
      atlas.onload = () => setLoaded(prev => prev.includes(src) ? prev : [...prev, src]);
      atlas.src = src;
      return [atlas];
    });
    return () => { images.forEach(atlas => { atlas.onload = null; }); };
  }, [attackUrl, supportUrl]);

  if (!clip || !url) return children;
  const mouth = clip.asset === 'glacier-warden-brace'
    ? undefined
    : glacierMouthAtlasOf(id, clip.cellWidth, clip.cellHeight ?? 560);
  const playing = loaded.includes(url) && action && clip.styles.includes(action.style);
  return (
    <div className="glacier-frame-stage" style={{ '--glacier-pose-time': `${HERO_ATTACK_MS}ms` } as CSSProperties}>
      <div className="glacier-frame-idle" data-clip-playing={playing ? '' : undefined}>{children}</div>
      {playing && (
        <div className="glacier-frame-reel" key={action.moveName ?? action.style}
          data-glacier-clip={id} data-glacier-move={action.moveName} aria-hidden="true"
          style={{
            '--glacier-atlas': (mouth ? 'url("' + mouth + '"), ' : '') + `url("${url}")`,
            '--glacier-source-ratio': clip.sourceWidth / clip.sourceHeight,
            '--glacier-cell-ratio': clip.cellWidth / (clip.cellHeight ?? 560),
          } as CSSProperties} />
      )}
    </div>
  );
}
