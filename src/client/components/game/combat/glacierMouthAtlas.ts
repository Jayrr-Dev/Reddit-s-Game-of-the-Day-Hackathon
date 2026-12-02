import { mammothEyePaint, mammothEyes, mammothEyeTransform } from './mammothFace';
import type { HeroId } from '../../../../shared/game/heroes';

const LIP_UPPER = 'M-6 .3 -2.5-1.15 0-.7 2-1.25 6 .2 0 1.1Z';
const LIP_LOWER = 'M-6 .3 0 1.1 6 .2 2 2.6 -2.7 2.4Z';

type GlacierMouthAtlas = {
  cells: readonly (readonly [x: number, y: number, tilt: number, span: number])[];
  shade: string;
  light: string;
};

// Exact anchors in the original pose plates; the character's head shifts per cell.
const glacierMouths: Partial<Record<HeroId, GlacierMouthAtlas>> = {
  glacierWarden: { cells: [[349, 132, -2, 1.05], [341, 131, -9, 1.04], [320, 114, -2, 1.08]], shade: '#885b46', light: '#b67c61' },
  mammothRider: { cells: [[339.5, 96.8, 0, .92], [330.3, 113, -2, .98], [325.8, 86.5, 1, .9]], shade: '#8f5148', light: '#bd756b' },
  rimeWitch: { cells: [[279, 131, 0, 1.05], [262, 132, -5, 1.12], [234, 104, 2, 1.02]], shade: '#906765', light: '#be8e86' },
  snowRanger: { cells: [[224, 137, -6, 1.1], [223, 129, -9, 1.18], [222, 124, -3, 1.08]], shade: '#905c47', light: '#c38b6e' },
};

/** Three registered mouth cells play with the intact painted Glacier action atlas. */
export function glacierMouthAtlasOf(id: HeroId, width: number, height: number) {
  const face = glacierMouths[id];
  if (!face) return undefined;
  const layers = face.cells.map(([x, y, tilt, span], i) =>
    '<g transform="translate(' + (x + i * width) + ' ' + y + ') rotate(' + tilt + ') scale(' + span + ' 1)">' +
    '<path d="' + LIP_LOWER + '" fill="' + face.light + '"/><path d="' + LIP_UPPER + '" fill="' + face.shade + '"/></g>'
  ).join('');
  const eyes = id === 'mammothRider' ? mammothEyes.slice(1).map((pair, frame) =>
    pair.map(eye => '<g transform="' + mammothEyeTransform(eye, frame * width) + '">' +
      mammothEyePaint.map(plane => '<path d="' + plane.d + '" fill="' + plane.fill + '"/>').join('') + '</g>').join('')
  ).join('') : '';
  return 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="' + width * 3 + '" height="' + height + '">' + layers + eyes + '</svg>');
}
