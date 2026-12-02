import type { HeroId } from '../../../../shared/game/heroes';
import type { HeroActionStyle } from '../../../content/heroLooks';

type GlacierClip = { asset: string; sourceWidth: number; sourceHeight: number; cellWidth: number; cellHeight?: number; styles: readonly HeroActionStyle[] };

const CLIPS: Partial<Record<HeroId, GlacierClip>> = {
  frostbornSpearman: { asset: 'frostborn-spearman', sourceWidth: 292, sourceHeight: 501, cellWidth: 457, styles: ["melee"] },
  glacierWarden: { asset: 'glacier-warden', sourceWidth: 380, sourceHeight: 480, cellWidth: 621, styles: ["melee"] },
  mammothRider: { asset: 'mammoth-rider', sourceWidth: 446, sourceHeight: 614, cellWidth: 664, cellHeight: 630, styles: ["melee"] },
  frostTrapper: { asset: 'frost-trapper', sourceWidth: 411, sourceHeight: 469, cellWidth: 687, styles: ["range"] },
  snowRanger: { asset: 'snow-ranger', sourceWidth: 280, sourceHeight: 491, cellWidth: 447, styles: ["range"] },
  harpoonWhaler: { asset: 'harpoon-whaler', sourceWidth: 405, sourceHeight: 484, cellWidth: 656, styles: ["range"] },
  rimeWitch: { asset: 'rime-witch', sourceWidth: 321, sourceHeight: 505, cellWidth: 498, styles: ["magic","support"] },
  hearthPriest: { asset: 'hearth-priest', sourceWidth: 342, sourceHeight: 490, cellWidth: 547, styles: ["magic","support"] },
};

const WARDEN_BRACE: GlacierClip = {
  asset: 'glacier-warden-brace', sourceWidth: 380, sourceHeight: 480, cellWidth: 621, styles: ['support'],
};

export const glacierClipOf = (id: HeroId, style?: HeroActionStyle) =>
  id === 'glacierWarden' && style === 'support' ? WARDEN_BRACE : CLIPS[id];

export const hasGlacierClip = (id: HeroId, style: HeroActionStyle) =>
  glacierClipOf(id, style)?.styles.includes(style) ?? false;
