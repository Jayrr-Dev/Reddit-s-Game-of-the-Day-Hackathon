import type { IndoorCurioDesign } from '../../../shared/game/curioDesign';

type Palette = readonly [stone: string, shade: string, cloth: string, light: string];
const brass = '#d3a363';
const flame = '#ffe5a6';

/** Furniture and relics sit on the room floor rather than drawing a second room or badge. */
export function CurioIndoor({ design, palette }: { design: IndoorCurioDesign; palette: Palette }) {
  const [stone, shade, cloth, light] = palette;
  switch (design) {
    case 'empty-throne': return <>
      <path d="M-28 15h56l5 6h-66Zm6-7h44l6 7h-56Z" fill={shade}/>
      <path d="M-18 8v-31l8-3 10-9 11 9 7 3V8Z" fill={stone}/>
      <path d="M-12 2v-22l12-8 12 8V2Z" fill="#87505a"/>
      <path d="M-22-2h7v12h-7Zm37 0h7v12h-7Z" fill={brass}/>
      <path d="m0-21 4 5-4 5-4-5Z" fill={light} strokeWidth=".9"/>
      <path d="M-13 2h26v5h-26Z" fill={cloth}/>
    </>;
    case 'royal-standard': return <>
      <path d="M-25 17h50l6 4h-62Z" fill={shade}/>
      <path d="M0 16v-46m-22 6h44" stroke={brass} strokeWidth="3"/>
      <path d="m-18-23 36 1v29L0 16-18 7Z" fill="#793f4f"/>
      <path d="M-13-19v23L0 11 13 4v-23M-7-7l4 3 3-6 3 6 4-3-2 9H-5Z" stroke={brass} strokeWidth="1.3"/>
      <path d="m-3-29 3-5 3 5-3 4Z" fill={brass}/>
    </>;
    case 'armour-stand': return <>
      <path d="M-26 17h51l6 4h-62Z" fill={shade}/><path d="M-2 8h4v10h-4Z" fill={brass}/>
      <path d="M-17-13l-10 4 5 10 9-2 3 11H10l3-11 9 2 5-10-10-4Z" fill={shade}/>
      <path d="m-15-12 15 5 15-5-6 21H-9Z" fill={stone}/>
      <path d="M-10-15v-11l10-7 10 7v11L1-10Z" fill={stone}/>
      <path d="m-7-23 15-2-1 4-12 2Zm-13 17 5-3m34 1-4-1M0-4V6" stroke={light} strokeWidth="1.7"/>
    </>;
    case 'ceremonial-gong': return <>
      <path d="M-29 17h58l4 5h-66Z" fill={shade}/>
      <path d="M-23 18v-43h46v43m-49-43h52m-46 38-8 6m48-6 8 6" stroke={stone} strokeWidth="4"/>
      <path d="m-12-24 4 8m20-8-4 8" stroke={light}/>
      <circle cx="0" cy="-2" r="16" fill={brass}/>
      <circle cx="0" cy="-2" r="12" fill="#ae7849"/>
      <circle cx="0" cy="-2" r="5" fill={brass}/>
      <path d="M-9-8q4-5 10-4m8 16q-4 5-9 5" stroke={light} opacity=".75"/>
    </>;
    case 'sealed-sarcophagus': return <>
      <path d="m-34 10 9-12 53-3 6 7v13l-9 6h-49Z" fill={shade}/>
      <path d="m-34 10 11-19 34-3 13 5 10 9-13 9Z" fill={stone}/>
      <path d="m-23 7 7-12 25-3 13 9-7 6Z" fill={shade}/>
      <path d="m-10 4 3-7 8-1 4 5-4 4Zm16-2 8-2M-28 13h50m-47 3h44" stroke={light}/>
      <path d="m4 8 7-2 6 2-2 5-7 1Z" fill="#9c5545"/>
    </>;
    case 'hidden-bookcase': return <>
      <path d="M-26-26h49l7 6v38l-7 4h-49Z" fill={shade}/>
      <path d="M-29-29h54v6h-54Zm3 47h49v5h-49Z" fill={cloth}/>
      <path d="M-21-21h37v36h-37Z" fill="#473528"/>
      <path d="M-18-9v-10h4v10Zm6 0v-9h4v9Zm6 0v-11h5v11ZM-18 5V-5h7V5Zm9 0v-8h4v8Zm8-14 2-9 5 1-2 8Z" fill={brass} strokeWidth=".8"/>
      <path d="M-22-8h26m-26 14h24" stroke={stone} strokeWidth="2"/>
      <path d="m8-22 13 3v39L8 14Z" fill={cloth}/><path d="M12-5v7" stroke={light} strokeWidth="2"/>
    </>;
    case 'alchemists-bench': return <>
      <path d="M-25 4h7v17h-7Zm42 0h7v17h-7Z" fill={shade}/>
      <path d="m-32 2 8-6h48l8 6-5 7h-54Z" fill={cloth}/>
      <path d="M-17-16v-7h6v7l6 10-3 5h-12l-3-5Z" fill="#76a38e"/>
      <path d="M-19-7h10M-16-14l-3 5" stroke={light}/>
      <path d="M0-6v-18h4v17m-9 4H9M2-23h14v6" stroke={brass} strokeWidth="2"/>
      <path d="M14-19h4v6l6 6-3 6H11l-3-6 6-6Z" fill="#b680a0"/>
      <path d="m14-7 6 1M-24 6h48" stroke={light}/>
    </>;
    case 'shuttered-mirror': return <>
      <path d="M-23 17h46l5 5h-56Z" fill={shade}/>
      <path d="M-17 17v-35a17 17 0 0 1 34 0v35Z" fill={brass}/>
      <path d="M-12 12v-30a12 12 0 0 1 24 0v30Z" fill="#6f8790"/>
      <path d="m-8-12 11-9m-9 17 13-12" stroke={light} opacity=".85"/>
      <path d="M-17-20v33l-10-4v-23Zm34 0v33l10-4v-23Z" fill={cloth}/>
      <path d="m-24-10 4-2m0 16-4-2m48-10-4-2m0 14 4-2" stroke={light}/>
      <path d="m-4-4 4 6 5 1-5 3-3 5-1-5-5-2 5-2Z" fill={flame} stroke="none"/>
    </>;
    case 'candle-shrine': return <>
      <path d="M-26 16h52l5 5h-62Z" fill={shade}/>
      <path d="M-17 16v-24L0-22 17-8v24Z" fill={stone}/>
      <path d="M-11 13v-19l11-9 11 9v19Z" fill={shade}/>
      <path d="m0-9 5 7-5 7-5-7Z" fill={brass}/>
      <path d="M-25 16V1h5v15Zm8 0V7h4v9Zm34 0V4h4v12Zm7 0V-1h5v17Z" fill={light}/>
      <path d="M-25-1q-1-4 3-7 3 6 0 7Zm9 6q-2-3 1-6 3 4 1 6Zm33-3q-1-3 2-6 3 5 0 6Zm7-5q-1-4 3-8 3 6 0 8Z" fill={flame} stroke="none"/>
    </>;
  }
}
