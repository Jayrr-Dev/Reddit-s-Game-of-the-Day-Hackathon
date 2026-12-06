import type { AreaMapNode, AreaTerrain } from '../../../shared/game/areaMap';
import type { CurioDesign } from '../../../shared/game/curioDesign';
import { CurioStructure } from './CurioStructure';
import type { MapVisitKind } from '../../../shared/game/mapVisits';

type Props = { terrain: AreaTerrain; location: string; map: string; node: AreaMapNode; visit: MapVisitKind; curioDesign?: CurioDesign | undefined };
type Palette = readonly [wall: string, side: string, roof: string, light: string];
const tones: Record<AreaTerrain, Palette> = {
  village: ['#e0c6a0', '#968367', '#936454', '#f4debb'],
  road: ['#d9bd94', '#937c5b', '#a16045', '#efd4a6'],
  woods: ['#c8b397', '#8b775a', '#657355', '#e8d5ab'],
  peak: ['#b5b4a8', '#7e8583', '#536c76', '#e8e7d1'],
  bridge: ['#cdbb9c', '#897858', '#6d7c71', '#eee4c2'],
  city: ['#dbbd9a', '#9d846b', '#855b54', '#f3dcb1'],
  citadel: ['#c6bdac', '#847d76', '#746273', '#efe1bc'],
  tunnels: ['#928b82', '#56565b', '#776254', '#c7b4a2'],
};
const ink = '#45382c';


type Motif = 'timber' | 'snow' | 'elves' | 'reeds' | 'sand' | 'forge' | 'ruin' | 'stars' | 'dragon' | 'vault' | 'monastic';
const sceneLooks: readonly [RegExp, Motif, Palette][] = [
  [/gilded vault/i, 'vault', ['#ae854e','#76502e','#785038','#f4cd71']],
  [/dwarf|forge|volcanic/i, 'forge', ['#b27853','#664747','#593a3e','#f7a46e']],
  [/ice cave|frozen|snow|glacier/i, 'snow', ['#cbd9db','#7d9aaa','#566b88','#f2faff']],
  [/elven|birch grove|briar|deep forest/i, 'elves', ['#c7ba91','#718367','#486c54','#e1dfa1']],
  [/marsh|fen/i, 'reeds', ['#b6b590','#586e61','#647b68','#e3cc97']],
  [/oasis|dune|desert|sand|sunfall/i, 'sand', ['#e5c28b','#a97a54','#a6694e','#ffecb7']],
  [/starfall|eclipse|moonspire/i, 'stars', ['#bbb6cb','#776b94','#5a587c','#e5dafe']],
  [/dragon|ashkeep/i, 'dragon', ['#ad9a8e','#6c5550','#753e43','#f3cc9e']],
  [/cathedral|monastery|sanctum/i, 'monastic', ['#d6c1a4','#907e72','#78617a','#f8e6b7']],
  [/ruin|fallen|aqueduct|mine|cave|dungeon/i, 'ruin', ['#c4b79d','#887e73','#73675a','#e8d5aa']],
];

