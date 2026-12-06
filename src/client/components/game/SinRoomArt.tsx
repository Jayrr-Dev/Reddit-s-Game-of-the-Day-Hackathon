import type { CSSProperties } from 'react';
import type { SinCurioScene } from '../../../shared/game/sinCurios';
import { openingLairPlate, regionalSinPlate, SIN_SCENES } from '../../content/sinScenes';
import greed from '../../assets/heroes/greed.webp';
import sloth from '../../assets/heroes/sloth.webp';
import envy from '../../assets/heroes/envy.webp';
import lust from '../../assets/heroes/lust.webp';
import pride from '../../assets/heroes/pride.webp';
import gluttony from '../../assets/heroes/gluttony.webp';
import waysideRoad from '../../assets/terrain/wayside-road.webp';
import wrath from '../../assets/heroes/regions/previous-lord-of-wrath.webp';
import { ProgressiveImg } from '../ui/ProgressiveImage';
import { CreatureFigure } from './combat/CreatureFigure';
import { SpeechBubble } from '../ui/SpeechBubble';
import { TypedSpeechText } from '../ui/TypedSpeechText';
import './sinRoomArt.css';
import './sinOpeningAtmosphere.css';

// --- LAYERS ---
const ROOMS = import.meta.glob<string>('../../assets/npcs/sin-room-empty-*.webp', {
  eager: true, query: '?url', import: 'default',
});
const STILLS = { greed, sloth, envy, lust, pride, gluttony, wrath };
const SCALE_UP = 1.5;
// Alpha bounds measured from the sprite assets (visible rows, not the SVG canvas).
// Rig offsets also include the nested stage insets from CreatureFigure.
const ALPHA_PADDING = {
  greed: [0, 0], sloth: [.026, .074], envy: [.002, .052], lust: [.013, .019],
  pride: [.05, .06], gluttony: [.088, .128], wrath: [.011, .011],
} satisfies Record<SinCurioScene, readonly [number, number]>;
const PLACEMENT = {
  greed: { x: 53, floor: 6, lift: 0, scale: 58, shadow: 38 },
  sloth: { x: 53, floor: 5, lift: 0, scale: 62, shadow: 46 },
  envy: { x: 53, floor: 7, lift: 0, scale: 52, shadow: 39 },
  lust: { x: 53, floor: 7, lift: 0, scale: 68, shadow: 19 },
  pride: { x: 53, floor: 6, lift: 0, scale: 68, shadow: 23 },
  gluttony: { x: 53, floor: 7, lift: 6, scale: 59, shadow: 40 },
  wrath: { x: 53, floor: 7, lift: 0, scale: 67, shadow: 26 },
} satisfies Record<SinCurioScene, { x: number; floor: number; lift: number; scale: number; shadow: number }>;
const OPENING_FLOOR = { greed: 36, sloth: 42.25, envy: 42, lust: 37, pride: 41, gluttony: 48, wrath: 0 } satisfies Record<SinCurioScene, number>;
const OPENING_X = { greed: 29, sloth: 32, envy: 31, lust: 35, pride: 33, gluttony: 29, wrath: 31 } satisfies Record<SinCurioScene, number>;

// --- GREED BLINK ---
// Greed's single eye, measured on heroes/greed.webp (850x775): the gold lens spans
// x 417-472, y 122-140. The lid is drawn a little larger so it hides the lens fully.
const GREED_ART = { width: 850, height: 775 };
const GREED_LID = 'M407 131 Q445 104 483 131 Q445 158 407 131 Z';
const GREED_LASH = 'M407 131 Q445 158 483 131';

/**
 * An eyelid laid over the Greed sprite in the same box, fit and idle motion
 * (preserveAspectRatio matches the img's object-fit: contain, bottom), so it
 * stays on the eye. CSS drops it shut for a moment every few seconds.
 */
