import type { HeroId } from '../../../../shared/game/heroes';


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
  rimeWitch: {
    view: '0 0 321 505',
    upper: 'M154 105l4.5-1.7 2.5.5 2.6-.7 4.4 1.9-6.7 1.1Z',
    lower: 'M155 105.4l6.3.4 5.7-.4-4.8 2.5-2.9-.1Z',
    shade: '#8a625e',
    light: '#bf8f89',
  },
  mammothRider: {
    view: '0 0 373 513',
    upper: 'M180 62l4.2-1.8 2.5.5 2.3-.6 4.5 2-6.7 1Z',
    lower: 'M181 62.3l5.8.6 5.7-.6-4.7 2.4-3-.1Z',
    shade: '#8a6050',
    light: '#bf8c74',
  },
};

/** Register the lips to the source canvas, including the Rime Witch's layered cast. */
export function RegionalMouth({ id }: { id: HeroId }) {
  const face = faces[id];
  if (!face) return null;
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 size-full"
      data-regional-mouth={id}
      viewBox={face.view}
      preserveAspectRatio="xMidYMax meet"
    >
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
