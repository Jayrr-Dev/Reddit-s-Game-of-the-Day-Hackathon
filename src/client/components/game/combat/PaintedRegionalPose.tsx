import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import type { HeroId } from '../../../../shared/game/heroes';
import { HERO_ATTACK_MS } from '../../../hooks/useHeroTurn';
import type { HeroAction } from '../../../content/heroLooks';
import { paintedPoseManifest } from '../../../content/paintedPoseManifest';
import { PaintedAngelMouth, paintedMouthAtlasOf } from './RegionalMouth';
import { northActionCue } from './HeroOfTheNorthPose';
import { MagicCircle } from '../fx/MagicCircle';
import './painted-regional-pose.css';

const atlases = import.meta.glob('../../../assets/heroes/regions-poses/*.webp', {
  eager: true, query: '?url', import: 'default',
}) as Record<string, string>;

function poseOf(id: HeroId, action: HeroAction | null | undefined) {
  if (!action || action.isCharging) return undefined;
  if (id === 'maren') {
    if (action.moveName === 'Sanctuary') return 'raise';
    if (action.moveName === 'Holy Fire' || action.moveName === 'Smite the Wicked') return 'attack';
  }
  if (id === 'abbess' && (action.moveName === 'Sanctuary' || action.moveName === 'Absolution')) return 'raise';
  if (id === 'valen' && (action.style === 'magic' || action.moveName === 'Brand of Light')) return 'raise';
  if (action.style !== 'support') return 'attack';
  if (action.isBuffing || action.isHealing || action.isSummoning) return 'raise';
}

function atlasFor(id: HeroId) {
  const clip = paintedPoseManifest[id];
  return clip && atlases[`../../../assets/heroes/regions-poses/${clip.asset}.webp`];
}

export function hasPaintedRegionalPose(id: HeroId, action: HeroAction) {
  return id === 'heroOfTheNorth' ? Boolean(northActionCue(action)) : Boolean(atlasFor(id) && poseOf(id, action));
}

/** Show separately painted poses on the original combat clock, without moving the idle art. */
export function PaintedRegionalPose({ id, action, children }: {
  id: HeroId;
  action: HeroAction | null | undefined;
  children: ReactNode;
}) {
  const clip = paintedPoseManifest[id];
  const url = atlasFor(id);
  const [ready, setReady] = useState<string>();
  useEffect(() => {
    if (!url) return;
    let current = true;
    const img = new Image();
    img.src = url;
    void img.decode().then(() => { if (current) setReady(url); }).catch(() => {});
    return () => { current = false; };
  }, [url]);

  if (!url || !clip) return children;
  const cue = ready === url ? poseOf(id, action) : undefined;
  const mouthAtlas = cue ? paintedMouthAtlasOf(id, clip.cellWidth, clip.cellHeight) : undefined;
  return (
    <div className="painted-pose-stage" data-painted-abbess={id === 'abbess' || undefined}
      style={{ '--painted-pose-time': `${HERO_ATTACK_MS}ms` } as CSSProperties}>
      {id === 'abbess' && cue && <div key={action?.moveName} className="abbess-cast-circles"
        data-abbess-circles={action?.moveName ?? cue} data-abbess-cast={cue} aria-hidden="true">
        <div className="abbess-staff-circle"><MagicCircle complexity="large" seed={327}
          color={cue === 'attack' ? '#ffb76c' : action?.moveName === 'Absolution' ? '#dff8b3' : '#ffe5a6'} spinSpeed={0.8} /></div>
        {cue === 'raise' && <div className="abbess-ground-circle"><MagicCircle complexity="large" seed={281}
          color={action?.moveName === 'Absolution' ? '#c1e994' : '#ffe5a6'} placement="ground" spinSpeed={0.55} /></div>}
      </div>}
      <div className="painted-pose-idle" data-painted-hide={cue}>{children}</div>
      {cue && (
        <div key={action?.moveName ?? cue} className="painted-pose-atlas"
          data-painted-pose={cue} data-painted-attack-frames={clip.attackFrames} data-painted-unit={id} data-painted-move={action?.moveName} aria-hidden="true"
          style={{
            backgroundImage: (mouthAtlas ? 'url("' + mouthAtlas + '"), ' : '') + `url("${url}")`,
            '--painted-idle-ratio': clip.idleWidth / clip.idleHeight,
            '--painted-cell-width': clip.cellWidth / clip.idleHeight,
            '--painted-cell-height': clip.cellHeight / clip.idleHeight,
          } as CSSProperties}
        >
          {id === 'angelMage' && <PaintedAngelMouth pose={cue} />}
        </div>
      )}
    </div>
  );
}