function LocalDetails({ motif, light }: { motif: Motif; light: string }) {
  if (motif === 'timber') return null;
  if (motif === 'snow') return <path d="m-32 15 7-3 9 2 13-2 8 5 12-2 12 1 7-4-4 8-54 1zM-11-25l7-4m3-1 7-3" fill={light} strokeWidth="1.1" />;
  if (motif === 'elves' || motif === 'reeds') return <g fill="none" stroke={light} strokeWidth="1.4"><path d="M-31 17q0-13-7-18m7 18q2-10 7-11m52 10q-1-13 9-20m-9 20q4-9 10-7"/><path d="m-38-1 1 5 5 3m69-11-5 5 1 5"/></g>;
  if (motif === 'sand') return <g fill="none" stroke={light} strokeWidth="1.15"><path d="M-37 14q7-4 13-1m42 5q9-7 20-3m-8 5h9"/><path d="M-32 11V-4m0 2q-5-5-9 2m9-2q1-6 7-4m-7 4q4-4 8 0" /></g>;
  if (motif === 'forge' || motif === 'dragon') return <g fill={light} stroke="none"><path d="m-35 16 2-4 3 3-2 3zm64 0 3-6 4 6-4 4zm-4 3 2-4 3 2-2 3z"/><path d="m25-18 2-5 2 5-2 4zm7 4 2-3 2 3-2 2z"/></g>;
  if (motif === 'vault' || motif === 'stars') return <g fill={light} stroke="none"><path d="m-33 4 2 5 4 2-4 2-2 5-2-5-4-2 4-2zm65-23 1 4 4 1-4 1-1 4-1-4-4-1 4-1z"/><path d="m29 16 3-4 4 4-4 4z"/></g>;
  return <g fill={light} strokeWidth="1"><path d="m-40 17 2-7 6-2 4 9zm69 1 2-6 5-4 4 3-2 7Z"/>{motif === 'monastic' && <path d="M32 12V-9h3v21m-5-17h7" />}</g>;
}

function Shutter({ x, y }: { x: number; y: number }) {
  return <g transform={`translate(${x} ${y})`}>
    <path d="M0 1h8v10H0z" fill="#544537"/>
    <path d="M1.3 2.7h5.4v6.6H1.3z" fill="#c6925d" stroke="none"/>
    <path d="M4 2v7M1 5.6h6" fill="none" strokeWidth=".85"/>
  </g>;
}

function WaysideInn({ palette: [wall, side, roof, light] }: { palette: Palette }) {
  return <>
    <path d="M-28-4H26v24h-54Z" fill={side}/>
    <path d="m26-4 11-7v23l-11 8Z" fill={ink}/>
    <path d="M-31-19h58v22h-58Z" fill={wall}/>
    <path d="m27-19 11-7v21L27 3Z" fill={side}/>
    <path d="m-35-19 13-16 47 1 14 9-12 6Z" fill={roof}/>
    <path d="M-31-24h60m-56-5 57 1" fill="none" stroke={light} opacity=".45"/>
    <path d="M-23-25v-16h7v17Z" fill={side}/>
    <path d="M-31-8h58m-58 11h58m-43-22V3m18-22V3m16-22V3m-47 0 10-10m13 10L3-7m9 10 11-11" fill="none"/>
    <path d="M-6 20V12a6 6 0 0 1 12 0v8Z" fill={ink}/>
    <path d="M-31-12h-7v9m-3 0h7v6h-7Z" fill="#c09459"/>
    <Shutter x={-24} y={-18}/><Shutter x={-7} y={-18}/><Shutter x={10} y={-18}/>
    <Shutter x={-22} y={5}/><Shutter x={13} y={5}/>
  </>;
}

function shopVariant(location: string, map: string, nodeId: string) {
  let hash = 2166136261;
  for (const character of [location, map, nodeId].join(':')) {
    hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
  }
  return (hash >>> 0) % 3;
}

function ShopBuilding({ palette: [wall, side, roof, light], variant }: { palette: Palette; variant: number }) {
  if (variant === 0) return <Lodge palette={[wall, side, roof, light]} shop high={false} />;
  const tall = variant === 1;
  return <>
    <path d={tall ? 'M-25-13h47v33h-47Z' : 'M-30-6h53v25h-53Z'} fill={wall}/>
    <path d={tall ? 'm22-13 13-8v33l-13 8Z' : 'm23-6 14-9v25l-14 9Z'} fill={side}/>
    <path d={tall ? 'M-31-13-15-35h37l15 14-15 8Z' : 'M-36-6-23-22h46l15 7-15 9Z'} fill={roof}/>
    <path d={tall ? 'm-15-35 16 15h36m-64 3h50' : 'm-22-22 13 10 47-3m-69 5h52'} stroke={light} opacity=".55"/>
    {tall ? <>
      <Shutter x={-19} y={-10}/><Shutter x={8} y={-10}/>
      <path d="M-17 7h13v7h-13Zm3-3h6l2 3h-10Z" fill="#a67a52"/>
      <path d="M5 20V9q5-8 11 0v11Z" fill={ink}/>
      <path d="M23-3h13V8H25m4-5h4m-2-2v4" fill="#cbad70"/>
    </> : <>
      <path d="M-24 1H14v10h-38Z" fill={ink}/>
      <path d="M-27 9h45v4h-45Z" fill="#94634d"/>
      <path d="M-27-2H19l5 4h-56Z" fill={light}/>
      <path d="M-5 3v5m8-5v5m8-5v5" stroke={side} strokeWidth="2"/>
      <path d="M26-8v-7h8v7Z" fill="#cbad70"/>
    </>}
  </>;
}

