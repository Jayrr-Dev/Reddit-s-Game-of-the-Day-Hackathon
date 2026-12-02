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

export function GlacierFrameArt({ id, action, children }: {
  id: HeroId;
  action: HeroAction | null | undefined;
  children: ReactNode;
}) {
  const clip = glacierClipOf(id);
  const url = clip && atlasUrls[`../../../assets/heroes/regions-attacks/${clip.asset}-attack.webp`];
  const [loaded, setLoaded] = useState<string>();
  useEffect(() => {
    if (!url) return;
    const atlas = new Image();
    atlas.onload = () => setLoaded(url);
    atlas.src = url;
    return () => { atlas.onload = null; };
  }, [url]);

  if (!clip || !url) return children;
  const mouth = glacierMouthAtlasOf(id, clip.cellWidth, clip.cellHeight ?? 560);
  const playing = loaded === url && action && clip.styles.some(style => style === action.style);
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
