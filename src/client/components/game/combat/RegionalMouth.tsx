import { mammothEyePaint, mammothEyes, mammothEyeTransform } from './mammothFace';
import type { HeroId } from '../../../../shared/game/heroes';
import { paintedPoseManifest } from '../../../content/paintedPoseManifest';

type MouthPoint = readonly [x: number, y: number];
type DracoMouth = {
  idle: MouthPoint;
  cells: readonly [MouthPoint | null, MouthPoint | null, MouthPoint | null];
  shade: string;
  light: string;
};
const dracoMouths: Partial<Record<HeroId, DracoMouth>> = {
  sunKnight: { idle: [174, 98], cells: [[203, 182], [223, 216], [198, 189]], shade: '#896247', light: '#b98e69' },
  dragonTamer: { idle: [167, 67], cells: [null, null, [164, 134]], shade: '#775047', light: '#ae7b6a' },
  eclipseMage: { idle: [159, 97], cells: [[203, 164], null, [200, 183]], shade: '#857060', light: '#b29b84' },
  drakeSquire: { idle: [156, 140], cells: [[234, 211], [219, 224], [241, 211]], shade: '#7f553c', light: '#ae7b56' },
};
const DRACO_UPPER = 'M-6 .3 -2.5-1.15 0-.7 2-1.25 6 .2 0 1.1Z';
const DRACO_LOWER = 'M-6 .3 0 1.1 6 .2 2 2.6 -2.7 2.4Z';

/** Pack the mouth overlay in the same cells as the painted poses so both swap on one clock. */
export function paintedMouthAtlasOf(id: HeroId, width: number, height: number) {
  const face = dracoMouths[id];
  if (!face) return undefined;
  const layers = face.cells.map((p, i) => p
    ? '<g transform="translate(' + (p[0] + i * width) + ' ' + p[1] + ')"><path d="' + DRACO_LOWER + '" fill="' + face.light + '"/><path d="' + DRACO_UPPER + '" fill="' + face.shade + '"/></g>'
    : '').join('');
  return 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="' + width * 3 + '" height="' + height + '">' + layers + '</svg>');
}



const angelMageFace = {
  view: '0 0 606 700',
  upper: 'M294 241 300 238.5 304 239.25 308 238.5 314 241 304 242.3Z',
  lower: 'M294 241 304 242.3 314 241 308 245 301 245Z',
  shade: '#805742',
  light: '#aa735b',
};

const faces: Partial<Record<HeroId, {
  view: string;
  upper: string;
  lower: string;
  shade: string;
  light: string;
}>> = {
  angelMage: angelMageFace,
  snowRanger: {
    view: '0 0 280 491',
    upper: 'M132 111l4.5-2 2.5.7 2.4-.8 4.6 2.3-7.1 1.1Z',
    lower: 'M133 111.3l6 .6 6-.5-4.7 2.8-3.1-.2Z',
    shade: '#87583f',
    light: '#bc8564',
  },
  glacierWarden: {
    view: '0 0 380 480',
    upper: 'M206 96l5-1.9 2.7.4 2.9-.7 4.6 2.1-6.8 1.2Z',
    lower: 'M207 96.3l7 .8 6-.8-4.9 2.6-3.6-.1Z',
    shade: '#86563c',
    light: '#b77a55',
  },
  mammothRider: {
    view: '0 0 446 614',
    upper: 'M212.5 86.6l3.8-1.4 2 .5 2-.5 3.3 1.3-5.3 1.1Z',
    lower: 'M213 87l5.3.6 4.8-.7-3.4 2.2-3.1-.1Z',
    shade: '#8f5148',
    light: '#bd756b',
  },
  rimeWitch: {
    view: '0 0 321 505',
    upper: 'M154 105l4.5-1.7 2.5.5 2.6-.7 4.4 1.9-6.7 1.1Z',
    lower: 'M155 105.4l6.3.4 5.7-.4-4.8 2.5-2.9-.1Z',
    shade: '#8a625e',
    light: '#bf8f89',
  },
};

/** Register the lips to the source canvas, including the Rime Witch's layered cast. */
export function RegionalMouth({ id }: { id: HeroId }) {
  const face = faces[id];
  const draco = dracoMouths[id];
  const art = paintedPoseManifest[id];
  if (!face && draco && art) return (
    <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full"
      data-regional-mouth={id} viewBox={'0 0 ' + art.idleWidth + ' ' + art.idleHeight}
      preserveAspectRatio="xMidYMax meet">
      <g transform={'translate(' + draco.idle.join(' ') + ')'}>
        <path d={DRACO_LOWER} fill={draco.light} />
        <path d={DRACO_UPPER} fill={draco.shade} />
      </g>
    </svg>
  );
  if (!face) return null;
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 size-full"
      data-regional-mouth={id}
      viewBox={face.view}
      preserveAspectRatio="xMidYMax meet"
    >
      {id === 'mammothRider' && mammothEyes[0].map(eye => (
        <g key={eye[0]} data-mammoth-drawn-eye="" transform={mammothEyeTransform(eye)}>
          {mammothEyePaint.map(plane => <path key={plane.fill} d={plane.d} fill={plane.fill} />)}
        </g>
      ))}
      <path d={face.lower} fill={face.light} />
      <path d={face.upper} fill={face.shade} />
    </svg>
  );
}

/** The action atlas has three separately painted positions for the same mouth. */
export function PaintedAngelMouth({ pose }: { pose: 'attack' | 'raise' }) {
  const face = angelMageFace;
  const mouth = (x: number, y: number, className?: string) => (
    <g transform={'translate(' + (x - 304) + ' ' + (y - 241) + ')'} className={className}>
      <path d={face.lower} fill={face.light} />
      <path d={face.upper} fill={face.shade} />
    </g>
  );
  return (
    <svg className="painted-angel-mouth" data-regional-mouth="angelMage" aria-hidden="true"
      viewBox="0 0 616 770">
      {pose === 'raise' ? mouth(299, 287) : <>
        {mouth(312, 313, 'painted-angel-mouth-ready')}
        {mouth(309, 312, 'painted-angel-mouth-contact')}
      </>}
    </svg>
  );
}