function Lodge({ palette: [wall, side, roof, light], shop, high }: { palette: Palette; shop: boolean; high: boolean }) {
  return <>
    <path d="M-32 12-21 7l51-2 13 9-12 7-58-2Z" fill="#342c25" opacity=".2" stroke="none"/>
    <path d="M-27-3h48v19h-48z" fill={wall}/>
    <path d="m21-3 14-8V8l-14 8Z" fill={side}/>
    <path d="m-32-3 12-18 43-3 15 13-16 10Z" fill={roof}/>
    <path d="m-20-21 11 13 47-3-15-13Z" fill={light} opacity=".38" stroke="none"/>
    <path d="m-25-11 49 1m-44-7 50-1m-5 0 8 7M-27 1h48m-48 5h48m-48 5h48m0-2 13-8" stroke={ink} opacity=".54" fill="none" strokeWidth=".85"/>
    <path d="M-8 16V6a5 5 0 0 1 10 0v10Z" fill="#624938"/>
    <Shutter x={-22} y={0}/><Shutter x={7} y={0}/>
    {high && <path d="m-32-3 12-18 43-3 11 9-19-2-8 4-8-1-7 6-7-2-5 8Z" fill="#e3e5db" opacity=".82"/>}
    {shop ? <g>
      <path d="M-24-4H16l8 12h-56Z" fill="#a6664e"/>
      <path d="M-32 8h56v3h-56Z" fill="#754534"/>
      <path d="m-20-3-6 11m16-11-3 11M0-3 0 8m10-11 3 11" stroke={wall} strokeWidth="3"/>
      <path d="M25-4v-10h12v12H25z" fill="#d1ad69"/>
      <path d="M27-8h8m-5-3v5" fill="none" strokeWidth=".8"/>
    </g> : <path d="m12-21 1-8 6-1 2 8-6 3Z" fill={side}/>}
    <path d="M-12 17H5l5 2h-26z" fill={light}/>
  </>;
}


/** The anvil and chimney identify the smithy without flames at the entrance. */
function Forge({ palette: [wall, side, roof, light] }: { palette: Palette }) {
  return <>
    <path d="M-40 17 16 8 42 15 25 23-30 23Z" fill="#332a24" opacity=".23" stroke="none"/>
    <path d="m-28-4 48-2 12-8v24l-12 8h-48Z" fill={wall}/>
    <path d="m20-6 12-8v24l-12 8Z" fill={side}/>
    <path d="M-35-5-24-20 20-22l15 9-15 9Z" fill={roof}/>
    <path d="m-24-20 9 7 50 0m-18-5-4 11m-11-10-4 10m-10-9-4 9" opacity=".45" fill="none" stroke={light} strokeWidth="1"/>
    <path d="m15-20 1-12 10-2 5 3-1 17-9 3-6-3z" fill="#766657"/>
    <path d="m21-30 10-1-1 17-9 3zM14-31l12-3 6 2-3 3-13 1z" fill="#584b43"/>
    <path d="M23-34c-8-4 4-6 0-11s-6-5-3-9m10 13c7-3 1-7 6-11" fill="none" stroke="#d9cdbc" strokeWidth="2.4" opacity=".85"/>
    <path d="M-25 17V7a13 13 0 0 1 26 0v10Z" fill="#42342e" strokeWidth="2"/>
    <path d="M-21 16V7a9 9 0 0 1 18 0v9Z" fill="#5e4b3e"/>
    <path d="M-16 1v14m5-16v16m5-12v12m-14-5h16" fill="none" stroke="#8e725a" strokeWidth="1.1"/>
    <path d="M8 15h9l3 7H5z" fill="#805642"/>
    <path d="M4 9h17l6-3 5 1-6 5-7 1-3 4H9l2-4-6-1Z" fill="#424650"/>
    <path d="M5 9h16l6-2" stroke="#a6a69f" strokeWidth="1"/>
    <path d="M33 5l4-12m-3 1 6 2" fill="none" stroke="#8e725a" strokeWidth="1.25"/>
  </>;
}

