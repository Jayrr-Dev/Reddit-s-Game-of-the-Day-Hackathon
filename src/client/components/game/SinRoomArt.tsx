import type { CSSProperties } from 'react';
import type { SinCurioScene } from '../../../shared/game/sinCurios';
import { SIN_SCENES } from '../../content/sinScenes';
import greed from '../../assets/heroes/greed.webp';
import sloth from '../../assets/heroes/sloth.webp';
import envy from '../../assets/heroes/envy.webp';
import lust from '../../assets/heroes/lust.webp';
import pride from '../../assets/heroes/pride.webp';
import gluttony from '../../assets/heroes/gluttony.webp';
import wrath from '../../assets/heroes/regions/previous-lord-of-wrath.webp';
import { ProgressiveImg } from '../ui/ProgressiveImage';
import { CreatureFigure } from './combat/CreatureFigure';
import './sinRoomArt.css';

// --- LAYERS ---
const ROOMS = import.meta.glob<string>('../../assets/npcs/sin-room-empty-*.webp', {
  eager: true, query: '?url', import: 'default',
});
const STILLS = { greed, sloth, envy, lust, pride, gluttony, wrath };
const PLACEMENT = {
  greed: { x: 48, baseline: 92, scale: 58 },
  sloth: { x: 48, baseline: 83, scale: 62 },
  envy: { x: 47, baseline: 81, scale: 52 },
  lust: { x: 48, baseline: 80, scale: 68 },
  pride: { x: 47, baseline: 81, scale: 68 },
  gluttony: { x: 47, baseline: 82, scale: 59 },
  wrath: { x: 47, baseline: 81, scale: 67 },
} satisfies Record<SinCurioScene, { x: number; baseline: number; scale: number }>;

/** Composites the unit's actual idle rig over its character-free room. */
export function SinRoomArt({ sin, tile = false, backdrop }: { sin: SinCurioScene; tile?: boolean; backdrop?: string }) {
  const room = backdrop ?? ROOMS[`../../assets/npcs/sin-room-empty-${sin}.webp`];
  if (!room) return <span className="sin-room-art" data-sin-room={sin}
    data-sin-tile={tile || undefined} data-sin-original="" aria-hidden="true">
    <ProgressiveImg src={SIN_SCENES[sin].art} alt="" className="sin-room-plate"
      loading={tile ? 'lazy' : 'eager'} decoding="async" />
  </span>;
  const { x, baseline, scale } = PLACEMENT[sin];
  const style: CSSProperties & Record<`--sin-${string}`, string> = {
    '--sin-x': x + '%', '--sin-baseline': baseline + '%', '--sin-scale': scale + '%',
  };
  const hasIdleRig = sin !== 'wrath' && sin !== 'greed';
  return <span className="sin-room-art" data-sin-room={sin} data-sin-tile={tile || undefined} style={style} aria-hidden="true">
    <ProgressiveImg src={room} alt="" className="sin-room-plate" loading={tile ? 'lazy' : 'eager'} decoding="async" />
    <span className="sin-room-shadow" />
    <span className="sin-room-host">
      {tile || !hasIdleRig ? <ProgressiveImg src={STILLS[sin]} alt="" className="sin-room-sprite"
        data-sin-staged-idle={!tile || undefined} loading={tile ? 'lazy' : 'eager'} decoding="async" />
        : <CreatureFigure heroId={sin} size={3} />}
    </span>
  </span>;
}
