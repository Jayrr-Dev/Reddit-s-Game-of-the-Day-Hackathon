import type { EarlyCurioDesign } from '../../../shared/game/curioRegionalEarly';

type Props = { design: EarlyCurioDesign; palette: readonly [string, string, string, string] };

/** Wind-worn, frostbound, and forest landmarks drawn for the atlas marker footprint. */
export function CurioRegionalEarly({ design, palette: [stone, shade, roof, light] }: Props) {
  const gold = '#dbad64';
  const ice = '#b6dae0';
  const snow = '#f2f8ed';
  const moss = '#718559';
  const moonlight = '#c8df9c';
  switch (design) {
    case 'lowlands-windmill': return <>
      <path d="m-20 19 5-31h24l5 31Z" fill={stone}/>
      <path d="m9-12 8 5 4 23-7 3Z" fill={shade}/>
      <path d="m-18-11 3-7 12-10 15 12 1 5Z" fill={roof}/>
      <path d="M-9 18V9q4-5 8 0v9m-15-9 4-2m13 6 6-2" fill={shade}/>
      <path d="M0-13v-23m0 23 26 4M0-13V8m0-21-25-4" stroke={shade} strokeWidth="2.6"/>
      <path d="m0-33 8 2-3 15-5 3Zm25 24-2 7L5-8 0-13ZM0 7l-8-2 3-15 5-3Zm-25-24 2-7 18 6 5 5Z" fill={light}/>
      <path d="m3-29 2 1-2 9m17 14L9-8m-12 9 1-10m-18-12 11 4" stroke={roof}/>
      <circle cy="-13" r="3.4" fill={gold}/>
    </>;
    case 'lowlands-sun-fountain': return <>
      <path d="M-29 6-18 0h35l13 6-2 9-12 5h-32l-12-5Z" fill={shade}/>
      <path d="M-29 6-18 0h35l13 6-13 8h-34Z" fill={stone}/>
      <path d="m-22 6 7-3h30l8 3-8 4h-30Z" fill="#668783"/>
      <path d="M-5 8V-7H5V8Zm-7-14 4-4H9l4 4-4 3H-8Z" fill={stone}/>
      <path d="M-2-10v-6h4v6" fill={gold}/>
      <circle cy="-21" r="6.5" fill={gold}/>
      <path d="M0-32v4m0 14v3m-11-10h4m14 0h4m-19-8 3 3m10 10 3 3m0-16-3 3m-10 10-3 3" stroke={gold} strokeWidth="1.7"/>
      <path d="M-8-6q-6 0-9 8M8-6q6 0 9 8" stroke="#b8e2d5" strokeWidth="1.5"/>
      <path d="m-24 13 9 4m29 0 10-4" stroke={light}/>
    </>;
    case 'lowlands-scarecrow': return <>
      <path d="m-21 18 8-4 10 2 10-2 12 5-10 3h-20Z" fill={shade}/>
      <path d="M-2 19-1-19h3l1 38Z" fill={stone}/>
      <path d="m-24-8 17-5h17l15 5-3 5-14-2 5 15-8-1-3 5-5-3-8 1 4-16-13 2Z" fill={roof}/>
      <path d="m-27-10 7 1m-8 2 7 1m-6 2 6-1m43-4 7 1m-6 2 7 1m-7 2 6 1" stroke={gold} strokeWidth="1.7"/>
      <path d="M-7-23h13l-1 8-6 3-5-4Z" fill={gold}/>
      <path d="m-11-24 4-3 3-9 9 2 3 7 6 3-7 3h-13Z" fill={shade}/>
      <path d="m-13-11 19 4m-12 17 2-5m11 3-2-5" stroke={light} opacity=".85"/>
      <path d="m-16 17-3-6m7 6 1-6m21 6 4-5m-1 7 5-3" stroke={gold}/>
    </>;
    case 'glacier-frostbell': return <>
      <path d="m-30 16 5-3h50l5 3-4 5h-51Z" fill={shade}/>
      <path d="M-25 16V-11l10-13 15-7 15 7 10 13v27H13V-8L7-16 0-19l-7 3-6 8v24Z" fill={stone}/>
      <path d="m-25-11 10-13 15-7 15 7 10 13-7 2-7-11-8 2-3-5-10 5-7 8Z" fill={snow}/>
      <path d="m-23 2 10-1m26-1h10m-44 8 8 1m27 0 9-1" stroke={shade}/>
      <path d="M0-17v5m-5 3q0-5 5-5t5 5q0 7 5 11H-10q5-4 5-11Z" fill="#b69355"/>
      <path d="M-10 2q10 4 20 0m-12 3 2 3 2-3" stroke={gold}/>
      <path d="m-22-7 3 9 2-10m33 1 2 7 3-9M-23 15l4 1 4-1m28 0 4 1 5-1" stroke={ice} strokeWidth="1.7"/>
    </>;
    case 'glacier-icebound-sled': return <>
      <path d="m-35 16 8-7 12 4 10-4 13 6 3 6-34 1Z" fill={ice}/>
      <path d="M-26 9h49q7 0 9-7l4 1q-1 12-14 13h-48Z" fill={shade}/>
      <path d="M-21 8v-17m35 17V-9" stroke={shade} strokeWidth="4"/>
      <path d="M-27-10h50l9-6v5l-9 7h-50Z" fill={stone}/>
      <path d="m-20-12 3-11 18-4 14 8 3 8Z" fill={roof}/>
      <path d="m-20-12 3-11 18-4 14 8-10 3-9-3-9 4Z" fill={snow}/>
      <path d="m-10-21 8 11m11-12-3 12" stroke={shade} strokeWidth="2"/>
      <path d="m12 13 7-5 8 4 8-2 2 7-11 5H13Z" fill={ice}/>
      <path d="m20 13 5 2 7-1m-58 0 7 3 8-2" stroke={snow}/>
    </>;
    case 'glacier-crystal-cairn': return <>
      <path d="m-31 17 8-9 15-1 14-5 13 5 12 10-8 5h-45Z" fill={shade}/>
      <path d="m-18 12 4-12 11-3 14 3 8 12-11 4h-20Z" fill={stone}/>
      <path d="m-11 1 1-11 6-7 7 7 1 10Zm11 7 2-29 8-13 9 12-3 29-8 3Zm12 4 9-16 9-4 4 9-10 16Z" fill={ice}/>
      <path d="m10-34 3 13-5 31 8-3 3-29ZM21-4l5 6-5 12 3 3L34 1l-4-9Z" fill="#7199a8" stroke="none"/>
      <path d="m8-24-4 11m21 8-7 12m-21-18-6 8" stroke={snow} strokeWidth="1.8"/>
      <path d="M-23 10l9 2 6-2m16 7 7 1 8-1" stroke={snow} strokeWidth="1.7"/>
    </>;
    case 'wilds-mooncap-ring': return <>
      <path d="m-35 16 11-3 15 1 17-3 21 4 6 5-22 3-35-1Z" fill={shade}/>
      <path d="M-9 14q6-11 3-24h9q-3 13 3 23Z" fill={light}/>
      <path d="M-23-8q6-15 16-17 15-4 26 18-19 10-42-1Z" fill="#88647f"/>
      <path d="M-23-8q21-6 42 1-19 10-42-1Z" fill="#bc9079"/>
      <path d="M-27 17q4-6 3-11h5q-2 5 3 10Zm46 0q3-8 1-13h5q0 6 4 13Z" fill={light}/>
      <path d="M-36 6q7-14 18-9l8 8q-12 7-26 1Zm46-3q8-17 19-11l8 12q-15 6-27-1Z" fill="#a26056"/>
      <path d="m-13-14 3-3m8-4 3 2m7 4 3 3M-28 3l3-2m47-3 3 1" stroke={moonlight} strokeWidth="2.4"/>
      <path d="m-15 16 2-5 2 4m21 2 3-6 2 6" stroke={moss} strokeWidth="1.8"/>
    </>;
    case 'wilds-root-arch': return <>
      <path d="m-34 19 11-14 3-18 13-15 13-3 14 11 5 21 12 17-12-1-8 4-6-8 2-13-4-14-7-5-7 3-7 12-2 15-6 8-7-3Z" fill={shade}/>
      <path d="m-27 16 9-11 2-16 12-13 9-2 10 8 4 16 9 16m-48-7 3-9m37 10 4 7" stroke={stone} strokeWidth="2"/>
      <path d="m-24-4-5-10 9 5m31-13 6-9 4 12m-29-6-6-7-1 10m34 11 10-6-4 9" fill={moss}/>
      <path d="m-17-12 6-8 7-4m18 5 6 5 2 8m-48 18 6-2m43 0 5 3" stroke={moonlight} strokeWidth="1.6"/>
      <path d="M-7 4 2 1l8 5-4 8-13-2Z" fill="#384e3d"/>
      <path d="m-4 6 4 2 5-3m-7 5 4 1" stroke={moonlight}/>
    </>;
    case 'wilds-moth-lantern': return <>
      <path d="m-29 19 9-7 4-7 1-23 6-13 9-4 17 6 10 9-5 5-13-5-9 2-4 12 1 16 10 9-15 2-10-4-5 3Z" fill={shade}/>
      <path d="m-19 15 8-11 1-20 8-12 7-2 15 7m-28 15-4 7m5-22 4-4" stroke={stone} strokeWidth="2"/>
      <path d="m-17-17-9-9 13 4m20-6 5-7 6 10m3 4 10-4-2 8" fill={moss}/>
      <path d="M17-19v8m-5 3 5-4 5 4 3 4-4 13h-8L9-4Z" fill={moonlight}/>
      <path d="M9-4h16m-13 11h10m-7-11-1 10m5-10 2 10" strokeWidth="1.1"/>
      <path d="m29-9 3-4 3 1-1 4-4 1-4-2-1-4 3 1Zm1 17 4-1 2 2-2 2-4-1-4 1-1-2 2-2Z" fill={gold} strokeWidth=".8"/>
      <path d="m3 16 5-3 6 3 9-3 5 4" stroke={moss} strokeWidth="2"/>
    </>;
  }
}