function Keep({ palette: [wall, side, roof, light], citadel }: { palette: Palette; citadel: boolean }) {
  return <>
    <path d="m-31 13 47-10 25 9-15 9-52-2Z" fill="#3b352c" stroke="none" opacity=".26"/>
    <path d="M-29 14V-12l20-4v18h16v-18l22-5v28l-9 8Z" fill={wall}/>
    <path d="m29-21 9 1V5l-18 10v-4L29 7Z" fill={side}/>
    <path d="M-15 15v-27l8-10h17l8 10v27Z" fill={wall}/>
    <path d="m-17-12 9-14 11-6 12 7 5 13Z" fill={roof}/>
    <path d="m-8-26 11-6 12 7 5 13H8Z" fill={side} opacity=".74" stroke="none"/>
    <path d="M-30-12v-7h6v4h5v-6l8-2v10Zm37-4v-8h5v5h5v-7l6-1v5h5v-7l8 2v7Z" fill={citadel ? light : roof}/>
    <path d="M-7 14V3a9 9 0 0 1 18 0v11" fill={side} strokeWidth="3"/>
    <path d="M-4 14V3a6 6 0 0 1 12 0v11Z" fill="#514236"/>
    <path d="M-27-7h11m-10 7h11m-12 7h11m35-14 8-3m-8 10 8-3m-8 9 7-2" fill="none" stroke={side} strokeWidth=".85"/>
    <path d="M0-12v-6m-23 8v4m47-9v4" fill="none" stroke={light} strokeWidth="1.6"/>
    {citadel && <path d="M5-30v-5l15 2-15 4" fill="#95604b"/>}
  </>;
}

function Mine({ palette: [wall, side, roof, light], shop }: { palette: Palette; shop: boolean }) {
  return <>
    <path d="m-35 16 5-14 5-4 5-14 17-7 14-4 10 6 10 3 7 12 2 19-11 5-50 1Z" fill={side}/>
    <path d="m-28 13 8-21 12-10 21-6 18 10 3 19-13 10-41 1Z" fill={wall}/>
    <path d="m-14 17 1-20 10-11 15-2 11 12v18Z" fill={roof} strokeWidth="2.4"/>
    <path d="m-6 15 1-16 6-6 10-1 6 6v16Z" fill="#353339"/>
    <path d="m-27 8 6-5 3-10m47-3-6 5 4 6m-38-17-6 8m12 22-6 5m17-5 2 6M-7 17h23" stroke={light} opacity=".58" fill="none" strokeWidth="1.3"/>
    <path d="M-26 4v-8m-3 0h6l2 8h-10Zm55 4v-8m-3 0h6l2 8h-10Z" fill="#d49353"/>
    {shop && <path d="M6 1h10v7H6zm3 1v5m4-5v5" fill="#d5a566"/>}
  </>;
}