function GreedBlink() {
  return <svg className="sin-room-sprite greed-blink" data-sin-staged-idle aria-hidden="true"
    viewBox={`0 0 ${GREED_ART.width} ${GREED_ART.height}`} preserveAspectRatio="xMidYMax meet">
    <g className="greed-blink-lid">
      <path d={GREED_LID} fill="#a8566a" />
      <path d={GREED_LASH} fill="none" stroke="#3c1320" strokeWidth={3} strokeLinejoin="round" />
    </g>
  </svg>;
}

/** Composites the unit's actual idle rig over its character-free room. */
export function SinRoomArt({ sin, tile = false, backdrop, opening = false, roaming = false, openingLine, openingLeaving, openingVoiceSide }: {
  sin: SinCurioScene; tile?: boolean; backdrop?: string; opening?: boolean; roaming?: boolean; openingLine?: string; openingLeaving?: boolean | undefined; openingVoiceSide?: 'left' | 'right';
}) {
  const regional = !opening && !backdrop ? regionalSinPlate(sin) : undefined;
  const room = opening ? openingLairPlate(sin) : roaming ? waysideRoad : backdrop ?? regional?.art ?? ROOMS[`../../assets/npcs/sin-room-empty-${sin}.webp`];
  if (!room) return <span className="sin-room-art" data-sin-room={sin}
    data-sin-tile={tile || undefined} data-sin-original="" aria-hidden="true">
    <ProgressiveImg src={SIN_SCENES[sin].art} alt="" className="sin-room-plate"
      loading={tile ? 'lazy' : 'eager'} decoding="async" />
  </span>;
  const { x, floor, lift, scale, shadow } = PLACEMENT[sin];
  const rig = !tile && sin !== 'greed' && sin !== 'wrath';
  const style: CSSProperties & Record<`--sin-${string}`, string> = {
    '--sin-x': (opening ? OPENING_X[sin] : regional?.x ?? x) + '%', '--sin-floor-depth': (opening ? OPENING_FLOOR[sin] : regional ? 100 - regional.y : floor) / 100 + '', '--sin-lift': lift + 'cqh',
    '--sin-scale': scale * SCALE_UP + '%', '--sin-shadow-size': shadow + 'cqh',
    '--sin-alpha-padding': ALPHA_PADDING[sin][rig ? 1 : 0] + '',
    ...(regional && { '--sin-cover-depth': regional.cover + 'cqw', '--sin-stage-width': 2 * (100 - regional.x) + 'cqw' }),
  };
  return <div className="sin-room-art" data-sin-room={sin} data-sin-tile={tile || undefined}
    data-sin-region={!!regional || undefined} data-sin-backdrop={opening ? 'opening' : backdrop ? 'forge' : undefined} style={style} aria-hidden={openingLine ? undefined : true}>
    <ProgressiveImg src={room} alt="" className="sin-room-plate" loading={tile ? 'lazy' : 'eager'} decoding="async" />
    {shadow > 0 && <span className="sin-room-shadow" />}
    {sin === 'sloth' && !tile && !backdrop &&
      <span className="sin-sloth-paw-shadows" />}
    <span className="sin-room-host" data-sin-rig={rig || undefined}>
      {tile || sin === 'greed' || sin === 'wrath' ? <ProgressiveImg src={STILLS[sin]} alt="" className="sin-room-sprite"
        data-sin-staged-idle={!tile || undefined} loading={tile ? 'lazy' : 'eager'} decoding="async" />
        : <CreatureFigure heroId={sin} size={3} />}
      {sin === 'greed' && !tile && <GreedBlink />}
    </span>
    {opening && !tile && <span className="sin-opening-dust" aria-hidden="true"><span /></span>}
    {opening && openingLine && <SpeechBubble className="sin-opening-voice" tail={openingVoiceSide === 'left' ? 'right' : 'left'} data-speech-leaving={openingLeaving || undefined} aria-hidden={openingLeaving || undefined}><TypedSpeechText key={openingLine} text={openingLine} /></SpeechBubble>}
  </div>;
}
