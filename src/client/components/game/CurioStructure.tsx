import { INDOOR_CURIO_POOLS, type CurioDesign, type OutdoorCurioDesign } from '../../../shared/game/curioDesign';
import { EARLY_CURIO_POOLS } from '../../../shared/game/curioRegionalEarly';
import { MIDDLE_CURIO_POOLS } from '../../../shared/game/curioRegionalMiddle';
import { LATE_CURIO_POOLS } from '../../../shared/game/curioRegionalLate';
import { CurioIndoor } from './CurioIndoor';
import { CurioRegionalEarly } from './CurioRegionalEarly';
import { CurioRegionalMiddle } from './CurioRegionalMiddle';
import { CurioRegionalLate } from './CurioRegionalLate';

type Props = { design: CurioDesign; palette: readonly [string, string, string, string] };
const indoorDesigns = Object.values(INDOOR_CURIO_POOLS).flat();
const earlyDesigns = Object.values(EARLY_CURIO_POOLS).flat();
const middleDesigns = Object.values(MIDDLE_CURIO_POOLS).flat();
const lateDesigns = Object.values(LATE_CURIO_POOLS).flat();

/** Match a selected visual ID to its authored SVG pack. */
function hasDesign<T extends CurioDesign>(pool: readonly T[], design: CurioDesign): design is T {
  return pool.some(candidate => candidate === design);
}
export function CurioStructure({ design, palette }: Props) {
  const [stone, shade, wood, light] = palette;
  if (design === 'stone-cross') return <>
    <path d="M-21 16h42l4 5h-50Zm6-6h30l4 6h-38Z" fill={shade} />
    <path d="M-4 10V-7h-11v-8h11v-9h8v9h11v8H4v17Z" fill={stone} />
    <path d="M-2 8V-9h-11v-4h11v-9M-12 13h24" stroke={light} strokeWidth="1.6" />
  </>;
  if (design === 'stacked-boxes') return <>
    <path d="m-23 1 15-4 13 6v16h-28Z" fill={wood} />
    <path d="m5 6 14-4 8 5v12H5Z" fill={shade} />
    <path d="M-12-15H9l7 5v14h-28Z" fill={wood} />
    <path d="M-10-10h24M-7-10V2M7-10V2M-19 5h20m-16 0v12m12-12v12m11-6h16m-7 0v6" stroke={light} />
  </>;
  if (hasDesign(indoorDesigns, design)) return <CurioIndoor design={design} palette={palette} />;
  if (hasDesign(earlyDesigns, design)) return <CurioRegionalEarly design={design} palette={palette} />;
  if (hasDesign(middleDesigns, design)) return <CurioRegionalMiddle design={design} palette={palette} />;
  if (hasDesign(lateDesigns, design)) return <CurioRegionalLate design={design} palette={palette} />;
  return <OutdoorCurio design={design} palette={palette} />;
}

