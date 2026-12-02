import { REGIONAL_INN_ROOM, REGIONAL_SMITH_ROOM } from '../../../shared/game/mapShops';

// Three distinct landmarks inspired by vernacular British buildings. These are
// original map drawings; historical research informed the shapes and materials.
type Props = { kind: number; x: number; y: number; small?: boolean; scale?: number; closed?: boolean | undefined };
/** Map both village and regional service rooms to the same facade art. */
export function villageFacadeKind(room?: number) {
  return room === REGIONAL_INN_ROOM ? 0 : room === REGIONAL_SMITH_ROOM ? 1 : room ?? 0;
}

const ink = '#493527';
const warmGlass = '#b38b54';

function Window({ x, y, w = 8, h = 9 }: { x: number; y: number; w?: number; h?: number }) {
  return <g transform={`translate(${x} ${y})`}>
    <rect width={w} height={h} rx=".4" fill="#4c4238" stroke={ink} strokeWidth="1.15" />
    <path d={`M${w / 2} 1v${h - 2}M1 ${h / 2}h${w - 2}`} fill="none" stroke={warmGlass} strokeWidth=".72" />
  </g>;
}

function Inn() {
  return <>
    <path d="M-53 20 38 21 57 14 52 19 38 26-47 25Z" fill="#85845f" opacity=".62" stroke="none" />
    <path d="M-43-9 37-9 37 19-43 19ZM37-9l18-8v28L37 19Z" fill="#b2a081" />
    <path d="M37-9l18-8v28L37 19Z" fill="#817059" />
    <path d="M-48-34h89v25h-89Z" fill="#e4cdaa" />
    <path d="M41-34l16-8v23l-16 10Z" fill="#9d805b" />
    <path d="M-49-35l14-27 72 1 23 19-18 8Z" fill="#835949" />
    <path d="m-34-60 20 18 74 0M-45-39l86 1M-36-51l80 1" fill="none" stroke="#bb8a63" strokeWidth="1.3" />
    <path d="M-31-48v-22l11 0v27Z" fill="#73523f" />
    <path d="M-49-9h92m-87-14h82m-82-11v24m20-24v24m18-24v24m20-24v24m23-24v24m-81-3 16-16m25 16 12-16m10 16 13-16"
      fill="none" stroke="#61432e" strokeWidth="1.8" />
    <path d="M-5 19v-16q7-9 15 0v16Z" fill="#4a3831" />
    <path d="M-36 4h10m43 0h9m-68 9h14m49-1h12M14 17h7" fill="none" stroke="#847058" strokeWidth=".8" />
    <Window x={-39} y={-31}/><Window x={-19} y={-31}/><Window x={3} y={-31}/><Window x={24} y={-31}/>
    <Window x={-28} y={1} w={12} h={10}/><Window x={19} y={1} w={12} h={10}/>
    <path d="M-47-24h-12v12m-3 0h11v9h-11Z" fill="#ad8050" />
    <path d="M-59-10v5m5-5v5m-5-2h5" fill="none" stroke="#e9c28d" strokeWidth=".8" />
  </>;
}
function Smithy() {
  return <>
    <path d="M-51 21 45 18 51 11 58 17 46 24-44 27Z" fill="#8b795b" opacity=".65" stroke="none" />
    <path d="M-41-16h80v35h-80Zm80 0 13-7V11l-13 8Z" fill="#907154" />
    <path d="M39-16l13-7V11l-13 8Z" fill="#684a36"/>
    <path d="M14-6v-52h13v50Z" fill="#8d5b49"/>
    <path d="M12-57h17v5H12Zm4 14h8m-8 6h9m-7-13v7" fill="none" stroke="#bd8b6c" strokeWidth="1.1" />
    <path d="M18-60c-10-6 5-8 0-14s-7-5-4-10m10 17c7-4 2-9 7-13" fill="none" stroke="#d2bdae" strokeOpacity=".85" strokeWidth="3" />
    <path d="M-47-15l17-25 67 2 21 14-18 9Z" fill="#5e4b44" />
    <path d="M-31-37 39-35m-74 4 85 1m-91 5 95 1m-98 6h82" fill="none" stroke="#94735c" strokeWidth="1.05" />
    <path d="M-35-10h68m-68 6h68m-68 6h68m-68 6h68m-68 6h68" fill="none" stroke="#664831" strokeWidth=".9" />
    <path d="M-15 19V-9H18v28Z" fill="#4e352a" />
    <path d="M-8 15v-10q10-12 18 0v10Z" fill="#6c5242" />
    <path d="M-2 2v13m6-14v14m-10-5h14" fill="none" stroke="#9a775a" strokeWidth=".9" />
    <Window x={-35} y={-3} w={12} h={10}/>
    <path d="M29 18h20l5-4-1 7-10 1-1 6h-9l1-6-5-1Z" fill="#685b50" />
  </>;
}
function Shrine() {
  return <>
    <path d="M-41 18 36 11 55 15 47 22-32 26Z" fill="#7d8065" opacity=".64" stroke="none" />
    <path d="M-26-17h65v31H-26Zm65 0 13-9V7l-13 7Z" fill="#b5a58d"/>
    <path d="M39-17l13-9V7l-13 7Z" fill="#837963"/>
    <path d="M-32-18-8-41l48-1 17 16-17 9Z" fill="#656960"/>
    <path d="m-8-39 25 14 40-1m-79-5h61m-68 9h68" fill="none" stroke="#969789" strokeWidth="1.2"/>
    <path d="M-32-62h23v77h-23Zm23 0 9-4v75l-9 6Z" fill="#b6a386"/>
    <path d="M-9-62l9-4v75l-9 6Z" fill="#817660"/>
    <path d="M-33-62v-8h6v4h5v-5h5v5h5v-5h5v9Z" fill="#a79375" />
    <path d="M-29-41h17m-17 19h17m-17 14h17m-18-46h16M-2 5h12m7 4h14m-8-20h10" fill="none" stroke="#85735f" strokeWidth=".85"/>
    <path d="M-26-47v-7l5-6 4 6v7Zm3 50v-8l4-7 5 7v8Zm29-3v-8l4-7 4 7v8Zm14 0v-8l4-7 4 7v8Z" fill="#4e514a" />
    <path d="M-26 16V5l7-8 7 8v11Z" fill="#5e4f3d"/>
    <path d="M-28 18h19m-22 3h23" fill="none" stroke="#6a5b47"/>
  </>;
}
function Cottage({ variant }: { variant: number }) {
  const roof = ['#8c654d', '#796f51', '#67665c'][variant % 3];
  return <>
    <path d="M-47 19 32 21 45 15l-9 8-73 2Z" fill="#777c59" opacity=".62" stroke="none"/>
    <path d="M-37-18h62v33h-62Zm62 0 14-9V7l-14 8Z" fill="#ccba91"/>
    <path d="M25-18l14-9V7l-14 8Z" fill="#9f8765"/>
    <path d="M-43-18l19-25h47l22 16-19 10Z" fill={roof}/>
    <path d="M-20-40 1-23h36m-66-11h52m-58 6h64" fill="none" stroke="#bd9a68" strokeWidth="1.3"/>
    <path d="M-35-13h56m-49-5v32m48-32v32m-43 0 14-17" fill="none" stroke="#70583c"/>
    <Window x={-24} y={-9} w={10} h={9}/>
    <path d="M0 15v-17q6-7 12 0v17Z" fill="#5b4835"/>
  </>;
}

export function VillageFacade({ kind, x, y, small = false, scale = 1, closed }: Props) {
  return <g className="village-building" data-closed={closed || undefined} transform={`translate(${x} ${y}) scale(${(small ? .39 : .67) * scale})`}
    stroke={ink} strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round">
    {small ? <Cottage variant={Math.floor(x)} /> : kind === 0 ? <Inn /> : kind === 1 ? <Smithy /> : <Shrine />}
  </g>;
}
