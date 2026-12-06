import type { MiddleCurioDesign } from '../../../shared/game/curioRegionalMiddle';

type Palette = readonly [stone: string, shade: string, roof: string, light: string];

/** Hand-drawn landmarks for the Reach's pilgrims, Dominion's workshops and the Astral ruins. */
export function CurioRegionalMiddle({ design, palette: [stone, shade, roof, light] }: { design: MiddleCurioDesign; palette: Palette }) {
  const brass = '#b88949';
  const rust = '#a65f42';
  const ember = '#ffc276';
  const silver = '#c8bcdf';
  const violet = '#61557c';
  switch (design) {
    case 'reach-bell': return <>
      <path d="M-32 16h55l10 6h-60Z" fill={shade}/>
      <path d="M-27 16v-31h7v31Zm43 0v-31h7v31Z" fill={stone}/>
      <path d="M-29-15h55v-7L6-34l-11 3-24 11Z" fill={roof}/>
      <path d="m-29-20 24-11 11-3 6 8m-34 8h39" stroke={light} opacity=".74"/>
      <path d="M-2-14v6m-10 9a10 10 0 0 1 20 0q0 6 5 8h-30q5-3 5-8Z" fill={brass}/>
      <path d="M-12 6H8m-10-11q-6 2-6 8" stroke={light}/>
      <path d="M-5 9h7v4l-3 2-4-2Z" fill={shade}/>
    </>;
    case 'reach-triptych': return <>
      <path d="M-37 16h64l9 4-10 3h-57Z" fill={shade}/>
      <path d="M-33 17V-9l10-8 11 8V17m24 0V-9l10-8 11 8v26" fill={stone}/>
      <path d="M-15 17v-33L0-33l15 17v33Z" fill={stone}/>
      <path d="M-10 12v-24L0-25l10 13v24Zm-17 1V-7l4-4 5 4v20Zm45 0V-7l4-4 5 4v20Z" fill={roof}/>
      <path d="M-2-13 1-18l3 5-3 6Zm-3 16 6-7 7 7-7 3Zm-20-3 2-3 2 3-2 5Zm45 0 2-3 2 3-2 5Z" fill={light} stroke="none"/>
      <path d="M-32 16h62m-42 4h23" stroke={light} opacity=".75"/>
    </>;
    case 'reach-pilgrim-column': return <>
      <path d="m-27 16 9-5 32 1 10 8-9 3h-31Z" fill={shade}/>
      <path d="m-11 13 2-34h16l3 34Z" fill={stone}/>
      <path d="m-8-20 14 1 4 32H4Z" fill={shade}/>
      <path d="m-15-22 7-6h16l7 6-5 4h-22Z" fill={light}/>
      <path d="M-11-21H9m-22 36H9" stroke={light}/>
      <path d="M1-27v-8m-6 3H7" stroke={brass} strokeWidth="2"/>
      <path d="M-13-9q-9 4-17-2l5 10-4 7q10 5 19-5Z" fill="#a16261"/>
      <path d="M-9 1q12 6 26-10l-1 9 6 5Q7 15-9 7Z" fill={brass}/>
      <path d="m-7-15-1 19m-14-8 8 2m25 0 4-3" stroke={light} opacity=".6"/>
    </>;
    case 'dominion-ore-cart': return <>
      <path d="m-37 18 56-5 16 4-55 8Zm1-7 55-5 15 3-55 8Z" fill={shade}/>
      <circle cx="-17" cy="14" r="7" fill="#524a49"/><circle cx="14" cy="12" r="7" fill="#524a49"/>
      <path d="M-20 14h6m-3-3v6m28-5h6m-3-3v6" stroke={light} opacity=".75"/>
      <path d="m-27-10 4-10 11-5 7 7 10-8 13 2 8 12-15 7h-28Z" fill={stone}/>
      <path d="m-14-19 3-4 5 7m11-5 4-3 9 2m-39 7 5-2 8 4" stroke={ember} strokeWidth="2"/>
      <path d="m-32-10 47 2 14-7-3 17-13 8-38-1Z" fill={rust}/>
      <path d="m13 10 2-18 14-7-3 17Z" fill={shade}/>
      <path d="m-30-5 42 2 15-8m-46 7 3 12M3-3 2 9" stroke={light} opacity=".74"/>
    </>;
    case 'dominion-steam-vent': return <>
      <path d="m-35 17 4-15 12-6 28 4 13-5 13 12-4 11-31 5Z" fill={shade}/>
      <path d="m-25 12 4-10 15-2 3 5 19-5 8 9-6 7h-37Z" fill={stone}/>
      <path d="M-18 9V-9l14-5 20 4v19l-14 6Z" fill={rust}/>
      <ellipse cx="-1" cy="-10" rx="17" ry="6" fill={brass}/>
      <ellipse cx="-1" cy="-10" rx="12" ry="3" fill="#5f4844"/>
      <path d="M-13-4v11m5-9v11m11-9v11m7-13v11" stroke={light} opacity=".7"/>
      <path d="M-5-12q-11-5-6-11 3-4 8-3-4 3-1 6 6 2 3 8Zm9 2q-2-5 4-9 8-5 6-11 12 5 4 12-8 4-8 8Z" fill="#e3d8c5" opacity=".95" stroke={shade}/>
      <path d="m-27 14 8-4m39 4 7-3" stroke={ember} opacity=".78"/>
    </>;
    case 'dominion-lift-wheel': return <>
      <path d="m-30 16 61-1 6 7h-71Z" fill={shade}/>
      <path d="m-23 17 8-41h6l-6 41Zm46 0-9-41H8l6 41Z" fill={rust}/>
      <path d="M-18-22H18v7h-36Z" fill={stone}/>
      <path d="M-15 16h31m-29-36h26" stroke={light}/>
      <path d="m-3-32 6 0 1 3 4 2 3-1 4 4-1 3 2 4 3 1v6l-3 1-2 4 1 3-4 4-3-1-4 2-1 3h-6l-1-3-4-2-3 1-4-4 1-3-2-4-3-1v-6l3-1 2-4-1-3 4-4 3 1 4-2Z" fill={brass}/>
      <circle cx="0" cy="-13" r="12" fill={shade}/>
      <path d="M-10-13h20M0-23v20m-7-17L7-6m0-14L-7-6" stroke={brass} strokeWidth="2"/>
      <circle cx="0" cy="-13" r="3" fill={light}/>
      <path d="m16-12 11 5v19l-7 4m7-21v16" fill="none" stroke={shade} strokeWidth="2"/>
    </>;
    case 'astral-sighting-scope': return <>
      <path d="M-25 16h45l7 6h-58Z" fill={shade}/>
      <path d="M-15 16-2-8l5 3-10 21ZM5-5l13 21h-8L0-2Z" fill={stone}/>
      <path d="M-3 14h8v5h-8Z" fill={light}/>
      <path d="m-24-3 41-26 7 10-43 24Z" fill={violet}/>
      <path d="m-17-7 7 9m14-23 7 10m-38 5 8 12-5 3-8-12Z" fill={silver}/>
      <path d="m14-29 7-5 10 14-8 4Z" fill={stone}/>
      <path d="m20-31 3-2 8 12-3 2Z" fill="#74b8c5"/>
      <path d="M27-29l7-2m-3-3 1 7" stroke={silver} opacity=".8"/>
    </>;
    case 'astral-armillary': return <>
      <path d="M-19 16h38l8 6h-54Z" fill={shade}/>
      <path d="m-6-5 12 0 4 22h-20Z" fill={stone}/>
      <path d="M-9 12H8m-6-4 3 8" stroke={light}/>
      <circle cx="0" cy="-13" r="20" fill={violet} fillOpacity=".55" stroke={silver} strokeWidth="2"/>
      <ellipse cy="-13" cx="0" rx="26" ry="8" transform="rotate(-25 0 -13)" stroke={brass} strokeWidth="2"/>
      <ellipse cy="-13" cx="0" rx="22" ry="8" transform="rotate(64 0 -13)" stroke={silver} strokeWidth="1.8"/>
      <path d="M0-22l2 6 6 3-6 2-2 6-2-6-6-2 6-3Z" fill="#e2c8a0" stroke={violet}/>
      <path d="M-4-32h8m-4-4v6m18 13h5" stroke={light}/>
    </>;
    case 'astral-fallen-star': return <>
      <path d="m-36 16 9-8 10 2 11-5 24 2 8 5 8 2-2 5-12 4h-44Z" fill={shade}/>
      <path d="m-17 14 3-13-3-16 10 5 10-19 12 13 4 15 7 9-9 8-21 2Z" fill={violet}/>
      <path d="m3-29 12 13 4 15-12-7-2 20-9 6 2-19-5-9Z" fill={silver}/>
      <path d="m-12 1 5 4 5-6 9-7 7-3m-15 25 6-2 8-10 6-3" stroke="#9fe0df" strokeWidth="1.8"/>
      <path d="m-33 16 10-2 5 4m38-6 6 3h6m-42-34v6m-3-3h6m29-9v6m-3-3h6" stroke={light} opacity=".85"/>
    </>;
  }
}