function Campsite({ palette: [wall, side, roof, light], crossing }: { palette: Palette; crossing: boolean }) {
  return <>
    <path d="M-32 12q32-10 66-1l6 5-30 5-38-3Z" fill="#3e3930" opacity=".24" stroke="none"/>
    <path d="m-27 14 18-32 22-4 21 31-14 4-20 3Z" fill={wall}/>
    <path d="m-9-18 22-4 21 31-14 4Z" fill={roof}/>
    <path d="m-27 14 18-32 14 33Z" fill={light}/>
    <path d="m-17 13 8-21 8 23Z" fill={side}/>
    <path d="M-9-23v7m24-10v7M-29 15l-6 2m68-8 6 6" fill="none" strokeWidth="1"/>
    <path d="m16 14 5-3 7 4-5 4h-5Z" fill="#7b6954"/>
    <path d="M20 15c-3-4 4-4 4-10 4 5 5 8 1 10Z" fill="#e9a65c" strokeWidth="1"/>
    {crossing && <path d="m-31 17 18 3m-14 1 15 2" fill="none" stroke="#9a9d8d" strokeWidth="1"/>}
  </>;
}

function Wharf({ palette: [wall, side, roof, light] }: { palette: Palette }) {
  return <>
    <path d="m-36 14 19-18 41-5 15 12-28 18Z" fill={side}/>
    <path d="m-34 11 19-15 35-2 11 9-20 14Z" fill={wall}/>
    <path d="m-27 9 41 7m-35-12 43 6m-32-12 39 5" fill="none" stroke={roof} strokeWidth="1"/>
    <path d="M-17 7v-19l25-3 10 11v12Z" fill={wall}/>
    <path d="M-22-10-10-23l21 2 13 16-31-1Z" fill={roof}/>
    <path d="m-10-23 3 11 31 7-13-16Z" fill={light} opacity=".35" stroke="none"/>
    <path d="M-9 8V0a4 4 0 0 1 7 0v8Z" fill="#655444"/>
    <path d="M-31 15V5m57 6V-1m10 8V-3" fill="none" strokeWidth="2.4"/>
  </>;
}

/** Render the clickable stop's artwork without adding another interaction target. */
export function AreaStopLandmark({ terrain, location, map, node, visit, curioDesign }: Props) {
  const look = sceneLooks.find(([pattern]) => pattern.test(location + " " + map));
  const motif = look?.[1] ?? "timber";
  const palette = look?.[2] ?? tones[terrain];
  const shop = visit === 'shop';
  const inn = /\binn\b/i.test(node.label);
  const smithy = /\bblacksmith\b/i.test(node.label);
  const urban = terrain === 'city' || terrain === 'citadel';
  return <svg className="area-stop-landmark" data-local-motif={motif} data-curio-design={curioDesign} data-landmark-kind={smithy ? "forge" : inn ? "inn" : shop ? "shop" : undefined} data-shop-design={shop ? shopVariant(location, map, node.id) : undefined} viewBox={smithy ? "-45 -58 90 84" : inn ? "-44 -44 88 68" : "-42 -37 84 63"} aria-hidden="true" focusable="false" fill="none"
    stroke={ink} strokeWidth="1.35" strokeLinejoin="round" strokeLinecap="round">
    {curioDesign ? <CurioStructure design={curioDesign} palette={palette} />
      : smithy ? <Forge palette={palette} />
      : inn ? <WaysideInn palette={palette} />
      : visit === 'rest' ? <Campsite palette={palette} crossing={terrain === 'bridge'}/>
      : shop ? <ShopBuilding palette={palette} variant={shopVariant(location, map, node.id)} />
      : terrain === 'tunnels' ? <Mine palette={palette} shop={false}/>
      : (urban && !shop) ? <Keep palette={palette} citadel={terrain === 'citadel'}/>
      : (terrain === 'bridge' && !shop) ? <Wharf palette={palette}/>
      : <Lodge palette={palette} shop={shop} high={terrain === 'peak' || motif === "snow"}/>}
    {!curioDesign && <LocalDetails motif={motif} light={palette[3]} />}
  </svg>;
}
