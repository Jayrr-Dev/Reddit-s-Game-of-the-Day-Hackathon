import type { LateCurioDesign } from '../../../shared/game/curioRegionalLate';

/** Site-specific silhouettes for the three upper regions of the Conquest. */
export function CurioRegionalLate({ design, palette: [stone, shade, accent, light] }: {
  design: LateCurioDesign;
  palette: readonly [string, string, string, string];
}) {
  const brass = '#d9a754';
  const ember = '#e48243';
  const twilight = '#827aa2';
  const ice = '#c0dce2';
  switch (design) {
    case 'dawnfire-sundial': return <>
      <path d="M-26 15-13 9H15l13 6-5 5h-43Z" fill={shade}/>
      <path d="M-11 14-8 0H8l4 14Z" fill={stone}/>
      <ellipse cx="0" cy="-6" rx="28" ry="13" fill={shade}/>
      <ellipse cx="0" cy="-9" rx="28" ry="12" fill={brass}/>
      <path d="M-24-8 24-10M0-18v18m-19-16 38 13m-38 0 38-13" stroke={light} opacity=".7"/>
      <path d="m-7-9 10-20 11 18Z" fill={accent}/>
      <path d="m3-29 2 17" stroke={light}/>
    </>;
    case 'dawnfire-kiln': return <>
      <path d="M-34 16-25 9l10 4 31-1 10-4 9 9-10 4h-49Z" fill={shade}/>
      <path d="M-24 16v-14q2-14 15-20v-12h17v12q14 7 17 20v14Z" fill={stone}/>
      <path d="M8-30v12q14 7 17 20v14h-8V2q-3-15-12-19v-13Z" fill={shade}/>
      <path d="M-11 16V7a11 11 0 0 1 22 0v9Z" fill="#613834"/>
      <path d="M-8 15q-3-6 3-9l2 4 4-8q9 9 5 13Z" fill={ember}/>
      <path d="M-21-4h8m3-8 14-1m-29 15h9m-8 8h7m4-37H8m4 24h10" stroke={light} opacity=".8"/>
    </>;
    case 'dawnfire-cistern': return <>
      <path d="m-33 9 11-8 44-2 12 9-4 8-11 5h-38l-11-5Z" fill={shade}/>
      <path d="m-33 9 11-8 44-2 12 9-13 7h-42Z" fill={stone}/>
      <path d="m-24 8 6-4 37-2 8 5-9 4h-37Z" fill="#64959a"/>
      <path d="M-16 7v-23l5-9h25l7 9v22h-5v-19l-5-6H-8l-3 6V7Z" fill={brass}/>
      <path d="M-7-19 5-29l8 10M2-15v14m-3 5h11m-20 13h18" fill="none" stroke={light} strokeWidth="1.4"/>
    </>;
    case 'eclipse-gate': return <>
      <path d="M-35 16h69v4h-69Z" fill={shade}/>
      <path d="M-31 16v-16q0-17 15-25 15 8 15 25v16h-6V0q0-11-9-17-9 6-9 17v16Z" fill={stone}/>
      <path d="M3 16V0q0-17 14-26 14 9 14 26v16h-6V0q0-11-8-18-8 7-8 18v16Z" fill={twilight}/>
      <path d="M-16-25v-7m-7 5 4 3m36-2v-7m4 15 4 4M-24 5h-7M25 7h6" stroke={light}/>
      <path d="m-2-6 3-5 3 5-3 5Z" fill={light}/>
    </>;
    case 'eclipse-mirrors': return <>
      <path d="m-31 16 7-6h14l6 6-4 4h-22Zm34 0 6-5h17l5 5-3 4H8Z" fill={shade}/>
      <path d="M-21 14v-20l8-4-3 24Zm34 0-2-23 7-7 2 30Z" fill={stone}/>
      <path d="M-27-29a16 16 0 1 0 22 19q-16 1-22-19Z" fill={brass}/>
      <path d="M23-27A15 15 0 1 1 4-9q16 1 19-18Z" fill={twilight}/>
      <path d="M-24-19q4 8 11 10M22-18q-4 8-10 9" stroke={light}/>
      <path d="m1-33 3 6 5 3-5 3-3 6-3-6-5-3 5-3Z" fill={light} strokeWidth=".8"/>
    </>;
    case 'eclipse-meteor': return <>
      <path d="M-35 18-21 9l9 1L4 5l18 5 13 7-14 4h-43Z" fill={shade}/>
      <path d="m-19 12-5-9 8-15 12-4 7-12 14 5 9 11-1 16-9 11Z" fill="#565269"/>
      <path d="m-16-12 12-4 7-12 14 5 6 8-13-3-8 10-11-2-12 15-3-2Z" fill={twilight}/>
      <path d="m3-24 2 10-9 8 6 7-3 10M5-14l12 2 4 5M2 1l12 5" fill="none" stroke="#dfbff4" strokeWidth="1.8"/>
      <path d="m-30 15 4-4 6 2m42 5 5-4 4 3" stroke={light}/>
    </>;
    case 'summit-vane': return <>
      <path d="m-23 16 8-5h29l10 5-6 5h-37Z" fill={shade}/>
      <path d="m-10 14 4-28 8-14 7 12 4 30Z" fill={stone}/>
      <path d="m2-28 2 15 9 27h-6L1-12Z" fill={shade}/>
      <path d="M-25-28h40v-5l12 7-12 7v-5h-40l5-2Z" fill={ice}/>
      <path d="m-11 14 5-5h7m15 7 7-3 6 4m-19-18h9m-36-15h7" fill="none" stroke={light}/>
    </>;
    case 'summit-bridge': return <>
      <path d="M-37 18-32 6l10-5 3 9 1 9ZM18 18l3-10 7-6 8 4 3 13Z" fill={shade}/>
      <path d="M-28 10Q-14-17 0-13 15-15 28 10l-6 2Q10-10 0-7-10-9-22 12Z" fill={stone}/>
      <path d="M-28 11V0l1-5h5l2 5v3m40 0V0l2-5h5l1 5v11M-23 2Q0-28 23 2" fill="none" stroke={ice} strokeWidth="1.5"/>
      <path d="M-16 0v-6m8 0v-6M0-8v-6m8 8v-6m8 12v-6m-35 19-4 5m43-5 4 5" stroke={light}/>
    </>;
    case 'summit-harp': return <>
      <path d="m-31 17 9-5h43l8 5-4 4h-52Z" fill={shade}/>
      <path d="M-23 15-22-31l6-3 37 40v9h-7v-6l-31-34v40Z" fill={stone}/>
      <path d="M-17 12H21v5h-38Z" fill={shade}/>
      <path d="M-12-20v32m5-27v27m5-21v21m5-15v15m5-10v10m5-4v4" stroke={ice} strokeWidth="1.2"/>
      <path d="M5-23q9-5 18-1m-14 8q10-5 20 0m-6 6 9-1" stroke={light} strokeWidth="1.2" fill="none"/>
    </>;
  }
}