/** Original silhouettes drawn at the same scale as the atlas buildings. */
function OutdoorCurio({ design, palette: [stone, shade, roof, light] }: {
  design: OutdoorCurioDesign; palette: readonly [string, string, string, string];
}) {
  const dark = '#44372e';
  switch (design) {
    case 'statue': return <>
      <path d="M-18 15H17l9 6h-48ZM-14 7h26l5 8h-35Z" fill={shade}/>
      <path d="M-8 7V3l2-12h12L9 7Z" fill={stone}/>
      <path d="m-6-9 1-9 10 1 2 8-4 8m-8-10-8 5m20-5 7-8v23" fill={stone} strokeWidth="2"/>
      <path d="M-4-19v-9l5-3 5 4v8Z" fill={light}/>
      <path d="M-13 11H11m-15-9 4-7" stroke={light} opacity=".7"/>
    </>;
    case 'building': return <>
      <path d="M-26-4h47v22h-47Z" fill={stone}/><path d="m21-4 13-8v20L21 18Z" fill={shade}/>
      <path d="M-30-4-14-24h32l19 12-17 8Z" fill={roof}/>
      <path d="m-14-24 16 10h33m-58 4h44" stroke={light} opacity=".65"/>
      <path d="M-8 18V7l6-4 6 4v11m5-12h8v7H9zM-21 6h8v7h-8Z" fill={dark}/>
      <path d="M-18 7v5m31-5v5m-37-11h43" stroke={light}/>
    </>;
    case 'abandoned-building': return <>
      <path d="M-25 15V-9h51v27l-14 2Z" fill={shade}/>
      <path d="M-30-7-18-27 2-24 7-13l9-11 7-3 10 20-18 2-12-6-11 6Z" fill={roof}/>
      <path d="m-19-23 13 2m28 0 7 12" stroke={light} opacity=".55"/>
      <path d="M-8 17V4h12v14m8-20h9v10h-9m-32-7h9v7h-9Z" fill={dark}/>
      <path d="m-22 2 13 5m18-8 13 8m-29 0 13 3M-33 17l9-4 7 5m35 2 9-5 6 5" stroke="#ad885f" strokeWidth="2.2"/>
    </>;
    case 'ruins': return <>
      <path d="M-28 17V-12h7v-7h12v8h11V-4h6v21H-1V4q-8-10-15 0v13Z" fill={stone}/>
      <path d="M16 17V-6l8-6 6 5v24Z" fill={shade}/>
      <path d="m-28-11 17 1m-16 7 8 1m-8 8h8M1 6h6m11-5 10-3m-8 10h9" stroke={light}/>
      <path d="m-32 19 5-5 6 2 3 4Zm35 0 7-7 5 2 2 6Zm14 0 7-3 7 3-2 2Z" fill={shade}/>
    </>;
    case 'rocks': return <>
      <path d="m-31 12 7-15 12-5 9 5 7 16-8 6h-21Zm24-5 9-20 12-5 10 4 7 23-8 8H-1Z" fill={shade}/>
      <path d="m2-13 12-5 10 4 2 9-15 1-9 11Zm-26 10 12-5 9 5-8 5-14 4Z" fill={stone}/>
      <path d="m17 15 7-7 9 2 5 8-9 3Z" fill={stone}/><path d="m3-9 10-5m-34 16 6-2m39 14 8-1" stroke={light}/>
    </>;
    case 'tree': return <>
      <path d="m-15 19 11-9 1-24 8-1 2 24 11 10-15-3-8 1Z" fill={shade}/>
      <path d="M-24-5q-10-4-4-15 5-6 11-6 2-9 11-7 13-5 18 2 12-1 15 7 11 4 8 12-3 9-13 9-8 7-17 2-10 6-19 1-8 1-10-5Z" fill="#647154"/>
      <path d="M-18-15q3-7 11-8m1 12q8-8 17-6m5 5 9-3" stroke="#a8ad7d" fill="none" strokeWidth="2"/>
      <path d="m-2 9 4-7m-25 16 4-4 3 3m37 1 3-5 3 3" stroke={shade} fill="none"/>
    </>;
    case 'obelisk': return <>
      <path d="M-18 12h33l7 8h-43Z" fill={shade}/>
      <path d="m-11 12 4-37 7-9 9 8 6 38Z" fill={stone}/>
      <path d="M0-34 4 13l11-1-6-38Z" fill={shade}/>
      <path d="m-4-17 5 6-5 6-4-6Zm0 14v8m-13 12h33" stroke={light} fill="none"/>
    </>;
    case 'altar': return <>
      <path d="M-26 17h48l8 5h-60Zm6-7h36l6 7h-48Z" fill={shade}/>
      <path d="M-13 10V-4H9v14Z" fill={stone}/>
      <path d="m-24-6 9-9h31l8 5-7 6h-41Z" fill={stone}/>
      <path d="M-24-6h41m-21 6v6m-3-3h6" stroke={light}/>
      <path d="M-12-12V-23h3v10m20 0v-7h3v7" fill="#d5aa6b"/>
    </>;
    case 'cave': return <>
      <path d="M-35 18l6-13 4-17 10-11 13-8 14 2 8 8 11 5 6 29-11 5Z" fill={shade}/>
      <path d="m-25-12 10-11 13-8 14 2 8 8-9 2-17-3-9 10-8 11-7 6Z" fill={stone}/>
      <path d="M-17 17V2l7-13 9-4 9 3 10 13 1 16Z" fill="#302e2c"/>
      <path d="m-23 11 4-11 5-7m4-15 13-4m17 11 9 11m-45 21 7 3 16-1 6-3" stroke={light} opacity=".65"/>
      <path d="m21 19 7-6 7 2 3 5Z" fill={stone}/>
    </>;
  }
}
